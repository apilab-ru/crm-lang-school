<?php

namespace App\Repository;

use App\Entity\User;
use App\Enum\AuthType;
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
}
