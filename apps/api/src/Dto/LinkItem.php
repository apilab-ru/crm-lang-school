<?php

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * One link in POST /api/links/{entity}/{id}. New links come with `id: null`.
 */
final class LinkItem
{
    public function __construct(
        public readonly ?int $id = null,

        #[Assert\NotBlank(message: 'Введите название ссылки', normalizer: 'trim')]
        #[Assert\Length(max: 255)]
        public readonly ?string $name = null,

        #[Assert\NotBlank(message: 'Введите адрес ссылки', normalizer: 'trim')]
        #[Assert\Length(max: 255)]
        public readonly ?string $link = null,
    ) {
    }
}
