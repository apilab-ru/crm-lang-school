<?php

namespace App\Entity;

use App\Enum\TransactionEntity;
use App\Enum\TransactionType;
use App\Http\Wire\DateTimeDto;
use App\Repository\TransactionRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * A deposit, payment or withdrawal of a student or a corporate user (docs/api-spec.md §7.3).
 * `entity_id` points to students or users depending on `entity_type`, so there is no foreign key:
 * the API checks the record before it writes the row.
 */
#[ORM\Entity(repositoryClass: TransactionRepository::class)]
#[ORM\Table(name: 'transactions')]
#[ORM\Index(name: 'idx_transactions_entity', columns: ['entity_type', 'entity_id'])]
#[ORM\UniqueConstraint(name: 'uniq_transactions_attendee', columns: ['attendee_id'])]
class Transaction
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 20, enumType: TransactionType::class)]
    private TransactionType $type;

    #[ORM\Column(length: 20, enumType: TransactionEntity::class, options: ['default' => 'student'])]
    private TransactionEntity $entityType;

    #[ORM\Column]
    private int $entityId;

    /** The lesson mark this row pays for. The link is cleared when that mark is deleted. */
    #[ORM\ManyToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    private ?AttendanceStudent $attendee = null;

    /** Positive amount, its sign comes from `type` (docs/api-spec.md §7.3). */
    #[ORM\Column(type: Types::DECIMAL, precision: 10, scale: 2)]
    private string $value;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $dateCreate;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $description = null;

    public function __construct(TransactionEntity $entityType, int $entityId, \DateTimeImmutable $dateCreate)
    {
        $this->entityType = $entityType;
        $this->entityId = $entityId;
        $this->dateCreate = $dateCreate;
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getType(): TransactionType
    {
        return $this->type;
    }

    public function setType(TransactionType $type): static
    {
        $this->type = $type;

        return $this;
    }

    public function getEntityType(): TransactionEntity
    {
        return $this->entityType;
    }

    public function getEntityId(): int
    {
        return $this->entityId;
    }

    public function getAttendee(): ?AttendanceStudent
    {
        return $this->attendee;
    }

    public function setAttendee(?AttendanceStudent $attendee): static
    {
        $this->attendee = $attendee;

        return $this;
    }

    public function getValue(): string
    {
        return $this->value;
    }

    public function setValue(string $value): static
    {
        $this->value = $value;

        return $this;
    }

    public function getDateCreate(): \DateTimeImmutable
    {
        return $this->dateCreate;
    }

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function setDescription(?string $description): static
    {
        $this->description = $description;

        return $this;
    }

    /** @return array<string, mixed> */
    public function toClient(): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type->value,
            'entity_type' => $this->entityType->value,
            'entity_id' => $this->entityId,
            'value' => (float) $this->value,
            'date_create' => DateTimeDto::from($this->dateCreate),
            'description' => $this->description,
        ];
    }
}
