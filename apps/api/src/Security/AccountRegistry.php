<?php

namespace App\Security;

use App\Enum\AuthType;
use Symfony\Component\DependencyInjection\Attribute\AutowireIterator;

/**
 * Finds the account repository for a login type.
 */
final class AccountRegistry
{
    /** @var array<string, AuthAccountRepository> */
    private array $repositories = [];

    /**
     * @param iterable<AuthAccountRepository> $repositories
     */
    public function __construct(
        #[AutowireIterator(AuthAccountRepository::TAG)] iterable $repositories,
    ) {
        foreach ($repositories as $repository) {
            $this->repositories[$repository->authType()->value] = $repository;
        }
    }

    public function get(AuthType $type): ?AuthAccountRepository
    {
        return $this->repositories[$type->value] ?? null;
    }
}
