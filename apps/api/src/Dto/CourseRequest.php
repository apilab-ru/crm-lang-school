<?php

namespace App\Dto;

use App\Http\ApiException;
use App\Http\Input;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/courses and PATCH /api/courses/{id} (docs/api-spec.md §6.10).
 * Number inputs may arrive as strings; the accessors convert them.
 */
final class CourseRequest
{
    public function __construct(
        #[Assert\NotBlank(message: 'Введите название курса', normalizer: 'trim')]
        #[Assert\Length(max: 255)]
        public readonly ?string $name = null,

        public readonly int|string|null $lang_id = null,

        public readonly int|float|string|null $lessons = null,

        public readonly int|float|string|null $total_price = null,

        public readonly ?string $description = null,
    ) {
    }

    /** @throws ApiException 400 when no language is chosen */
    public function langId(): int
    {
        return Input::count($this->lang_id, 'Язык') ?? throw ApiException::badRequest('Выберите язык');
    }

    public function lessons(): ?int
    {
        return Input::count($this->lessons, 'Занятий');
    }

    public function totalPrice(): ?string
    {
        return Input::money($this->total_price, 'Цена');
    }
}
