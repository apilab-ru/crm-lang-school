<?php

namespace App\Dto;

use App\Http\ApiException;
use App\Http\Input;
use App\Http\Wire\DateDto;
use App\Http\Wire\TimeDto;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/lessons/group/{groupId} and PATCH /api/lessons/{id} (docs/api-spec.md §6.6).
 *  - regular lesson: `day_week` 1-7, `date` is ignored;
 *  - one-off lesson: `date` is required, `day_week` is ignored;
 *  - `time_end` after `time_start`.
 * PATCH may also send `group_id` to move the slot to another group.
 */
final class LessonRequest
{
    public function __construct(
        public readonly bool|int|string|null $is_regular = null,

        public readonly int|string|null $day_week = null,

        #[Assert\Valid]
        public readonly ?DateDto $date = null,

        #[Assert\NotNull(message: 'Укажите время начала')]
        #[Assert\Valid]
        public readonly ?TimeDto $time_start = null,

        #[Assert\NotNull(message: 'Укажите время окончания')]
        #[Assert\Valid]
        public readonly ?TimeDto $time_end = null,

        public readonly int|string|null $group_id = null,
    ) {
    }

    /** Missing means regular, as the column default and the client form do. */
    public function isRegular(): bool
    {
        return null === $this->is_regular || '' === $this->is_regular
            || filter_var($this->is_regular, \FILTER_VALIDATE_BOOL);
    }

    /** @throws ApiException 400 when a regular lesson has no weekday 1-7 */
    public function dayWeek(): ?int
    {
        if (!$this->isRegular()) {
            return null;
        }
        $day = Input::count($this->day_week, 'День недели');
        if (null === $day || $day < 1 || $day > 7) {
            throw ApiException::badRequest('Выберите день недели');
        }

        return $day;
    }

    /** @throws ApiException 400 when a one-off lesson has no date */
    public function date(): ?\DateTimeImmutable
    {
        if ($this->isRegular()) {
            return null;
        }

        return $this->date?->toDate() ?? throw ApiException::badRequest('Укажите дату занятия');
    }

    public function groupId(): ?int
    {
        return Input::count($this->group_id, 'Группа');
    }

    #[Assert\IsTrue(message: 'Время окончания должно быть позже времени начала')]
    public function isTimeValid(): bool
    {
        return null === $this->time_start || null === $this->time_end
            || $this->time_end->minutes() > $this->time_start->minutes();
    }
}
