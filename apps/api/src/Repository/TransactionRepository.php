<?php

namespace App\Repository;

use App\Entity\Group;
use App\Entity\Student;
use App\Entity\Transaction;
use App\Entity\User;
use App\Enum\TransactionEntity;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Payments and balances (docs/api-spec.md §7.3). Lists are ordered from the newest.
 *
 * @extends ServiceEntityRepository<Transaction>
 */
class TransactionRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Transaction::class);
    }

    /** @return list<Transaction> */
    public function findByStudent(Student $student): array
    {
        return $this->findBy(
            ['entityType' => TransactionEntity::Student, 'entityId' => $student->getId()],
            ['dateCreate' => 'DESC', 'id' => 'DESC'],
        );
    }

    /**
     * The company's own rows and the rows of its employees, hidden employees included:
     * the company still paid for their lessons.
     *
     * @return list<Transaction>
     */
    public function findByCorporateUser(User $user): array
    {
        return $this->createQueryBuilder('t')
            ->where('t.entityType = :user AND t.entityId = :id')
            ->orWhere('t.entityType = :student AND t.entityId IN (SELECT s.id FROM '.Student::class.' s WHERE s.corporateManager = :id)')
            ->setParameter('user', TransactionEntity::User)
            ->setParameter('student', TransactionEntity::Student)
            ->setParameter('id', $user->getId())
            ->orderBy('t.dateCreate', 'DESC')->addOrderBy('t.id', 'DESC')
            ->getQuery()->getResult();
    }

    /** Deposits minus payments and withdrawals of the student. */
    public function studentBalance(Student $student): float
    {
        return $this->sum(
            "SELECT SUM(CASE type WHEN 'deposit' THEN value ELSE -value END)
             FROM transactions WHERE entity_type = 'student' AND entity_id = ?",
            [$student->getId()],
        );
    }

    /**
     * The company's own rows (deposits minus payments and withdrawals) minus the payments of its
     * employees. Deposits and withdrawals of an employee belong to that student's balance.
     */
    public function corporateBalance(User $user): float
    {
        return $this->sum(
            "SELECT SUM(CASE WHEN t.type = 'deposit' THEN t.value ELSE -t.value END)
             FROM transactions t
             WHERE (t.entity_type = 'user' AND t.entity_id = :id)
                OR (t.entity_type = 'student' AND t.type = 'payment'
                    AND t.entity_id IN (SELECT id FROM students WHERE corporate_manager = :id))",
            ['id' => $user->getId()],
        );
    }

    /**
     * Charges a student the current price of the group, once per attendance mark; an existing
     * charge keeps its amount. Nothing is charged when the group has no price.
     */
    public function chargeLesson(int $markId, int $studentId, Group $group): void
    {
        $this->getEntityManager()->getConnection()->executeStatement(
            "INSERT INTO transactions (type, entity_type, entity_id, attendee_id, value, date_create, description)
             SELECT 'payment', 'student', CAST(? AS INT), CAST(? AS INT), g.cost, CAST(? AS TIMESTAMP), 'Оплата занятия'
             FROM groups g WHERE g.id = ? AND g.cost > 0
             ON CONFLICT (attendee_id) DO NOTHING",
            [$studentId, $markId, (new \DateTimeImmutable())->format('Y-m-d H:i:s'), $group->getId()],
        );
    }

    public function removeLessonCharge(int $markId): void
    {
        $this->getEntityManager()->getConnection()->delete('transactions', ['attendee_id' => $markId]);
    }

    /** @param array<int|string, mixed> $params */
    private function sum(string $sql, array $params): float
    {
        return (float) $this->getEntityManager()->getConnection()->fetchOne($sql, $params);
    }
}
