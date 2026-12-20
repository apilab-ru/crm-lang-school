<?php

namespace App\Security\Voter;

use App\Security\AccountUser;
use App\Security\Permission;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * Grants the role-only permissions listed in Permission::MATRIX.
 *
 * @extends Voter<string, mixed>
 */
final class PermissionVoter extends Voter
{
    protected function supports(string $attribute, mixed $subject): bool
    {
        return isset(Permission::MATRIX[$attribute]);
    }

    public function supportsAttribute(string $attribute): bool
    {
        return isset(Permission::MATRIX[$attribute]);
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token, ?Vote $vote = null): bool
    {
        $user = $token->getUser();

        return $user instanceof AccountUser
            && \in_array($user->getAccount()->getRoleName(), Permission::MATRIX[$attribute], true);
    }
}
