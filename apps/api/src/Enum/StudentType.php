<?php

namespace App\Enum;

/**
 * Corporate students are paid for by a corporate user (Student::$corporateManager).
 */
enum StudentType: string
{
    case Simple = 'simple';
    case Corporate = 'corporate';
}
