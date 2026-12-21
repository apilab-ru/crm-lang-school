<?php

namespace App\Repository;

use App\Entity\Course;
use App\Entity\Student;
use App\Entity\Teacher;
use App\Enum\AuthType;
use App\Security\AuthAccountRepository;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\DBAL\ArrayParameterType;
use Doctrine\DBAL\Connection;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Student>
 */
class StudentRepository extends ServiceEntityRepository implements AuthAccountRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Student::class);
    }

    public function authType(): AuthType
    {
        return AuthType::Student;
    }

    public function findAccountByLogin(string $login): ?Student
    {
        $login = mb_strtolower(trim($login));

        return '' === $login ? null : $this->findOneBy(['email' => $login, 'deletedAt' => null]);
    }

    /** Hidden (soft-deleted) accounts can't log in, and their tokens stop working. */
    public function findAccount(int $id): ?Student
    {
        return $this->findOneBy(['id' => $id, 'deletedAt' => null]);
    }

    /**
     * @param list<int>|null $ids visible student ids, null for all (AccessScope::studentIds())
     *
     * @return list<Student> visible (not hidden) students
     */
    public function findScoped(?array $ids): array
    {
        return $this->findBy(['deletedAt' => null] + (null === $ids ? [] : ['id' => $ids]), ['id' => 'ASC']);
    }

    /**
     * Student cards with their source ids, loaded in one query.
     *
     * @param list<Student> $students
     *
     * @return list<array<string, mixed>>
     */
    public function cards(array $students): array
    {
        $sources = [];
        if ([] !== $students) {
            $rows = $this->db()->fetchAllNumeric(
                'SELECT student_id, source_id FROM student_sources WHERE student_id IN (?) ORDER BY source_id',
                [array_map(static fn (Student $s): int => (int) $s->getId(), $students)], [ArrayParameterType::INTEGER],
            );
            foreach ($rows as [$studentId, $sourceId]) {
                $sources[$studentId][] = (int) $sourceId;
            }
        }

        return array_map(static fn (Student $s): array => $s->toCard($sources[$s->getId()] ?? []), $students);
    }

    /** @param list<int> $ids unique ids */
    public function sourcesExist(array $ids): bool
    {
        return [] === $ids || \count($ids) === (int) $this->db()->fetchOne(
            'SELECT COUNT(*) FROM sources WHERE id IN (?)', [$ids], [ArrayParameterType::INTEGER],
        );
    }

    /** @param list<int> $ids the whole new set; the ids must exist (sourcesExist()) */
    public function replaceSources(Student $student, array $ids): void
    {
        $this->db()->executeStatement('DELETE FROM student_sources WHERE student_id = ?', [$student->getId()]);
        foreach ($ids as $id) {
            $this->db()->insert('student_sources', ['student_id' => $student->getId(), 'source_id' => $id]);
        }
    }

    /**
     * Lessons the student visited (attendance_status.visited), including groups it has left.
     *
     * @return array<int, int> group id => count, only for groups with visited lessons
     */
    public function visitedLessonCounts(Student $student): array
    {
        return array_map('intval', $this->db()->fetchAllKeyValue(
            'SELECT a.group_id, COUNT(*) FROM attendance_students s
             JOIN attendance a ON a.id = s.attendance_id
             JOIN attendance_status st ON st.id = s.status_id
             WHERE s.student_id = ? AND st.visited GROUP BY a.group_id',
            [$student->getId()],
        ));
    }

    /** @return list<int> courses the student was added to directly */
    public function courseIds(Student $student): array
    {
        return array_map('intval', $this->db()->fetchFirstColumn(
            'SELECT course_id FROM students_courses WHERE student_id = ? ORDER BY course_id', [$student->getId()],
        ));
    }

    /** @return list<int> direct courses and the courses of the student's groups */
    public function studiedCourseIds(Student $student): array
    {
        return array_map('intval', $this->db()->fetchFirstColumn(
            'SELECT course_id FROM students_courses WHERE student_id = :id
             UNION
             SELECT g.course_id FROM members m JOIN groups g ON g.id = m.group_id
             WHERE m.student_id = :id AND g.course_id IS NOT NULL',
            ['id' => $student->getId()],
        ));
    }

    public function addCourse(Student $student, Course $course): void
    {
        $this->db()->executeStatement(
            'INSERT INTO students_courses (student_id, course_id) VALUES (?, ?) ON CONFLICT DO NOTHING',
            [$student->getId(), $course->getId()],
        );
    }

    public function removeCourse(Student $student, Course $course): void
    {
        $this->db()->delete('students_courses', ['student_id' => $student->getId(), 'course_id' => $course->getId()]);
    }

    /** @return list<array{teacher_id: int, loyalty: int}> the marks the student gave */
    public function teacherMarks(Student $student): array
    {
        return array_map(
            static fn (array $row): array => ['teacher_id' => (int) $row['teacher_id'], 'loyalty' => (int) $row['loyalty']],
            $this->db()->fetchAllAssociative(
                'SELECT teacher_id, loyalty FROM teachers_loyalty WHERE student_id = ? ORDER BY teacher_id', [$student->getId()],
            ),
        );
    }

    public function rateTeacher(Student $student, Teacher $teacher, int $loyalty): void
    {
        $this->db()->executeStatement(
            'INSERT INTO teachers_loyalty (teacher_id, student_id, loyalty) VALUES (?, ?, ?)
             ON CONFLICT (teacher_id, student_id) DO UPDATE SET loyalty = EXCLUDED.loyalty',
            [$teacher->getId(), $student->getId(), $loyalty],
        );
    }

    private function db(): Connection
    {
        return $this->getEntityManager()->getConnection();
    }
}
