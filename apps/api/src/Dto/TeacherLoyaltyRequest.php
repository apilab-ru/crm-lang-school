<?php

namespace App\Dto;

use App\Http\ApiException;
use App\Http\Input;

/**
 * Body of POST /api/students/{id}/loyalty: the student's mark for a teacher (docs/api-spec.md §6.3).
 */
final class TeacherLoyaltyRequest
{
    public function __construct(
        public readonly int|string|null $teacher_id = null,

        public readonly int|float|string|null $loyalty = null,
    ) {
    }

    public function teacherId(): int
    {
        return Input::count($this->teacher_id, 'Педагог') ?? throw ApiException::badRequest('Выберите педагога');
    }

    public function loyalty(): int
    {
        return Input::loyalty($this->loyalty, 'Оценка') ?? throw ApiException::badRequest('Поставьте оценку');
    }
}
