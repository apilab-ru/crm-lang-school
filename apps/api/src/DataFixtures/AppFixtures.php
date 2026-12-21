<?php

namespace App\DataFixtures;

use App\Entity\User;
use App\Enum\StaffRole;
use App\Security\AccountUser;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * Demo staff accounts for local development. Run with --append so nothing is purged:
 *   bin/console doctrine:fixtures:load --append
 * Accounts whose e-mail already exists (e.g. in a restored dump) are skipped.
 * Login: admin@admin.ru / admin, type "user".
 */
class AppFixtures extends Fixture
{
    public function __construct(
        private readonly UserPasswordHasherInterface $hasher,
    ) {
    }

    public function load(ObjectManager $manager): void
    {
        $accounts = [
            $this->staff('Администратор', 'admin@admin.ru', 'admin', StaffRole::Admin),
            $this->staff('Менеджер', 'manager@admin.ru', 'manager', StaffRole::Manager),
            $this->staff('Корпоративный клиент', 'corporate@admin.ru', 'corporate', StaffRole::Corporate)
                ->setCompany('ООО Пример'),
        ];

        $users = $manager->getRepository(User::class);
        foreach ($accounts as $account) {
            if (null === $users->findOneBy(['email' => $account->getEmail()])) {
                $manager->persist($account);
            }
        }

        $manager->flush();
    }

    private function staff(string $name, string $email, string $password, StaffRole $role): User
    {
        $user = (new User())->setName($name)->setEmail($email)->setRole($role);

        return $user->setPassword($this->hasher->hashPassword(new AccountUser($user), $password));
    }
}
