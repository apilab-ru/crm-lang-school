<?php

namespace App\Security\Voter;

use App\Entity\Student;
use App\Security\AccessScope;
use App\Security\AccountUser;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * Record rule for a student (docs/api-spec.md §6.3, §8): admins, managers and teachers see
 * every student, a corporate user its employees, a student itself (AccessScope::studentIds()).
 * Hidden students are visible to nobody. Callers answer 404 when denied.
 *
 * @extends Voter<string, Student>
 */
final class StudentVoter extends Voter
{
    public const VIEW = 'student.view';

    public function __construct(
        private readonly AccessScope $scope,
    ) {
    }

    protected function supports(string $attribute, mixed $subject): bool
    {
        return self::VIEW === $attribute && $subject instanceof Student;
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token, ?Vote $vote = null): bool
    {
        $me = $token->getUser();

        return $me instanceof AccountUser
            && !$subject->isDeleted()
            && $this->scope->canSeeStudent($me, (int) $subject->getId());
    }
}
