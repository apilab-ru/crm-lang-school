<?php

namespace App\Security;

use App\Enum\AuthType;

/**
 * An entity a person can log in as: staff user, student or teacher.
 */
interface AuthAccount
{
    public static function authType(): AuthType;

    public function getId(): ?int;

    public function getEmail(): ?string;

    /** Password hash, or null when the account can't log in. */
    public function getPassword(): ?string;

    /** @param string|null $password an already hashed password */
    public function setPassword(?string $password): static;

    /** One of UserRole: admin, manager, corporate, teacher, student. */
    public function getRoleName(): string;

    /**
     * The `UserClient` shape returned by auth endpoints:
     * {id, name, email, role, photo, company}.
     *
     * @return array<string, mixed>
     */
    public function toClient(): array;
}
