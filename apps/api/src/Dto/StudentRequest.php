<?php

namespace App\Dto;

use App\Enum\Sex;
use App\Enum\StudentType;
use App\Http\ApiException;
use App\Http\Input;
use App\Http\Wire\DateDto;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/students and PATCH /api/students/{id} (docs/api-spec.md §5.2, §6.3).
 * Untouched selects arrive as "" (`sources` too). An empty `password` keeps the stored one.
 * `groups` is read on create only (a lead turned into a student, §7.1).
 */
final class StudentRequest
{
    /**
     * @param array<mixed>|string|null $sources
     * @param array<mixed>|string|null $groups
     */
    public function __construct(
        #[Assert\NotBlank(message: 'Введите имя', normalizer: 'trim')]
        #[Assert\Length(max: 255)]
        public readonly ?string $name = null,

        #[Assert\Email(message: 'Некорректный email', normalizer: 'trim')]
        #[Assert\Length(max: 180)]
        public readonly ?string $email = null,

        public readonly ?string $password = null,

        public readonly ?string $type = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $phone = null,

        public readonly ?string $sex = null,

        #[Assert\Valid]
        public readonly ?DateDto $birthday = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $address = null,

        public readonly array|string|null $sources = null,

        public readonly int|string|null $lang_id = null,

        public readonly int|string|null $level_id = null,

        public readonly int|string|null $category_id = null,

        public readonly int|float|string|null $loyalty = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $parent_name = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $parent_phone = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $school = null,

        #[Assert\Length(max: 20, maxMessage: 'Паспорт: не больше {{ limit }} символов')]
        public readonly ?string $passport = null,

        #[Assert\Length(max: 20, maxMessage: 'Номер договора: не больше {{ limit }} символов')]
        public readonly ?string $contract_number = null,

        public readonly int|string|null $corporate_manager = null,

        public readonly array|string|null $groups = null,
    ) {
    }

    /** Null when empty: students without an e-mail are allowed, they can't log in. */
    public function normalizedEmail(): ?string
    {
        $email = Input::text($this->email);

        return null === $email ? null : mb_strtolower($email);
    }

    /** @throws ApiException 400 for an unknown type; empty means "simple" (the column default) */
    public function typeOrDefault(): StudentType
    {
        return null === $this->type || '' === $this->type
            ? StudentType::Simple
            : (StudentType::tryFrom($this->type) ?? throw ApiException::badRequest('Неизвестный тип ученика'));
    }

    /** @throws ApiException 400 for a value other than male, female, null or "" */
    public function sexOrNull(): ?Sex
    {
        return null === $this->sex || '' === $this->sex
            ? null
            : (Sex::tryFrom($this->sex) ?? throw ApiException::badRequest('Неизвестный пол'));
    }

    public function langId(): ?int
    {
        return Input::count($this->lang_id, 'Язык');
    }

    public function levelId(): ?int
    {
        return Input::count($this->level_id, 'Уровень');
    }

    public function categoryId(): ?int
    {
        return Input::count($this->category_id, 'Категория');
    }

    public function corporateManagerId(): ?int
    {
        return Input::count($this->corporate_manager, 'Корпоративный менеджер');
    }

    public function loyalty(): ?int
    {
        return Input::loyalty($this->loyalty, 'Лояльность');
    }

    /** @return list<int> */
    public function sourceIds(): array
    {
        return Input::ids($this->sources, 'Откуда пришёл');
    }

    /** @return list<int> */
    public function groupIds(): array
    {
        return Input::ids($this->groups, 'Группы');
    }
}
