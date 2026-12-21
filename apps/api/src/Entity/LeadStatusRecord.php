<?php

namespace App\Entity;

use App\Enum\LeadStatus;
use App\Repository\LeadStatusRecordRepository;
use Doctrine\ORM\Mapping as ORM;

/**
 * A lead status (docs/api-spec.md §4). `key` is the value the client sends and receives;
 * `parent` groups statuses into a tree.
 */
#[ORM\Entity(repositoryClass: LeadStatusRecordRepository::class)]
#[ORM\Table(name: 'lead_statuses')]
#[ORM\UniqueConstraint(name: 'uniq_lead_statuses_key', columns: ['key'])]
#[ORM\Index(name: 'idx_lead_statuses_parent', columns: ['parent'])]
class LeadStatusRecord
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    private string $name = '';

    #[ORM\Column(name: 'key', length: 20, nullable: true, enumType: LeadStatus::class)]
    private ?LeadStatus $key = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(name: 'parent', onDelete: 'SET NULL')]
    private ?LeadStatusRecord $parent = null;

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

    public function getKey(): ?LeadStatus
    {
        return $this->key;
    }

    public function setKey(?LeadStatus $key): static
    {
        $this->key = $key;

        return $this;
    }

    public function getParent(): ?LeadStatusRecord
    {
        return $this->parent;
    }

    public function setParent(?LeadStatusRecord $parent): static
    {
        $this->parent = $parent;

        return $this;
    }
}
