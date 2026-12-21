<?php

namespace App\Security;

use App\Enum\AuthType;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * The accounts visitors of the portfolio demo can enter without a password, one per role.
 * Only accounts listed in DEMO_ACCOUNTS are reachable this way.
 */
final class DemoAccounts
{
    /** @param array<string, int> $ids role => account id in the table of that role */
    public function __construct(
        private readonly AccountRegistry $accounts,
        #[Autowire('%env(json:DEMO_ACCOUNTS)%')] private readonly array $ids,
    ) {
    }

    public function find(string $role): ?AuthAccount
    {
        if (!isset($this->ids[$role])) {
            return null;
        }

        // Teachers and students have their own tables; the other roles are staff users.
        $type = AuthType::tryFrom($role) ?? AuthType::User;
        $account = $this->accounts->get($type)?->findAccount((int) $this->ids[$role]);

        // The role of a staff account can be edited, so the id alone doesn't guarantee it.
        return $account?->getRoleName() === $role ? $account : null;
    }
}
