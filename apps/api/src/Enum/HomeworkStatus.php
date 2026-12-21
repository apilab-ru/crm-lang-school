<?php

namespace App\Enum;

/** Homework a student did for a lesson (docs/api-spec.md §5.6). */
enum HomeworkStatus: string
{
    case Complete = 'complete';
    case Part = 'part';
    case NotReady = 'not_ready';
}
