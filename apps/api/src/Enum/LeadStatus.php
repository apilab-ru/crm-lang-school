<?php

namespace App\Enum;

/** `lead_statuses.key`, the status value on the wire (docs/api-spec.md §4). */
enum LeadStatus: string
{
    case New = 'new';
    case Work = 'work';
    case Cancel = 'cancel';
    case Complete = 'complete';
}
