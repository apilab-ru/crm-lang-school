<?php

namespace App\Http;

/**
 * Normalizes form values from the client (docs/api-spec.md §1.3): `null` and "" mean empty,
 * and number inputs may arrive as numbers or as strings.
 */
final class Input
{
    public static function text(?string $value): ?string
    {
        $value = null === $value ? null : trim($value);

        return '' === $value ? null : $value;
    }

    /** @throws ApiException 400 when the value is not a whole number >= 0 */
    public static function count(int|float|string|null $value, string $label): ?int
    {
        $value = self::number($value, $label);
        if (null !== $value && (floor($value) !== $value || $value < 0 || $value > \PHP_INT_MAX)) {
            throw ApiException::badRequest(sprintf('Поле «%s» должно быть целым неотрицательным числом', $label));
        }

        return null === $value ? null : (int) $value;
    }

    /**
     * Money: a decimal string with two digits ("360.00"), as stored in NUMERIC(12, 2) columns.
     *
     * @throws ApiException 400 when the value is not an amount >= 0
     */
    public static function money(int|float|string|null $value, string $label): ?string
    {
        $value = self::number($value, $label);
        if (null !== $value && ($value < 0 || $value >= 1e10)) {
            throw ApiException::badRequest(sprintf('Поле «%s» должно быть суммой от 0 до 9 999 999 999', $label));
        }

        return null === $value ? null : number_format($value, 2, '.', '');
    }

    private static function number(int|float|string|null $value, string $label): ?float
    {
        if (\is_string($value)) {
            $value = str_replace(',', '.', trim($value));
            if ('' === $value) {
                return null;
            }
            if (!is_numeric($value)) {
                throw ApiException::badRequest(sprintf('Поле «%s» должно быть числом', $label));
            }
        }

        return null === $value ? null : (float) $value;
    }
}
