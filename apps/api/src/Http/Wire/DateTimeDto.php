<?php

namespace App\Http\Wire;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * A date with a time on the wire, always in UTC: "2026-12-04T18:30:00+00:00" (docs/api-spec.md §1.5).
 */
final class DateTimeDto implements \JsonSerializable
{
    public function __construct(
        #[Assert\Range(min: 1900, max: 2200)]
        public readonly int $year,
        #[Assert\Range(min: 1, max: 12)]
        public readonly int $month,
        #[Assert\Range(min: 1, max: 31)]
        public readonly int $day,
        #[Assert\Range(min: 0, max: 23)]
        public readonly int $hour = 0,
        #[Assert\Range(min: 0, max: 59)]
        public readonly int $minute = 0,
        #[Assert\Range(min: 0, max: 59)]
        public readonly int $second = 0,
    ) {
    }

    public static function from(\DateTimeInterface $dateTime): self
    {
        return new self(
            (int) $dateTime->format('Y'),
            (int) $dateTime->format('n'),
            (int) $dateTime->format('j'),
            (int) $dateTime->format('G'),
            (int) $dateTime->format('i'),
            (int) $dateTime->format('s'),
        );
    }

    /**
     * Reads "Y-m-dTH:i", optionally with seconds, followed by "Z" or "+00:00".
     * Other offsets are refused.
     *
     * @return self|null null for another format; the constraints report an impossible date
     */
    public static function parse(string $value): ?self
    {
        return preg_match('/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|\+00:00)\z/', $value, $m)
            ? new self((int) $m[1], (int) $m[2], (int) $m[3], (int) $m[4], (int) $m[5], (int) ($m[6] ?? 0))
            : null;
    }

    #[Assert\IsTrue(message: 'Некорректная дата')]
    public function isValid(): bool
    {
        return checkdate($this->month, $this->day, $this->year);
    }

    public function date(): DateDto
    {
        return new DateDto($this->year, $this->month, $this->day);
    }

    public function time(): TimeDto
    {
        return new TimeDto($this->hour, $this->minute);
    }

    public function toDateTime(): \DateTimeImmutable
    {
        return new \DateTimeImmutable($this->jsonSerialize());
    }

    public function jsonSerialize(): string
    {
        return sprintf('%04d-%02d-%02dT%02d:%02d:%02d+00:00', $this->year, $this->month, $this->day, $this->hour, $this->minute, $this->second);
    }
}
