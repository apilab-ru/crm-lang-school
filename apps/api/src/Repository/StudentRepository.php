<?php

namespace App\Repository;

use App\Entity\Student;
use App\Enum\AuthType;
use App\Security\AuthAccountRepository;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Student>
 */
class StudentRepository extends ServiceEntityRepository implements AuthAccountRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Student::class);
    }

    public function authType(): AuthType
    {
        return AuthType::Student;
    }

    public function findAccountByLogin(string $login): ?Student
    {
        $login = mb_strtolower(trim($login));

        return '' === $login ? null : $this->findOneBy(['email' => $login, 'deletedAt' => null]);
    }

    /** Hidden (soft-deleted) accounts can't log in, and their tokens stop working. */
    public function findAccount(int $id): ?Student
    {
        return $this->findOneBy(['id' => $id, 'deletedAt' => null]);
    }
}
