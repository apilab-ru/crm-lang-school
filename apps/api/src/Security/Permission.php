<?php

namespace App\Security;

/**
 * Permissions that depend only on the role: the role matrix of docs/api-spec.md §8, in one place.
 * Controllers declare them with #[IsGranted(Permission::X)]; Voter\PermissionVoter decides.
 *
 * Rules that depend on the record (own groups, self, a manager vs an admin) live in the
 * per-area voters next to this class; list filtering lives in AccessScope.
 */
final class Permission
{
    /** Courses, languages, course links: create, update, delete. */
    public const CATALOG_EDIT = 'catalog.edit';

    /** Course manuals (links/course/{id}). */
    public const COURSE_LINKS_VIEW = 'course_links.view';

    /** Staff users: list, create, update, delete (record rules: Voter\UserVoter). */
    public const USERS_MANAGE = 'users.manage';

    /** Teachers: create, update, delete (record rules: Voter\TeacherVoter). */
    public const TEACHERS_MANAGE = 'teachers.manage';

    /** Groups: create, update, delete, archive (record rules for members/schedule: Voter\GroupVoter). */
    public const GROUPS_MANAGE = 'groups.manage';

    /** The student list, scoped by AccessScope (record rules: Voter\StudentVoter). */
    public const STUDENTS_LIST = 'students.list';

    /** Students and their courses: create, update, delete. */
    public const STUDENTS_MANAGE = 'students.manage';

    /** A student's marks for teachers: a student gives its own. */
    public const TEACHER_RATE = 'teacher.rate';

    /** Manuals of a student: course links and personal links. */
    public const STUDENT_MANUALS_VIEW = 'student_manuals.view';

    /** Personal links of a student (links/student/{id}). */
    public const STUDENT_LINKS_EDIT = 'student_links.edit';

    /** Payments and balance of a student (record rules: Voter\StudentVoter). */
    public const STUDENT_BALANCE_VIEW = 'student_balance.view';

    /** Payments of students and corporate users: add, delete. */
    public const TRANSACTIONS_MANAGE = 'transactions.manage';

    /** Homework of a held lesson (record rules: Voter\GroupVoter). */
    public const ATTENDANCE_EDIT = 'attendance.edit';

    /** Leads: list, create, update, delete. */
    public const LEADS_MANAGE = 'leads.manage';

    /** The dashboard: totals and the lead statistic. */
    public const STATISTICS_VIEW = 'statistics.view';

    /** @var array<string, list<string>> permission => roles that have it */
    public const MATRIX = [
        self::CATALOG_EDIT => ['admin', 'manager'],
        self::COURSE_LINKS_VIEW => ['admin', 'manager', 'teacher', 'student'],
        self::USERS_MANAGE => ['admin', 'manager'],
        self::TEACHERS_MANAGE => ['admin', 'manager'],
        self::GROUPS_MANAGE => ['admin', 'manager'],
        self::STUDENTS_LIST => ['admin', 'manager', 'corporate', 'teacher'],
        self::STUDENTS_MANAGE => ['admin', 'manager'],
        self::TEACHER_RATE => ['admin', 'manager', 'student'],
        self::STUDENT_MANUALS_VIEW => ['admin', 'manager', 'teacher', 'student'],
        self::STUDENT_LINKS_EDIT => ['admin', 'manager', 'teacher'],
        self::STUDENT_BALANCE_VIEW => ['admin', 'manager', 'student'],
        self::TRANSACTIONS_MANAGE => ['admin', 'manager'],
        self::ATTENDANCE_EDIT => ['admin', 'manager', 'teacher'],
        self::LEADS_MANAGE => ['admin', 'manager'],
        self::STATISTICS_VIEW => ['admin', 'manager'],
    ];
}
