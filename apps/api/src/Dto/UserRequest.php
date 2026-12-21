<?php

namespace App\Dto;

use App\Enum\StaffRole;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/users and PATCH /api/users/{id} (docs/api-spec.md §6.2).
 * `password` may be null on update: the stored one is kept.
 */
final class UserRequest
{
    public function __construct(
        #[Assert\NotBlank(message: 'Введите имя', normalizer: 'trim')]
        #[Assert\Length(max: 255)]
        public readonly ?string $name = null,

        #[Assert\NotBlank(message: 'Введите email', normalizer: 'trim')]
        #[Assert\Email(message: 'Некорректный email', normalizer: 'trim')]
        #[Assert\Length(max: 180)]
        public readonly ?string $email = null,

        #[Assert\NotBlank(message: 'Выберите роль')]
        #[Assert\Choice(callback: [self::class, 'roles'], message: 'Неизвестная роль')]
        public readonly ?string $role = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $company = null,

        public readonly ?string $password = null,
    ) {
    }

    /** @return list<string> */
    public static function roles(): array
    {
        return array_column(StaffRole::cases(), 'value');
    }

    public function staffRole(): StaffRole
    {
        return StaffRole::from((string) $this->role);
    }

    public function normalizedEmail(): string
    {
        return mb_strtolower(trim((string) $this->email));
    }
}
