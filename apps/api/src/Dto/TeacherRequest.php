<?php

namespace App\Dto;

use App\Enum\Sex;
use App\Http\ApiException;
use App\Http\Wire\DateDto;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/teachers and PATCH /api/teachers/{id} (docs/api-spec.md §6.8).
 * The text arrives as `description` (the form) or `info` (the model): both are accepted (§9 #1).
 * `password` may be null on update: the stored one is kept.
 */
final class TeacherRequest
{
    /**
     * @param list<int|string> $courses
     * @param list<int|string> $langs
     * @param list<int|string> $categories
     */
    public function __construct(
        #[Assert\NotBlank(message: 'Введите имя', normalizer: 'trim')]
        #[Assert\Length(max: 255)]
        public readonly ?string $name = null,

        #[Assert\NotBlank(message: 'Введите email', normalizer: 'trim')]
        #[Assert\Email(message: 'Некорректный email', normalizer: 'trim')]
        #[Assert\Length(max: 180)]
        public readonly ?string $email = null,

        public readonly ?string $password = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $phone = null,

        public readonly ?string $description = null,

        public readonly ?string $info = null,

        #[Assert\Valid]
        public readonly ?DateDto $birthday = null,

        #[Assert\Valid]
        public readonly ?DateDto $employment_date = null,

        public readonly ?string $sex = null,

        #[Assert\All([new Assert\Type(type: ['int', 'numeric'], message: 'Некорректный список')])]
        public readonly array $courses = [],

        #[Assert\All([new Assert\Type(type: ['int', 'numeric'], message: 'Некорректный список')])]
        public readonly array $langs = [],

        #[Assert\All([new Assert\Type(type: ['int', 'numeric'], message: 'Некорректный список')])]
        public readonly array $categories = [],
    ) {
    }

    /** @throws ApiException 400 for a value other than male, female, null or "" */
    public function sexOrNull(): ?Sex
    {
        return null === $this->sex || '' === $this->sex
            ? null
            : (Sex::tryFrom($this->sex) ?? throw ApiException::badRequest('Неизвестный пол'));
    }

    public function normalizedEmail(): string
    {
        return mb_strtolower(trim((string) $this->email));
    }

    /** `description` wins when both keys arrive. */
    public function text(): ?string
    {
        return $this->description ?? $this->info;
    }

    /**
     * @return array{courses: list<int>, langs: list<int>, categories: list<int>}
     */
    public function linkIds(): array
    {
        $ints = static fn (array $ids): array => array_values(array_unique(array_map('intval', $ids)));

        return ['courses' => $ints($this->courses), 'langs' => $ints($this->langs), 'categories' => $ints($this->categories)];
    }
}
