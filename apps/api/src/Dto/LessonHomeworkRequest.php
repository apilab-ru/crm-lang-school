<?php

namespace App\Dto;

use App\Http\ApiException;
use App\Http\Input;
use App\Http\Wire\DateDto;
use App\Http\Wire\TimeDto;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/attendances: the homework of a held lesson (docs/api-spec.md §6.7).
 * The lesson is found by group, date and time; the `id` the client sends is ignored.
 */
final class LessonHomeworkRequest
{
    public function __construct(
        public readonly int|string|null $group_id = null,

        #[Assert\NotNull(message: 'Не указана дата занятия')]
        #[Assert\Valid]
        public readonly ?DateDto $date = null,

        #[Assert\NotNull(message: 'Не указано время занятия')]
        #[Assert\Valid]
        public readonly ?TimeDto $time = null,

        public readonly ?string $home_work = null,
    ) {
    }

    public function groupId(): int
    {
        return Input::count($this->group_id, 'Группа') ?? throw ApiException::badRequest('Выберите группу');
    }
}
