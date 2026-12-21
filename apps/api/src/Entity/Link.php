<?php

namespace App\Entity;

use App\Enum\LinkEntity;
use App\Repository\LinkRepository;
use Doctrine\ORM\Mapping as ORM;

/**
 * A manual link of a course or a student (docs/api-spec.md §6.4).
 * `entity_id` points to courses or students depending on `entity`, so there is no foreign key:
 * the API deletes a course's links together with the course.
 */
#[ORM\Entity(repositoryClass: LinkRepository::class)]
#[ORM\Table(name: 'links')]
#[ORM\Index(name: 'idx_links_entity', columns: ['entity', 'entity_id'])]
class Link
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    private string $name = '';

    #[ORM\Column(length: 255)]
    private string $link = '';

    #[ORM\Column(length: 20, enumType: LinkEntity::class, options: ['default' => 'course'])]
    private LinkEntity $entity;

    #[ORM\Column]
    private int $entityId;

    public function __construct(LinkEntity $entity, int $entityId)
    {
        $this->entity = $entity;
        $this->entityId = $entityId;
    }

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

    public function getLink(): string
    {
        return $this->link;
    }

    public function setLink(string $link): static
    {
        $this->link = $link;

        return $this;
    }

    public function getEntity(): LinkEntity
    {
        return $this->entity;
    }

    public function getEntityId(): int
    {
        return $this->entityId;
    }

    /** @return array{id: int|null, name: string, link: string} */
    public function toClient(): array
    {
        return ['id' => $this->id, 'name' => $this->name, 'link' => $this->link];
    }
}
