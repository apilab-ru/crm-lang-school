<?php

namespace App\Security\Voter;

use App\Entity\Teacher;
use App\Enum\AuthType;
use App\Security\AccessScope;
use App\Security\AccountUser;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * Record rule for the teacher card (docs/api-spec.md §6.8, §8): admins and managers see every
 * teacher, a teacher sees itself. Everyone else sees only the public list. Hidden teachers
 * are visible to nobody.
 *
 * @extends Voter<string, Teacher>
 */
final class TeacherVoter extends Voter
{
    public const VIEW = 'teacher.view';

    protected function supports(string $attribute, mixed $subject): bool
    {
        return self::VIEW === $attribute && $subject instanceof Teacher;
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token, ?Vote $vote = null): bool
    {
        $me = $token->getUser();
        if (!$me instanceof AccountUser || $subject->isDeleted()) {
            return false;
        }

        return AccessScope::isStaff($me)
            || (AuthType::Teacher === $me->getAuthType() && $me->getAccount()->getId() === $subject->getId());
    }
}
