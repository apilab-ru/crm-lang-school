<?php

namespace App\Entity;

use App\Repository\AttendanceStatusRepository;
use Doctrine\ORM\Mapping as ORM;

/**
 * Attendance status of a student at a lesson (docs/api-spec.md §4).
 * The list is ordered by id: the client uses the first status as the default ("present").
 */
#[ORM\Entity(repositoryClass: AttendanceStatusRepository::class)]
#[ORM\Table(name: 'attendance_status')]
class AttendanceStatus
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    private string $name = '';

    /** The lesson is billed (docs/api-spec.md §7.3). */
    #[ORM\Column(options: ['default' => true])]
    private bool $charge = true;

    /** The student was at the lesson (statistics, docs/api-spec.md §6.5). */
    #[ORM\Column(options: ['default' => false])]
    private bool $visited = false;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function setName(string $name): static
    {
        $this->name = $name;

        return $this;
    }

    public function isCharge(): bool
    {
        return $this->charge;
    }

    public function setCharge(bool $charge): static
    {
        $this->charge = $charge;

        return $this;
    }

    public function isVisited(): bool
    {
        return $this->visited;
    }

    public function setVisited(bool $visited): static
    {
        $this->visited = $visited;

        return $this;
    }

    /** @return array{id: int|null, name: string, charge: bool} */
    public function toClient(): array
    {
        return ['id' => $this->id, 'name' => $this->name, 'charge' => $this->charge];
    }
}
