<?php

namespace App\Http\Wire;

use Symfony\Component\Serializer\Exception\NotNormalizableValueException;
use Symfony\Component\Serializer\Normalizer\DenormalizerInterface;

/**
 * Reads the date and time strings of a request into the wire classes. "" means empty, like null
 * (docs/api-spec.md §1.3).
 */
final class WireDenormalizer implements DenormalizerInterface
{
    private const TYPES = [DateDto::class => true, TimeDto::class => true, DateTimeDto::class => true];

    public function denormalize(mixed $data, string $type, ?string $format = null, array $context = []): DateDto|TimeDto|DateTimeDto|null
    {
        if ('' === $data) {
            return null;
        }

        return (\is_string($data) ? $type::parse($data) : null)
            ?? throw NotNormalizableValueException::createForUnexpectedDataType(
                sprintf('Expected a string in the format of %s.', $type),
                $data,
                ['string'],
                $context['deserialization_path'] ?? null,
            );
    }

    public function supportsDenormalization(mixed $data, string $type, ?string $format = null, array $context = []): bool
    {
        return isset(self::TYPES[$type]);
    }

    public function getSupportedTypes(?string $format): array
    {
        return self::TYPES;
    }
}
