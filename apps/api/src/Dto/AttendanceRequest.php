<?php

namespace App\Dto;

use App\Http\Wire\DateTimeDto;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/groups/{id}/attendances (docs/api-spec.md §6.7).
 */
final class AttendanceRequest
{
    public function __construct(
        #[Assert\NotNull(message: 'Не указан ученик')]
        #[Assert\Valid]
        public readonly ?AttendanceMark $attendance = null,

        #[Assert\NotNull(message: 'Не указано время занятия')]
        #[Assert\Valid]
        public readonly ?DateTimeDto $dateTime = null,
    ) {
    }
}
