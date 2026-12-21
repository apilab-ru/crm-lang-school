<?php

namespace App\Dto;

use App\Enum\TransactionType;
use App\Http\ApiException;
use App\Http\Input;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/transactions/student/{id} and /api/transactions/user/{id} (docs/api-spec.md §6.11).
 * The amount is positive, its sign comes from `type`. The client's input sends it as a string.
 */
final class TransactionRequest
{
    public function __construct(
        #[Assert\NotBlank(message: 'Выберите тип операции')]
        public readonly ?string $type = null,

        public readonly int|float|string|null $value = null,

        #[Assert\Length(max: 255)]
        public readonly ?string $description = null,
    ) {
    }

    public function transactionType(): TransactionType
    {
        return TransactionType::tryFrom((string) $this->type) ?? throw ApiException::badRequest('Неизвестный тип операции');
    }

    /** @throws ApiException 400 when the amount is empty, not positive or doesn't fit NUMERIC(10, 2) */
    public function amount(): string
    {
        $value = Input::money($this->value, 'Сумма') ?? throw ApiException::badRequest('Введите сумму');
        if ((float) $value <= 0 || (float) $value >= 1e8) {
            throw ApiException::badRequest('Сумма должна быть больше 0 и меньше 100 000 000');
        }

        return $value;
    }
}
