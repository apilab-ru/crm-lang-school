<?php

namespace App\Repository;

use App\Entity\User;
use App\Enum\AuthType;
use App\Enum\StaffRole;
use App\Security\AuthAccountRepository;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<User>
 */
class UserRepository extends ServiceEntityRepository implements AuthAccountRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, User::class);
    }

    public function authType(): AuthType
    {
        return AuthType::User;
    }

    public function findAccountByLogin(string $login): ?User
    {
        return $this->findOneBy(['email' => mb_strtolower(trim($login))]);
    }

    public function findAccount(int $id): ?User
    {
        return $this->find($id);
    }

    public function countAdmins(): int
    {
        return $this->count(['role' => StaffRole::Admin]);
    }

    /**
     * What a corporate user still pays for; a delete is refused while any count > 0.
     *
     * @return array{students: int, transactions: int}
     */
    public function usage(User $user): array
    {
        /** @var array{students: int, transactions: int} */
        return array_map('intval', $this->getEntityManager()->getConnection()->fetchAssociative(
            "SELECT (SELECT COUNT(*) FROM students WHERE corporate_manager = :id AND deleted_at IS NULL) AS students,
                    (SELECT COUNT(*) FROM transactions WHERE entity_type = 'user' AND entity_id = :id) AS transactions",
            ['id' => $user->getId()],
        ));
    }
}
