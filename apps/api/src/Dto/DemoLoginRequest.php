<?php

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/auth/demo.
 */
final class DemoLoginRequest
{
    public const ROLES = ['admin', 'manager', 'corporate', 'teacher', 'student'];

    public function __construct(
        #[Assert\NotBlank(message: 'Укажите роль')]
        #[Assert\Choice(choices: self::ROLES, message: 'Неизвестная роль')]
        public readonly string $role = '',
    ) {
    }
}
