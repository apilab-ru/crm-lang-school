<?php

namespace App\Dto;

use App\Enum\AuthType;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/auth/login.
 */
final class LoginRequest
{
    public function __construct(
        #[Assert\NotBlank(message: 'Введите логин')]
        #[Assert\Length(max: 180)]
        public readonly string $login = '',

        #[Assert\NotBlank(message: 'Введите пароль')]
        #[Assert\Length(max: 4096)]
        public readonly string $password = '',

        #[Assert\NotBlank(message: 'Укажите тип пользователя')]
        #[Assert\Choice(callback: [self::class, 'types'], message: 'Неизвестный тип пользователя')]
        public readonly string $type = '',
    ) {
    }

    /** @return list<string> */
    public static function types(): array
    {
        return array_column(AuthType::cases(), 'value');
    }

    public function authType(): AuthType
    {
        return AuthType::from($this->type);
    }
}
