<?php

namespace App\Enum;

/** `Group.type_visit` (docs/api-spec.md §4): daytime or evening classes. */
enum GroupVisitType: string
{
    case Daytime = 'daytime';
    case Evening = 'evening';
}
