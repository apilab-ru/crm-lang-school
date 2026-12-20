<?php

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/langs and PATCH /api/langs/{id} (docs/api-spec.md §6.10).
 */
final class LangRequest
{
    public function __construct(
        #[Assert\NotBlank(message: 'Введите название языка', normalizer: 'trim')]
        #[Assert\Length(max: 255)]
        public readonly ?string $name = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $name_dative = null,

        #[Assert\Regex('/^#[0-9a-fA-F]{6}$/', message: 'Цвет должен быть в формате #rrggbb')]
        public readonly ?string $color = null,
    ) {
    }
}
