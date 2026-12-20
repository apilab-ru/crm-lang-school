<?php

namespace App\Http\Wire;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * A wall-clock time on the wire: {"hour": 18, "minute": 30}, 24-hour (docs/api-spec.md §1.5).
 */
final class TimeDto implements \JsonSerializable
{
    public function __construct(
        #[Assert\Range(min: 0, max: 23)]
        public readonly int $hour,
        #[Assert\Range(min: 0, max: 59)]
        public readonly int $minute,
    ) {
    }

    public static function from(\DateTimeInterface $time): self
    {
        return new self((int) $time->format('G'), (int) $time->format('i'));
    }

    public static function fromNullable(?\DateTimeInterface $time): ?self
    {
        return null === $time ? null : self::from($time);
    }

    /** For Doctrine `time_immutable` columns, which only use the time part. */
    public function toTime(): \DateTimeImmutable
    {
        return new \DateTimeImmutable(sprintf('1970-01-01 %02d:%02d:00', $this->hour, $this->minute));
    }

    /** @return int minutes since midnight, for comparisons such as "end after start" */
    public function minutes(): int
    {
        return $this->hour * 60 + $this->minute;
    }

    /** @return array{hour: int, minute: int} */
    public function jsonSerialize(): array
    {
        return ['hour' => $this->hour, 'minute' => $this->minute];
    }
}
