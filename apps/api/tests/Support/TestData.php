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
    public function group(Teacher $teacher, ?Lang $lang = null, string $status = 'work'): int
    {
        $lang ??= $this->lang();

        return (int) $this->db->fetchOne(
            'INSERT INTO groups (name, status, lang_id, teacher_id) VALUES (?, ?, ?, ?) RETURNING id',
            ['Group '.++$this->sequence, $status, $lang->getId(), $teacher->getId()],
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

    public function member(Student $student, int $groupId): void
    {
        $this->db->insert('members', ['student_id' => $student->getId(), 'group_id' => $groupId]);
    }

    /** Records that the student attended a lesson of the group (without being a member now). */
    public function attended(Student $student, int $groupId, string $date = '2026-01-15', string $time = '18:00'): void
    {
        $attendanceId = (int) $this->db->fetchOne(
            'INSERT INTO attendance (group_id, date, time) VALUES (?, ?, ?)
             ON CONFLICT (group_id, date, time) DO UPDATE SET date = EXCLUDED.date RETURNING id',
            [$groupId, $date, $time],
        );
        $this->db->insert('attendance_students', ['attendance_id' => $attendanceId, 'student_id' => $student->getId()]);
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
