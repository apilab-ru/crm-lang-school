<?php

namespace App\Security;

use App\Enum\AuthType;
use Symfony\Component\DependencyInjection\Attribute\AutoconfigureTag;

/**
 * Implemented by the repository of each account table.
 * Add one for students and teachers when those entities exist.
 */
#[AutoconfigureTag(self::TAG)]
interface AuthAccountRepository
{
    public const TAG = 'app.auth_account_repository';

    public function authType(): AuthType;

    public function findAccountByLogin(string $login): ?AuthAccount;

    public function findAccount(int $id): ?AuthAccount;
}
