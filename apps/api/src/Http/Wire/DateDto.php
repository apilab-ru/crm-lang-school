<?php

namespace App\Http\Wire;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * A calendar date on the wire: "2026-12-04" (docs/api-spec.md §1.5).
 * Dates are school-local, without a time zone.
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
     * Reads "Y-m-d". Only the format is checked: the constraints report an impossible date.
     *
     * @return self|null null for another format
     */
    public static function parse(string $value): ?self
    {
        return preg_match('/^(\d{4})-(\d{2})-(\d{2})\z/', $value, $m)
            ? new self((int) $m[1], (int) $m[2], (int) $m[3])
            : null;
    }

    /**
     * Parses a date from a URL path.
     *
     * @throws \InvalidArgumentException
     */
    public static function fromPath(string $value): self
    {
        $date = self::parse($value);
        if (null === $date || !$date->isValid()) {
            throw new \InvalidArgumentException(sprintf('Invalid date "%s", expected Y-m-d.', $value));
        }

        return $date;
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

    public function jsonSerialize(): string
    {
        return sprintf('%04d-%02d-%02d', $this->year, $this->month, $this->day);
    }
}
