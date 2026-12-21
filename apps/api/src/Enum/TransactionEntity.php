<?php

namespace App\Enum;

/** Whose balance a money operation changes (docs/api-spec.md §7.3). */
enum TransactionEntity: string
{
    case Student = 'student';
    case User = 'user';
}
