<?php

namespace App\Repository;

use App\Entity\ApiToken;
use App\Enum\AuthType;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<ApiToken>
 */
class ApiTokenRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, ApiToken::class);
    }

    public function findOneByPlainToken(string $plainToken): ?ApiToken
    {
        return $this->findOneBy(['tokenHash' => ApiToken::hash($plainToken)]);
    }

    /** Removes expired tokens; returns how many were deleted. */
    public function deleteExpired(\DateTimeImmutable $now = new \DateTimeImmutable()): int
    {
        return $this->createQueryBuilder('t')
            ->delete()
            ->where('t.expiresAt <= :now')
            ->setParameter('now', $now)
            ->getQuery()
            ->execute();
    }

    /** Signs the account out everywhere (deleted account). */
    public function deleteForAccount(AuthType $type, int $accountId): int
    {
        return $this->createQueryBuilder('t')
            ->delete()
            ->where('t.accountType = :type AND t.accountId = :id')
            ->setParameter('type', $type)
            ->setParameter('id', $accountId)
            ->getQuery()
            ->execute();
    }
}
