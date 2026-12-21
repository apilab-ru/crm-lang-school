<?php

namespace App\Security\Voter;

use App\Entity\Group;
use App\Security\AccessScope;
use App\Security\AccountUser;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * Record rules for a group (docs/api-spec.md §6.5, §6.6, §8):
 *  - VIEW:   the group, its members and schedule. Admins and managers see all groups; a teacher
 *            its own; a student the groups it is or was in; a corporate user the groups with
 *            its employees (AccessScope::groupIds()). Callers answer 404 when denied.
 *  - MANAGE: members and schedule. Admins, managers and the group's teacher.
 *
 * @extends Voter<string, Group>
 */
final class GroupVoter extends Voter
{
    public const VIEW = 'group.view';
    public const MANAGE = 'group.manage';

    public function __construct(
        private readonly AccessScope $scope,
    ) {
    }

    protected function supports(string $attribute, mixed $subject): bool
    {
        return \in_array($attribute, [self::VIEW, self::MANAGE], true) && $subject instanceof Group;
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token, ?Vote $vote = null): bool
    {
        $me = $token->getUser();
        if (!$me instanceof AccountUser) {
            return false;
        }

        return self::VIEW === $attribute
            ? $this->scope->canSeeGroup($me, (int) $subject->getId())
            : $this->scope->canManageGroup($me, (int) $subject->getId());
    }
}
