<?php

namespace App\Entity;

use App\Enum\AuthType;
use App\Repository\ApiTokenRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * An issued access token. Only its SHA-256 hash is stored, never the token itself.
 */
#[ORM\Entity(repositoryClass: ApiTokenRepository::class)]
#[ORM\Table(name: 'api_tokens')]
#[ORM\Index(name: 'idx_api_tokens_account', columns: ['account_type', 'account_id'])]
class ApiToken
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 64, unique: true)]
    private string $tokenHash;

    #[ORM\Column(length: 20, enumType: AuthType::class)]
    private AuthType $accountType;

    #[ORM\Column]
    private int $accountId;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $expiresAt;

    public function __construct(string $tokenHash, AuthType $accountType, int $accountId, \DateTimeImmutable $expiresAt)
    {
        $this->tokenHash = $tokenHash;
        $this->accountType = $accountType;
        $this->accountId = $accountId;
        $this->createdAt = new \DateTimeImmutable();
        $this->expiresAt = $expiresAt;
    }

    public static function hash(string $plainToken): string
    {
        return hash('sha256', $plainToken);
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getAccountType(): AuthType
    {
        return $this->accountType;
    }

    public function getAccountId(): int
    {
        return $this->accountId;
    }

    public function getExpiresAt(): \DateTimeImmutable
    {
        return $this->expiresAt;
    }

    public function isExpired(\DateTimeImmutable $now = new \DateTimeImmutable()): bool
    {
        return $this->expiresAt <= $now;
    }
}
