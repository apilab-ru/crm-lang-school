<?php

namespace App\Entity;

use App\Repository\LeadRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * A lead, a prospect who has not joined yet (docs/api-spec.md §5.7). `status` points to a
 * LeadStatusRecord, `student` is set when the lead becomes a student.
 */
#[ORM\Entity(repositoryClass: LeadRepository::class)]
#[ORM\Table(name: 'leads')]
#[ORM\Index(name: 'idx_leads_status', columns: ['status'])]
#[ORM\Index(name: 'idx_leads_student_id', columns: ['student_id'])]
class Lead
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE)]
    private \DateTimeImmutable $dateCreate;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $dateChange = null;

    #[ORM\Column(length: 255)]
    private string $name = '';

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $phone = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $comment = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(name: 'status', nullable: false, onDelete: 'RESTRICT', options: ['default' => 1])]
    private LeadStatusRecord $status;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(name: 'student_id', onDelete: 'SET NULL')]
    private ?Student $student = null;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getDateCreate(): \DateTimeImmutable
    {
        return $this->dateCreate;
    }

    public function setDateCreate(\DateTimeImmutable $dateCreate): static
    {
        $this->dateCreate = $dateCreate;

        return $this;
    }

    public function getDateChange(): ?\DateTimeImmutable
    {
        return $this->dateChange;
    }

    public function setDateChange(?\DateTimeImmutable $dateChange): static
    {
        $this->dateChange = $dateChange;

        return $this;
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

    public function getPhone(): ?string
    {
        return $this->phone;
    }

    public function setPhone(?string $phone): static
    {
        $this->phone = $phone;

        return $this;
    }

    public function getComment(): ?string
    {
        return $this->comment;
    }

    public function setComment(?string $comment): static
    {
        $this->comment = $comment;

        return $this;
    }

    public function getStatus(): LeadStatusRecord
    {
        return $this->status;
    }

    public function setStatus(LeadStatusRecord $status): static
    {
        $this->status = $status;

        return $this;
    }

    public function getStudent(): ?Student
    {
        return $this->student;
    }

    public function setStudent(?Student $student): static
    {
        $this->student = $student;

        return $this;
    }
}
