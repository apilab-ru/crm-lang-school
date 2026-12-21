<?php

namespace App\Enum;

/** What a manual link belongs to (docs/api-spec.md §6.4). */
enum LinkEntity: string
{
    case Course = 'course';
    case Student = 'student';
}
