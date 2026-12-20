<?php

namespace App\Enum;

/**
 * Roles of staff accounts in the `users` table.
 * Students and teachers always have the role "student" / "teacher".
 */
enum StaffRole: string
{
    case Admin = 'admin';
    case Manager = 'manager';
    case Corporate = 'corporate';
}
