<?php

namespace App\Dto;

use App\Enum\LeadStatus;
use App\Http\ApiException;
use App\Http\Input;
use App\Http\Wire\DateDto;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/leads and PATCH /api/leads/{id} (docs/api-spec.md §5.7, §6.9).
 * `date_change` is kept by the server, so a value from the client is ignored.
 */
final class LeadRequest
{
    /** @param array<mixed>|string|null $sources */
    public function __construct(
        #[Assert\NotBlank(message: 'Введите имя', normalizer: 'trim')]
        #[Assert\Length(max: 255)]
        public readonly ?string $name = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $phone = null,

        public readonly ?string $comment = null,

        public readonly array|string|null $sources = null,

        public readonly ?string $status = null,

        #[Assert\Valid]
        public readonly ?DateDto $date_create = null,

        public readonly int|string|null $student_id = null,
    ) {
    }

    /** @throws ApiException 400 for an unknown status; null when empty */
    public function statusOrNull(): ?LeadStatus
    {
        return null === $this->status || '' === $this->status
            ? null
            : (LeadStatus::tryFrom($this->status) ?? throw ApiException::badRequest('Неизвестный статус'));
    }

    public function studentId(): ?int
    {
        return Input::count($this->student_id, 'Ученик');
    }

    /** @return list<int> */
    public function sourceIds(): array
    {
        return Input::ids($this->sources, 'Откуда пришёл');
    }
}
