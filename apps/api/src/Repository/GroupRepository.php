<?php

namespace App\Repository;

use App\Entity\Group;
use App\Entity\Student;
use App\Entity\Teacher;
use App\Security\AccessScope;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Groups and their members (the `members` link table, primary key (student_id, group_id)).
 *
 * @extends ServiceEntityRepository<Group>
 */
class GroupRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Group::class);
    }

    /**
     * @param list<int>|null $ids visible group ids, null for all (AccessScope::groupIds())
     *
     * @return list<Group> groups of every status, the client hides archived ones itself
     */
    public function findScoped(?array $ids, ?int $corporateManager = null): array
    {
        $qb = $this->createQueryBuilder('g')->orderBy('g.id', 'ASC');
        if (null !== $ids) {
            $qb->andWhere('g.id IN (:ids)')->setParameter('ids', $ids ?: [0]);
        }
        if (null !== $corporateManager) {
            $qb->andWhere('g.id IN (:managed)')->setParameter('managed', $this->idsWithEmployeesOf($corporateManager) ?: [0]);
        }

        return $qb->getQuery()->getResult();
    }

    /** @return list<Group> */
    public function findByTeacher(Teacher $teacher): array
    {
        return $this->findBy(['teacher' => $teacher], ['id' => 'ASC']);
    }

    /** @return list<Group> groups the student is a member of now, every status */
    public function findByStudent(Student $student): array
    {
        $ids = $this->getEntityManager()->getConnection()->fetchFirstColumn(
            'SELECT group_id FROM members WHERE student_id = ?', [$student->getId()],
        );

        return $this->findBy(['id' => array_map('intval', $ids)], ['id' => 'ASC']);
    }

    /** @param list<int> $groupIds whether the teacher teaches one of these groups */
    public function hasTeacher(array $groupIds, Teacher $teacher): bool
    {
        return $this->count(['id' => $groupIds, 'teacher' => $teacher]) > 0;
    }

    /**
     * Visible (not hidden) members of each group.
     *
     * @param list<int> $groupIds
     *
     * @return array<int, int> group id => count, only for groups with members
     */
    public function studentCounts(array $groupIds): array
    {
        if ([] === $groupIds) {
            return [];
        }
        [$in, $params, $types] = AccessScope::restrict('m.group_id', $groupIds, 'groups');

        return array_map('intval', $this->getEntityManager()->getConnection()->fetchAllKeyValue(
            "SELECT m.group_id, COUNT(*) FROM members m JOIN students s ON s.id = m.student_id
             WHERE s.deleted_at IS NULL$in GROUP BY m.group_id",
            $params, $types,
        ));
    }

    /**
     * @param list<int>|null $studentIds visible student ids, null for all (AccessScope::studentIds())
     *
     * @return list<Student> visible (not hidden) members
     */
    public function members(Group $group, ?array $studentIds): array
    {
        [$in, $params, $types] = AccessScope::restrict('student_id', $studentIds);
        $ids = $this->getEntityManager()->getConnection()->fetchFirstColumn(
            "SELECT student_id FROM members WHERE group_id = :group$in",
            ['group' => $group->getId()] + $params, $types,
        );

        return [] === $ids ? [] : $this->getEntityManager()->getRepository(Student::class)
            ->findBy(['id' => array_map('intval', $ids), 'deletedAt' => null], ['name' => 'ASC', 'id' => 'ASC']);
    }

    /** Enrolling twice is a no-op (docs/api-spec.md §7.2). */
    public function addMember(Group $group, Student $student): void
    {
        $this->getEntityManager()->getConnection()->executeStatement(
            'INSERT INTO members (student_id, group_id) VALUES (?, ?) ON CONFLICT DO NOTHING',
            [$student->getId(), $group->getId()],
        );
    }

    /** Attendance and payments of the student stay (docs/api-spec.md §7.2). */
    public function removeMember(Group $group, Student $student): void
    {
        $this->getEntityManager()->getConnection()->executeStatement(
            'DELETE FROM members WHERE student_id = ? AND group_id = ?',
            [$student->getId(), $group->getId()],
        );
    }

    /** Recorded lessons; a group with attendance can't be deleted, only archived (§7.5). */
    public function attendanceCount(Group $group): int
    {
        return (int) $this->getEntityManager()->getConnection()->fetchOne(
            'SELECT COUNT(*) FROM attendance WHERE group_id = ?', [$group->getId()],
        );
    }

    /** @return list<int> groups with at least one student the corporate user pays for */
    private function idsWithEmployeesOf(int $userId): array
    {
        return array_map('intval', $this->getEntityManager()->getConnection()->fetchFirstColumn(
            'SELECT DISTINCT m.group_id FROM members m JOIN students s ON s.id = m.student_id WHERE s.corporate_manager = ?',
            [$userId],
        ));
    }
}
