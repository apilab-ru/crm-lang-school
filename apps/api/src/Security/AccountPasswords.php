<?php

namespace App\Security;

use App\Http\ApiException;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * Sets account passwords from forms. Forms always send `password`, usually as null
 * (docs/api-spec.md §1.3): an empty value never replaces the stored hash.
 */
final class AccountPasswords
{
    public function __construct(
        private readonly UserPasswordHasherInterface $hasher,
    ) {
    }

    /** Hashes and stores the password when one is given; returns whether it changed. */
    public function apply(AuthAccount $account, ?string $plain): bool
    {
        if (null === $plain || '' === trim($plain)) {
            return false;
        }
        if (\strlen($plain) > 4096) {
            throw ApiException::badRequest('Слишком длинный пароль');
        }

        $account->setPassword($this->hasher->hashPassword(new AccountUser($account), $plain));

        return true;
    }
}
