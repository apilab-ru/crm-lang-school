<?php

namespace App\Entity;

use App\Http\Wire\DateDto;
use App\Http\Wire\TimeDto;
use App\Repository\LessonRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * A schedule slot of a group (docs/api-spec.md §5.5): a regular lesson repeats every week on
 * `day_week` (1 = Monday … 7 = Sunday), a one-off lesson happens on `date`. The client works
 * out the occurrences; the server only stores slots.
 */
#[ORM\Entity(repositoryClass: LessonRepository::class)]
#[ORM\Table(name: 'lessons')]
#[ORM\Index(name: 'idx_lessons_group', columns: ['group_id'])]
class Lesson
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private Group $group;

    #[ORM\Column(options: ['default' => true])]
    private bool $isRegular = true;

    #[ORM\Column(type: Types::SMALLINT, nullable: true)]
    private ?int $dayWeek = null;

    #[ORM\Column(type: Types::TIME_IMMUTABLE)]
    private \DateTimeImmutable $timeStart;

    #[ORM\Column(type: Types::TIME_IMMUTABLE)]
    private \DateTimeImmutable $timeEnd;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $date = null;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getGroup(): Group
    {
        return $this->group;
    }

    public function setGroup(Group $group): static
    {
        $this->group = $group;

        return $this;
    }

    public function isRegular(): bool
    {
        return $this->isRegular;
    }

    /**
     * Sets the slot kind with its day: a regular lesson keeps only the weekday, a one-off lesson
     * only the date.
     */
    public function setWhen(bool $isRegular, ?int $dayWeek, ?\DateTimeImmutable $date): static
    {
        $this->isRegular = $isRegular;
        $this->dayWeek = $isRegular ? $dayWeek : null;
        $this->date = $isRegular ? null : $date;

        return $this;
    }

    public function getDayWeek(): ?int
    {
        return $this->dayWeek;
    }

    public function getDate(): ?\DateTimeImmutable
    {
        return $this->date;
    }

    public function getTimeStart(): \DateTimeImmutable
    {
        return $this->timeStart;
    }

    public function getTimeEnd(): \DateTimeImmutable
    {
        return $this->timeEnd;
    }

    public function setTimes(\DateTimeImmutable $start, \DateTimeImmutable $end): static
    {
        $this->timeStart = $start;
        $this->timeEnd = $end;

        return $this;
    }

    /** @return array<string, mixed> */
    public function toClient(): array
    {
        return [
            'id' => $this->id,
            'group_id' => $this->group->getId(),
            'is_regular' => $this->isRegular,
            'day_week' => $this->dayWeek,
            'date' => DateDto::fromNullable($this->date),
            'time_start' => TimeDto::from($this->timeStart),
            'time_end' => TimeDto::from($this->timeEnd),
        ];
    }
}
