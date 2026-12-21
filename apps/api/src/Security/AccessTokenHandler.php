<?php

namespace App\Security;

use App\Repository\ApiTokenRepository;
use Symfony\Component\Security\Core\Exception\BadCredentialsException;
use Symfony\Component\Security\Http\AccessToken\AccessTokenHandlerInterface;
use Symfony\Component\Security\Http\Authenticator\Passport\Badge\UserBadge;

/**
 * Resolves `Authorization: Bearer <token>` to the account that owns it.
 */
final class AccessTokenHandler implements AccessTokenHandlerInterface
{
    public function __construct(
        private readonly ApiTokenRepository $tokens,
        private readonly AccountRegistry $accounts,
    ) {
    }

    public function getUserBadgeFrom(#[\SensitiveParameter] string $accessToken): UserBadge
    {
        $token = $this->tokens->findOneByPlainToken($accessToken);
        if (null === $token || $token->isExpired()) {
            throw new BadCredentialsException('Invalid or expired token.');
        }

        $account = $this->accounts->get($token->getAccountType())?->findAccount($token->getAccountId());
        if (null === $account) {
            throw new BadCredentialsException('Token owner no longer exists.');
        }

        $user = new AccountUser($account);

        return new UserBadge($user->getUserIdentifier(), static fn () => $user);
    }
}
