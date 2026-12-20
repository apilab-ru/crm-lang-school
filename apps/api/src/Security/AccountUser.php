<?php

namespace App\Security;

use App\Enum\AuthType;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\UserInterface;

/**
 * The authenticated principal: wraps whichever account (user/student/teacher) logged in.
 * Roles become ROLE_ADMIN, ROLE_MANAGER, ROLE_CORPORATE, ROLE_TEACHER, ROLE_STUDENT.
 */
final class AccountUser implements UserInterface, PasswordAuthenticatedUserInterface
{
    public function __construct(
        private readonly AuthAccount $account,
    ) {
    }

    public function getAccount(): AuthAccount
    {
        return $this->account;
    }

    public function getAuthType(): AuthType
    {
        return $this->account::authType();
    }

    public function getRoles(): array
    {
        return ['ROLE_'.strtoupper($this->account->getRoleName())];
    }

    public function getPassword(): ?string
    {
        return $this->account->getPassword();
    }

    public function getUserIdentifier(): string
    {
        return $this->getAuthType()->value.':'.$this->account->getId();
    }
}
