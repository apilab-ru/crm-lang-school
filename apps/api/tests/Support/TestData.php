<?php

namespace App\Tests\Support;

use App\Entity\Course;
use App\Entity\Lang;
use App\Entity\Student;
use App\Entity\Teacher;
use App\Entity\User;
use App\Enum\StaffRole;
use App\Enum\StudentType;
use App\Security\AccountUser;
use App\Security\AuthAccount;
use Doctrine\DBAL\Connection;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * Builds test records with sensible defaults. Every method saves immediately.
 * Tables without an entity yet are filled with plain SQL.
 */
final class TestData
{
    private int $sequence = 0;

    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly Connection $db,
        private readonly UserPasswordHasherInterface $hasher,
    ) {
    }

    public function user(StaffRole $role = StaffRole::Admin, ?string $email = null, ?string $password = 'secret'): User
    {
        $user = (new User())
            ->setName(ucfirst($role->value).' '.++$this->sequence)
            ->setEmail($email ?? $role->value.$this->sequence.'@test.ru')
            ->setRole($role);

        return $this->save($user, $password);
    }

    public function student(?string $email = null, ?string $password = 'secret', ?User $corporateManager = null): Student
    {
        $student = (new Student())
            ->setName('Student '.++$this->sequence)
            ->setEmail($email ?? 'student'.$this->sequence.'@test.ru')
            ->setType(null === $corporateManager ? StudentType::Simple : StudentType::Corporate)
            ->setCorporateManager($corporateManager);

        return $this->save($student, $password);
    }

    public function teacher(?string $email = null, ?string $password = 'secret'): Teacher
    {
        $teacher = (new Teacher())
            ->setName('Teacher '.++$this->sequence)
            ->setEmail($email ?? 'teacher'.$this->sequence.'@test.ru');

        return $this->save($teacher, $password);
    }

    public function lang(string $name = 'Английский'): Lang
    {
        $lang = (new Lang())->setName($name);
        $this->em->persist($lang);
        $this->em->flush();

        return $lang;
    }

    public function course(?Lang $lang = null, string $name = 'Basic English A1'): Course
    {
        $course = (new Course())->setName($name)->setLang($lang ?? $this->lang())->setLessons(24)->setTotalPrice('360.00');
        $this->em->persist($course);
        $this->em->flush();

        return $course;
    }

    /**
     * An account of the role from docs/api-spec.md §8: admin, manager, corporate, teacher or student.
     */
    public function account(string $role): AuthAccount
    {
        return match ($role) {
            'teacher' => $this->teacher(),
            'student' => $this->student(),
            default => $this->user(StaffRole::from($role)),
        };
    }

    /**
     * Three groups and an account of each role (docs/api-spec.md §8) to check group scoping:
     *  - group 1: taught by "teacher", members "student" and the employee of "corporate";
     *  - group 2: archived, another teacher; "student" attended it but is no longer a member;
     *  - group 3: another teacher, nobody from the accounts.
     * The admin and the manager see all three.
     *
     * @return array{accounts: array<string, AuthAccount>, groups: list<int>, employee: Student, otherTeacher: Teacher}
     */
    public function groupScope(): array
    {
        $corporate = $this->user(StaffRole::Corporate);
        $employee = $this->student(corporateManager: $corporate);
        $teacher = $this->teacher();
        $otherTeacher = $this->teacher();
        $student = $this->student();
        $lang = $this->lang();

        $groups = [$this->group($teacher, $lang), $this->group($otherTeacher, $lang, 'archive'), $this->group($otherTeacher, $lang)];
        $this->member($student, $groups[0]);
        $this->member($employee, $groups[0]);
        $this->attended($student, $groups[1]);

        return [
            'accounts' => [
                'admin' => $this->user(StaffRole::Admin),
                'manager' => $this->user(StaffRole::Manager),
                'corporate' => $corporate,
                'teacher' => $teacher,
                'student' => $student,
            ],
            'groups' => $groups,
            'employee' => $employee,
            'otherTeacher' => $otherTeacher,
        ];
    }

    /** @return int group id */
    public function group(Teacher $teacher, ?Lang $lang = null, string $status = 'work', ?Course $course = null): int
    {
        $lang ??= $this->lang();

        return (int) $this->db->fetchOne(
            'INSERT INTO groups (name, status, lang_id, teacher_id, course_id) VALUES (?, ?, ?, ?, ?) RETURNING id',
            ['Group '.++$this->sequence, $status, $lang->getId(), $teacher->getId(), $course?->getId()],
        );
    }

    /** The price of one lesson of the group, charged to a student for a status with `charge`. */
    public function groupCost(int $groupId, ?string $cost): void
    {
        $this->db->executeStatement('UPDATE groups SET cost = ? WHERE id = ?', [$cost, $groupId]);
    }

    /** @return int source id */
    public function source(string $name = 'Instagram'): int
    {
        return (int) $this->db->fetchOne('INSERT INTO sources (name) VALUES (?) RETURNING id', [$name]);
    }

    public function studentSource(Student $student, int $sourceId): void
    {
        $this->db->insert('student_sources', ['student_id' => $student->getId(), 'source_id' => $sourceId]);
    }

    /** @return int level id */
    public function level(string $name = 'A1'): int
    {
        return (int) $this->db->fetchOne('INSERT INTO levels (name) VALUES (?) RETURNING id', [$name]);
    }

    /** @return int category id */
    public function category(string $name = 'Взрослые', int $age = 18): int
    {
        return (int) $this->db->fetchOne('INSERT INTO categories (name, age) VALUES (?, ?) RETURNING id', [$name, $age]);
    }

    /** @return int attendance status id */
    public function attendanceStatus(string $name = 'Посетил', bool $charge = true, bool $visited = true): int
    {
        return (int) $this->db->fetchOne(
            'INSERT INTO attendance_status (name, charge, visited) VALUES (?, ?, ?) RETURNING id',
            [$name, $charge ? 'true' : 'false', $visited ? 'true' : 'false'],
        );
    }

    /** A manual link of a course or a personal link of a student. @return int link id */
    public function link(string $entity, int $entityId, string $name = 'Manual', string $url = 'https://example.com'): int
    {
        return (int) $this->db->fetchOne(
            'INSERT INTO links (name, link, entity, entity_id) VALUES (?, ?, ?, ?) RETURNING id',
            [$name, $url, $entity, $entityId],
        );
    }

    /** A schedule slot: regular on $dayWeek, or one-off on $date when given. @return int lesson id */
    public function lesson(int $groupId, int $dayWeek = 1, string $start = '18:00', string $end = '19:30', ?string $date = null): int
    {
        return (int) $this->db->fetchOne(
            'INSERT INTO lessons (group_id, is_regular, day_week, time_start, time_end, date) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
            [$groupId, null === $date ? 'true' : 'false', null === $date ? $dayWeek : null, $start, $end, $date],
        );
    }

    public function studentCourse(Student $student, Course $course): void
    {
        $this->db->insert('students_courses', ['student_id' => $student->getId(), 'course_id' => $course->getId()]);
    }

    /** A student's loyalty mark for a teacher (0-10), the base of the teacher rate. */
    public function rateTeacher(Teacher $teacher, Student $student, int $loyalty): void
    {
        $this->db->insert('teachers_loyalty', [
            'teacher_id' => $teacher->getId(), 'student_id' => $student->getId(), 'loyalty' => $loyalty,
        ]);
    }

    /** A balance transaction of a student or a corporate user ($type: deposit, payment, withdrawal). @return int transaction id */
    public function transaction(string $entityType, int $entityId, string $type, string $value, string $date = '2026-01-15 18:30:00', ?string $description = null): int
    {
        return (int) $this->db->fetchOne(
            'INSERT INTO transactions (type, entity_type, entity_id, value, date_create, description) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
            [$type, $entityType, $entityId, $value, $date, $description],
        );
    }

    /** The lead status lookup rows. Needed before lead(). @return array<string, int> key => id */
    public function leadStatuses(): array
    {
        $ids = [];
        foreach (['new' => 'Новый', 'work' => 'В работе', 'cancel' => 'Отменён', 'complete' => 'Завершён'] as $key => $name) {
            $ids[$key] = (int) $this->db->fetchOne('INSERT INTO lead_statuses (name, key) VALUES (?, ?) RETURNING id', [$name, $key]);
        }

        return $ids;
    }

    /** @return int lead id */
    public function lead(string $name = 'Lead', string $status = 'new', ?string $dateCreate = null, ?string $phone = null, ?string $comment = null, ?int $studentId = null): int
    {
        return (int) $this->db->fetchOne(
            'INSERT INTO leads (name, status, date_create, phone, comment, student_id)
             VALUES (?, (SELECT id FROM lead_statuses WHERE key = ?), ?, ?, ?, ?) RETURNING id',
            [$name, $status, $dateCreate ?? gmdate('Y-m-d'), $phone, $comment, $studentId],
        );
    }

    public function leadSource(int $leadId, int $sourceId): void
    {
        $this->db->insert('leads_sources', ['lead_id' => $leadId, 'source_id' => $sourceId]);
    }

    public function member(Student $student, int $groupId): void
    {
        $this->db->insert('members', ['student_id' => $student->getId(), 'group_id' => $groupId]);
    }

    /** Records that the student attended a lesson of the group (without being a member now). */
    public function attended(Student $student, int $groupId, string $date = '2026-01-15', string $time = '18:00', ?int $statusId = null): void
    {
        $attendanceId = (int) $this->db->fetchOne(
            'INSERT INTO attendance (group_id, date, time) VALUES (?, ?, ?)
             ON CONFLICT (group_id, date, time) DO UPDATE SET date = EXCLUDED.date RETURNING id',
            [$groupId, $date, $time],
        );
        $this->db->insert('attendance_students', [
            'attendance_id' => $attendanceId, 'student_id' => $student->getId(), 'status_id' => $statusId,
        ]);
    }

    /**
     * @template T of AuthAccount
     *
     * @param T $account
     *
     * @return T
     */
    private function save(AuthAccount $account, ?string $password): AuthAccount
    {
        if (null !== $password) {
            $account->setPassword($this->hasher->hashPassword(new AccountUser($account), $password));
        }
        $this->em->persist($account);
        $this->em->flush();

        return $account;
    }
}
