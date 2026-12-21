<?php

namespace App\Repository;

use App\Entity\Attendance;
use App\Entity\Group;
use App\Entity\Student;
use App\Entity\Teacher;
use App\Enum\HomeworkStatus;
use App\Http\Wire\DateDto;
use App\Http\Wire\TimeDto;
use App\Security\AccessScope;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\DBAL\Connection;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Held lessons (`attendance`) and the marks of students (`attendance_students`).
 * A held lesson is identified by group, date and start time (docs/api-spec.md §7.4).
 *
 * @extends ServiceEntityRepository<Attendance>
 */
class AttendanceRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Attendance::class);
    }

    /**
     * @param list<int>|null $studentIds visible student ids, null for all (AccessScope::studentIds())
     *
     * @return array{id: int|null, home_work: string|null, list: list<array<string, mixed>>}
     */
    public function lesson(Group $group, DateDto $date, TimeDto $time, ?array $studentIds): array
    {
        $lesson = $this->db()->fetchAssociative(
            'SELECT id, home_work FROM attendance WHERE group_id = ? AND date = ? AND time = ?', $this->key($group, $date, $time),
        );
        if (false === $lesson) {
            return ['id' => null, 'home_work' => null, 'list' => []];
        }

        [$in, $params, $types] = AccessScope::restrict('student_id', $studentIds);

        return ['id' => (int) $lesson['id'], 'home_work' => $lesson['home_work'], 'list' => array_map(
            static fn (array $row): array => ['id' => (int) $row['id'], 'student_id' => (int) $row['student_id']] + self::mark($row),
            $this->db()->fetchAllAssociative(
                "SELECT * FROM attendance_students WHERE attendance_id = :lesson$in ORDER BY id",
                ['lesson' => $lesson['id']] + $params, $types,
            ),
        )];
    }

    /** Creates or updates the held lesson with its homework. */
    public function saveHomework(Group $group, DateDto $date, TimeDto $time, ?string $homework): void
    {
        $this->db()->executeStatement(
            'INSERT INTO attendance (group_id, date, time, home_work) VALUES (?, ?, ?, ?)
             ON CONFLICT (group_id, date, time) DO UPDATE SET home_work = EXCLUDED.home_work',
            [...$this->key($group, $date, $time), $homework],
        );
    }

    /**
     * Finds or creates the held lesson and locks its row until the end of the transaction,
     * so two saves for one lesson run one after the other.
     *
     * @return int attendance id
     */
    public function lockLesson(Group $group, DateDto $date, TimeDto $time): int
    {
        return (int) $this->db()->fetchOne(
            'INSERT INTO attendance (group_id, date, time) VALUES (?, ?, ?)
             ON CONFLICT (group_id, date, time) DO UPDATE SET home_work = attendance.home_work RETURNING id',
            $this->key($group, $date, $time),
        );
    }

    /** A current member, or a student who already has a mark for this lesson. Never a hidden student. */
    public function canBeMarked(Group $group, int $lessonId, int $studentId): bool
    {
        return (bool) $this->db()->fetchOne(
            'SELECT EXISTS (SELECT 1 FROM students s WHERE s.id = :student AND s.deleted_at IS NULL
                 AND (EXISTS (SELECT 1 FROM members WHERE group_id = :group AND student_id = s.id)
                   OR EXISTS (SELECT 1 FROM attendance_students WHERE attendance_id = :lesson AND student_id = s.id)))',
            ['group' => $group->getId(), 'student' => $studentId, 'lesson' => $lessonId],
        );
    }

    /** Whether the stored mark already has a status with `charge`; false when there is no mark yet. */
    public function isBillable(int $lessonId, int $studentId): bool
    {
        return (bool) $this->db()->fetchOne(
            'SELECT EXISTS (SELECT 1 FROM attendance_students a JOIN attendance_status st ON st.id = a.status_id
                            WHERE a.attendance_id = ? AND a.student_id = ? AND st.charge)',
            [$lessonId, $studentId],
        );
    }

    /** @return int id of the created or updated mark */
    public function saveMark(int $lessonId, int $studentId, ?int $statusId, ?int $rating, ?string $comment, ?HomeworkStatus $homework): int
    {
        return (int) $this->db()->fetchOne(
            'INSERT INTO attendance_students (attendance_id, student_id, status_id, rating, comment, homework_status)
             VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT (attendance_id, student_id) DO UPDATE SET status_id = EXCLUDED.status_id,
                 rating = EXCLUDED.rating, comment = EXCLUDED.comment, homework_status = EXCLUDED.homework_status
             RETURNING id',
            [$lessonId, $studentId, $statusId, $rating, $comment, $homework?->value],
        );
    }

    /** @return list<array<string, mixed>> lessons held in the teacher's groups, the newest first */
    public function heldBy(Teacher $teacher): array
    {
        return array_map(self::heldLesson(...), $this->db()->fetchAllAssociative(
            'SELECT a.* FROM attendance a JOIN groups g ON g.id = a.group_id
             WHERE g.teacher_id = ? ORDER BY a.date DESC, a.time DESC, a.id DESC',
            [$teacher->getId()],
        ));
    }

    /**
     * The student's marks with the amount charged for each lesson, the newest first.
     *
     * @param list<int>|null $groupIds visible group ids, null for all (AccessScope::groupIds())
     *
     * @return list<array<string, mixed>>
     */
    public function ofStudent(Student $student, ?array $groupIds): array
    {
        [$in, $params, $types] = AccessScope::restrict('a.group_id', $groupIds);

        return array_map(
            static fn (array $row): array => self::heldLesson($row) + self::mark($row) + ['cost' => (float) $row['cost']],
            $this->db()->fetchAllAssociative(
                "SELECT s.status_id, s.rating, s.comment, s.homework_status, a.*, t.value AS cost
                 FROM attendance_students s
                 JOIN attendance a ON a.id = s.attendance_id
                 LEFT JOIN transactions t ON t.attendee_id = s.id AND t.type = 'payment'
                 WHERE s.student_id = :student$in ORDER BY a.date DESC, a.time DESC, a.id DESC",
                ['student' => $student->getId()] + $params, $types,
            ),
        );
    }

    /**
     * Visible members of the group: average rating and visited / held lessons in the period.
     *
     * @param list<int>|null $studentIds visible student ids, null for all (AccessScope::studentIds())
     *
     * @return list<array{student_id: int, rating: int|null, visited_lesson: int, total_lesson: int}>
     */
    public function statistic(Group $group, ?array $studentIds, \DateTimeImmutable $from, \DateTimeImmutable $to): array
    {
        [$in, $params, $types] = AccessScope::restrict('m.student_id', $studentIds);

        return array_map(
            static fn (array $row): array => [
                'student_id' => (int) $row['student_id'],
                'rating' => null === $row['rating'] ? null : (int) $row['rating'],
                'visited_lesson' => (int) $row['visited'],
                'total_lesson' => (int) $row['total'],
            ],
            $this->db()->fetchAllAssociative(
                "WITH held AS (SELECT id FROM attendance WHERE group_id = :group AND date BETWEEN :from AND :to)
                 SELECT m.student_id, ROUND(AVG(a.rating)) AS rating, COUNT(*) FILTER (WHERE st.visited) AS visited,
                        (SELECT COUNT(*) FROM held) AS total
                 FROM members m
                 JOIN students s ON s.id = m.student_id AND s.deleted_at IS NULL
                 LEFT JOIN attendance_students a ON a.student_id = m.student_id AND a.attendance_id IN (SELECT id FROM held)
                 LEFT JOIN attendance_status st ON st.id = a.status_id
                 WHERE m.group_id = :group$in
                 GROUP BY m.student_id, s.name ORDER BY s.name, m.student_id",
                ['group' => $group->getId(), 'from' => $from->format('Y-m-d'), 'to' => $to->format('Y-m-d')] + $params, $types,
            ),
        );
    }

    /**
     * @param array<string, mixed> $row
     *
     * @return array<string, mixed>
     */
    private static function heldLesson(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'group_id' => (int) $row['group_id'],
            'date' => DateDto::from(new \DateTimeImmutable($row['date'])),
            'time' => TimeDto::from(new \DateTimeImmutable($row['time'])),
            'home_work' => $row['home_work'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     *
     * @return array<string, mixed>
     */
    private static function mark(array $row): array
    {
        return [
            'status_id' => null === $row['status_id'] ? null : (int) $row['status_id'],
            'rating' => null === $row['rating'] ? null : (int) $row['rating'],
            'comment' => $row['comment'],
            'homework_status' => $row['homework_status'],
        ];
    }

    /** @return array{int|null, string, string} */
    private function key(Group $group, DateDto $date, TimeDto $time): array
    {
        return [$group->getId(), $date->toDate()->format('Y-m-d'), $time->toTime()->format('H:i:s')];
    }

    private function db(): Connection
    {
        return $this->getEntityManager()->getConnection();
    }
}
