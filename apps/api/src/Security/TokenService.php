<?php

namespace App\Security;

use App\Entity\ApiToken;
use App\Repository\ApiTokenRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Issues and revokes opaque Bearer tokens.
 */
final class TokenService
{
    private readonly \DateInterval $ttl;

    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly ApiTokenRepository $tokens,
        #[Autowire(env: 'API_TOKEN_TTL')] string $ttl,
    ) {
        $this->ttl = new \DateInterval($ttl);
    }

    /** Creates a token for the account and returns the plain value (shown to the client once). */
    public function issue(AuthAccount $account): string
    {
        $plain = bin2hex(random_bytes(32));

        $this->em->persist(new ApiToken(
            ApiToken::hash($plain),
            $account::authType(),
            (int) $account->getId(),
            (new \DateTimeImmutable())->add($this->ttl),
        ));
        $this->em->flush();

        return $plain;
    }

    public function revoke(string $plainToken): void
    {
        $token = $this->tokens->findOneByPlainToken($plainToken);
        if (null !== $token) {
            $this->em->remove($token);
            $this->em->flush();
        }
    }
}
