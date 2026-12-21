<?php

namespace App\Dto;

use App\Enum\GroupStatus;
use App\Enum\GroupVisitType;
use App\Http\ApiException;
use App\Http\Input;
use App\Http\Wire\DateDto;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/groups and PATCH /api/groups/{id} (docs/api-spec.md §6.5).
 * Ids and the cost may arrive as numbers or strings (the client's select and number inputs).
 */
final class GroupRequest
{
    public function __construct(
        #[Assert\NotBlank(message: 'Введите название группы', normalizer: 'trim')]
        #[Assert\Length(max: 255)]
        public readonly ?string $name = null,

        public readonly ?string $status = null,

        public readonly int|string|null $level_id = null,

        public readonly int|string|null $lang_id = null,

        public readonly int|string|null $teacher_id = null,

        public readonly int|string|null $course_id = null,

        #[Assert\Valid]
        public readonly ?DateDto $date_start = null,

        #[Assert\Valid]
        public readonly ?DateDto $date_end = null,

        public readonly int|float|string|null $cost = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $note = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $address = null,

        public readonly ?string $type_visit = null,
    ) {
    }

    /** @throws ApiException 400 for an unknown status; empty means "other" (the column default) */
    public function statusOrDefault(): GroupStatus
    {
        return null === $this->status || '' === $this->status
            ? GroupStatus::Other
            : (GroupStatus::tryFrom($this->status) ?? throw ApiException::badRequest('Неизвестный статус группы'));
    }

    /** @throws ApiException 400 for a value other than daytime, evening, null or "" */
    public function typeVisitOrNull(): ?GroupVisitType
    {
        return null === $this->type_visit || '' === $this->type_visit
            ? null
            : (GroupVisitType::tryFrom($this->type_visit) ?? throw ApiException::badRequest('Неизвестный тип посещения'));
    }

    public function langId(): int
    {
        return Input::count($this->lang_id, 'Язык') ?? throw ApiException::badRequest('Выберите язык');
    }

    public function teacherId(): int
    {
        return Input::count($this->teacher_id, 'Педагог') ?? throw ApiException::badRequest('Выберите педагога');
    }

    public function levelId(): ?int
    {
        return Input::count($this->level_id, 'Уровень');
    }

    public function courseId(): ?int
    {
        return Input::count($this->course_id, 'Курс');
    }

    /** @throws ApiException 400 for a price that doesn't fit transactions.value, NUMERIC(10, 2) */
    public function cost(): ?string
    {
        $cost = Input::money($this->cost, 'Стоимость');
        if (null !== $cost && (float) $cost >= 1e8) {
            throw ApiException::badRequest('Стоимость должна быть меньше 100 000 000');
        }

        return $cost;
    }

    #[Assert\IsTrue(message: 'Дата окончания раньше даты начала')]
    public function isPeriodValid(): bool
    {
        return null === $this->date_start || null === $this->date_end
            || !$this->date_start->isValid() || !$this->date_end->isValid()
            || $this->date_end->toDate() >= $this->date_start->toDate();
    }
}
