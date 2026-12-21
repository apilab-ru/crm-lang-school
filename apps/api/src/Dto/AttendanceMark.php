<?php

namespace App\Dto;

use App\Enum\HomeworkStatus;
use App\Http\ApiException;
use App\Http\Input;

/**
 * One student's mark in POST /api/groups/{id}/attendances (docs/api-spec.md §6.7).
 * The client also sends `id`, but it can be null for a stored mark, so the mark is found
 * by lesson and student. The rating input sends a string.
 */
final class AttendanceMark
{
    public function __construct(
        public readonly int|string|null $student_id = null,

        public readonly int|string|null $status_id = null,

        public readonly int|float|string|null $rating = null,

        public readonly ?string $comment = null,

        public readonly ?string $homework_status = null,
    ) {
    }

    public function studentId(): int
    {
        return Input::count($this->student_id, 'Ученик') ?? throw ApiException::badRequest('Выберите ученика');
    }

    /** The client's "Не посещал" option has the value 0: no status. */
    public function statusId(): ?int
    {
        return Input::count($this->status_id, 'Статус') ?: null;
    }

    public function rating(): ?int
    {
        $rating = Input::count($this->rating, 'Результат');
        if (null !== $rating && $rating > 100) {
            throw ApiException::badRequest('Поле «Результат» должно быть от 0 до 100');
        }

        return $rating;
    }

    public function homeworkStatusOrNull(): ?HomeworkStatus
    {
        return null === $this->homework_status || '' === $this->homework_status
            ? null
            : (HomeworkStatus::tryFrom($this->homework_status) ?? throw ApiException::badRequest('Неизвестный статус домашнего задания'));
    }
}
