<?php

namespace App\Http\Wire;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * A calendar date on the wire: {"year": 2026, "month": 12, "day": 4} (docs/api-spec.md §1.5).
 * Month is 1-12. Dates are school-local, without a time zone.
 */
final class DateDto implements \JsonSerializable
{
    public function __construct(
        #[Assert\Range(min: 1900, max: 2200)]
        public readonly int $year,
        #[Assert\Range(min: 1, max: 12)]
        public readonly int $month,
        #[Assert\Range(min: 1, max: 31)]
        public readonly int $day,
    ) {
    }

    public static function from(\DateTimeInterface $date): self
    {
        return new self((int) $date->format('Y'), (int) $date->format('n'), (int) $date->format('j'));
    }

    public static function fromNullable(?\DateTimeInterface $date): ?self
    {
        return null === $date ? null : self::from($date);
    }

    /**
     * Parses a date from a URL path, which the client doesn't zero-pad: "2026-1-5".
     *
     * @throws \InvalidArgumentException
     */
    public static function fromPath(string $value): self
    {
        if (!preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/', $value, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
            throw new \InvalidArgumentException(sprintf('Invalid date "%s", expected Y-M-D.', $value));
        }

        return new self((int) $m[1], (int) $m[2], (int) $m[3]);
    }

    #[Assert\IsTrue(message: 'Некорректная дата')]
    public function isValid(): bool
    {
        return checkdate($this->month, $this->day, $this->year);
    }

    public function toDate(): \DateTimeImmutable
    {
        return new \DateTimeImmutable(sprintf('%04d-%02d-%02d', $this->year, $this->month, $this->day));
    }

    /** @return array{year: int, month: int, day: int} */
    public function jsonSerialize(): array
    {
        return ['year' => $this->year, 'month' => $this->month, 'day' => $this->day];
    }
}
