<?php

namespace App\Security;

use App\Enum\AuthType;
use Doctrine\DBAL\ArrayParameterType;
use Doctrine\DBAL\Connection;

/**
 * Which groups and students an account may see (docs/api-spec.md §6.3, §6.5, §8).
 *
 * List endpoints filter with the *Ids() methods; null means "no restriction".
 * Single-record endpoints check with canSee*(); callers answer 404 for invisible records,
 * so ids of other people's records don't leak.
 *
 * Who sees what:
 *  - admin, manager: everything
 *  - teacher:   all students (they enroll students into groups); groups they teach
 *  - corporate: students they pay for (students.corporate_manager); groups with such a student
 *  - student:   only themselves; groups they are or were in (past groups keep old attendance readable)
 */
final class AccessScope
{
    public function __construct(
        private readonly Connection $db,
    ) {
    }

    public static function isStaff(AccountUser $user): bool
    {
        return AuthType::User === $user->getAuthType()
            && \in_array($user->getAccount()->getRoleName(), ['admin', 'manager'], true);
    }

    public static function isCorporate(AccountUser $user): bool
    {
        return AuthType::User === $user->getAuthType() && 'corporate' === $user->getAccount()->getRoleName();
    }

    public static function isTeacher(AccountUser $user): bool
    {
        return AuthType::Teacher === $user->getAuthType();
    }

    public static function isStudent(AccountUser $user): bool
    {
        return AuthType::Student === $user->getAuthType();
    }

    /** @return list<int>|null group ids, or null when every group is visible */
    public function groupIds(AccountUser $user): ?array
    {
        $id = (int) $user->getAccount()->getId();

        return match (true) {
            self::isStaff($user) => null,
            self::isTeacher($user) => $this->ids('SELECT id FROM groups WHERE teacher_id = ?', [$id]),
            self::isStudent($user) => $this->ids(
                'SELECT group_id FROM members WHERE student_id = ?
                 UNION
                 SELECT a.group_id FROM attendance a JOIN attendance_students s ON s.attendance_id = a.id WHERE s.student_id = ?',
                [$id, $id],
            ),
            self::isCorporate($user) => $this->ids(
                'SELECT DISTINCT m.group_id FROM members m JOIN students s ON s.id = m.student_id WHERE s.corporate_manager = ?',
                [$id],
            ),
            default => [],
        };
    }

    /** @return list<int>|null student ids, or null when every student is visible */
    public function studentIds(AccountUser $user): ?array
    {
        $id = (int) $user->getAccount()->getId();

        return match (true) {
            self::isStaff($user), self::isTeacher($user) => null,
            self::isStudent($user) => [$id],
            self::isCorporate($user) => $this->ids('SELECT id FROM students WHERE corporate_manager = ?', [$id]),
            default => [],
        };
    }

    public function canSeeGroup(AccountUser $user, int $groupId): bool
    {
        $ids = $this->groupIds($user);

        return null === $ids || \in_array($groupId, $ids, true);
    }

    public function canSeeStudent(AccountUser $user, int $studentId): bool
    {
        $ids = $this->studentIds($user);

        return null === $ids || \in_array($studentId, $ids, true);
    }

    /** Whether the account may change the group's members, schedule and attendance. */
    public function canManageGroup(AccountUser $user, int $groupId): bool
    {
        if (self::isStaff($user)) {
            return true;
        }

        return self::isTeacher($user) && \in_array($groupId, $this->groupIds($user) ?? [], true);
    }

    /**
     * Adds "AND <column> IN (...)" for the visible ids to a query, or nothing when all are visible.
     * An empty scope yields a condition that matches nothing.
     *
     * @param list<int>|null $ids
     *
     * @return array{string, array<string, mixed>, array<string, mixed>} SQL fragment, parameters, types
     */
    public static function restrict(string $column, ?array $ids, string $parameter = 'scope'): array
    {
        if (null === $ids) {
            return ['', [], []];
        }

        return [" AND $column IN (:$parameter)", [$parameter => $ids ?: [0]], [$parameter => ArrayParameterType::INTEGER]];
    }

    /**
     * @param list<int> $params
     *
     * @return list<int>
     */
    private function ids(string $sql, array $params): array
    {
        return array_map('intval', $this->db->fetchFirstColumn($sql, $params));
    }
}
