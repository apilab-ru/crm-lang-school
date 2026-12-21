<?php

namespace App\Tests\Security;

use App\Enum\StaffRole;
use App\Security\AccessScope;
use App\Security\AccountUser;
use App\Tests\DatabaseTestCase;
use Doctrine\DBAL\Connection;

/**
 * Visibility rules from docs/api-spec.md §8, on one small school:
 *   teacher T1 teaches group G1, teacher T2 teaches G2;
 *   corporate user C pays for student S1, who is in G1;
 *   student S2 is in G2 and once attended a lesson of G1 (a past group);
 *   student S3 is in no group.
 */
final class AccessScopeTest extends DatabaseTestCase
{
    private AccessScope $scope;

    protected function setUp(): void
    {
        parent::setUp();
        // Built directly: the container drops services that no endpoint uses yet.
        $this->scope = new AccessScope(self::getContainer()->get(Connection::class));
    }

    public function testVisibility(): void
    {
        $admin = $this->data->user(StaffRole::Admin);
        $manager = $this->data->user(StaffRole::Manager);
        $corporate = $this->data->user(StaffRole::Corporate);
        $t1 = $this->data->teacher();
        $t2 = $this->data->teacher();
        $s1 = $this->data->student(corporateManager: $corporate);
        $s2 = $this->data->student();
        $s3 = $this->data->student();
        $g1 = $this->data->group($t1);
        $g2 = $this->data->group($t2);
        $this->data->member($s1, $g1);
        $this->data->member($s2, $g2);
        $this->data->attended($s2, $g1);

        $as = static fn ($account) => new AccountUser($account);

        // Groups
        self::assertNull($this->scope->groupIds($as($admin)));
        self::assertNull($this->scope->groupIds($as($manager)));
        self::assertSame([$g1], $this->scope->groupIds($as($t1)));
        self::assertSame([$g1], $this->scope->groupIds($as($corporate)));
        self::assertEqualsCanonicalizing([$g1, $g2], $this->scope->groupIds($as($s2)), 'past group stays visible');
        self::assertSame([], $this->scope->groupIds($as($s3)));

        // Students
        self::assertNull($this->scope->studentIds($as($admin)));
        self::assertNull($this->scope->studentIds($as($t2)), 'teachers see all students');
        self::assertSame([$s1->getId()], $this->scope->studentIds($as($corporate)));
        self::assertSame([$s2->getId()], $this->scope->studentIds($as($s2)));

        // Single records
        self::assertTrue($this->scope->canSeeGroup($as($t1), $g1));
        self::assertFalse($this->scope->canSeeGroup($as($t1), $g2));
        self::assertFalse($this->scope->canSeeStudent($as($corporate), $s2->getId()));
        self::assertFalse($this->scope->canSeeStudent($as($s1), $s2->getId()));

        // Managing a group: staff, or the group's own teacher
        self::assertTrue($this->scope->canManageGroup($as($manager), $g2));
        self::assertTrue($this->scope->canManageGroup($as($t1), $g1));
        self::assertFalse($this->scope->canManageGroup($as($t1), $g2));
        self::assertFalse($this->scope->canManageGroup($as($corporate), $g1));
        self::assertFalse($this->scope->canManageGroup($as($s1), $g1));
    }

    public function testRestrictBuildsAnInClause(): void
    {
        self::assertSame(['', [], []], AccessScope::restrict('g.id', null));

        [$sql, $params] = AccessScope::restrict('g.id', [3, 5]);
        self::assertSame(' AND g.id IN (:scope)', $sql);
        self::assertSame(['scope' => [3, 5]], $params);

        [, $params] = AccessScope::restrict('g.id', []);
        self::assertSame(['scope' => [0]], $params, 'empty scope matches nothing');
    }
}
