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

    /** @var array<string, list<string>> permission => roles that have it */
    public const MATRIX = [
        self::CATALOG_EDIT => ['admin', 'manager'],
        self::COURSE_LINKS_VIEW => ['admin', 'manager', 'teacher', 'student'],
        self::USERS_MANAGE => ['admin', 'manager'],
        self::TEACHERS_MANAGE => ['admin', 'manager'],
        self::GROUPS_MANAGE => ['admin', 'manager'],
    ];
}
