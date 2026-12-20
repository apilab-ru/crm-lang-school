<?php

namespace App\Security\Voter;

use App\Entity\User;
use App\Enum\AuthType;
use App\Enum\StaffRole;
use App\Security\AccessScope;
use App\Security\AccountUser;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * Record rules for staff users (docs/api-spec.md §6.2, §8):
 *  - VIEW:   admins and managers see everyone; a corporate user sees itself (the cabinet);
 *  - MANAGE: admins and managers, but a manager can't touch an admin. The subject is the
 *            user being changed, or the role being assigned (create, promotion).
 *
 * @extends Voter<string, User|StaffRole>
 */
final class UserVoter extends Voter
{
    public const VIEW = 'user.view';
    public const MANAGE = 'user.manage';

    protected function supports(string $attribute, mixed $subject): bool
    {
        return match ($attribute) {
            self::VIEW => $subject instanceof User,
            self::MANAGE => $subject instanceof User || $subject instanceof StaffRole,
            default => false,
        };
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token, ?Vote $vote = null): bool
    {
        $me = $token->getUser();
        if (!$me instanceof AccountUser) {
            return false;
        }

        if (self::VIEW === $attribute) {
            return AccessScope::isStaff($me)
                || (AuthType::User === $me->getAuthType() && $me->getAccount()->getId() === $subject->getId());
        }

        if (!AccessScope::isStaff($me)) {
            return false;
        }
        $role = $subject instanceof User ? $subject->getRole() : $subject;
        if (StaffRole::Admin === $role && 'manager' === $me->getAccount()->getRoleName()) {
            $vote?->addReason('Менеджер не может управлять администраторами');

            return false;
        }

        return true;
    }
}
