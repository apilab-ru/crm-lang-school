<?php

namespace App\Enum;

/**
 * Login "type": selects which account table is checked (docs/api-spec.md §4).
 */
enum AuthType: string
{
    case User = 'user';
    case Student = 'student';
    case Teacher = 'teacher';
}
