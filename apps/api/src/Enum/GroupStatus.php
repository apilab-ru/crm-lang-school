<?php

namespace App\Enum;

/**
 * Group status (docs/api-spec.md §4). Archiving sets `archive`, restoring sets `recruiting`.
 */
enum GroupStatus: string
{
    case Other = 'other';
    case Work = 'work';
    case Recruiting = 'recruiting';
    case Archive = 'archive';
}
