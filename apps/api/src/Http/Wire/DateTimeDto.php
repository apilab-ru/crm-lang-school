<?php

namespace App\Http\Wire;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * Date and time on the wire, as one flat object:
 * {"year": 2026, "month": 12, "day": 4, "hour": 18, "minute": 30} (docs/api-spec.md §1.5).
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
        );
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
        return new \DateTimeImmutable(sprintf('%04d-%02d-%02d %02d:%02d:00', $this->year, $this->month, $this->day, $this->hour, $this->minute));
    }

    /** @return array{year: int, month: int, day: int, hour: int, minute: int} */
    public function jsonSerialize(): array
    {
        return ['year' => $this->year, 'month' => $this->month, 'day' => $this->day, 'hour' => $this->hour, 'minute' => $this->minute];
    }
}
