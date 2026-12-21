<?php

namespace App\Entity;

use App\Repository\CourseRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * A course program (docs/api-spec.md §5.8). Groups and students may be linked to it;
 * its manual links live in `links` with entity = 'course'.
 */
#[ORM\Entity(repositoryClass: CourseRepository::class)]
#[ORM\Table(name: 'courses')]
#[ORM\Index(name: 'idx_courses_lang_id', columns: ['lang_id'])]
class Course
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    private string $name = '';

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false, onDelete: 'RESTRICT')]
    private Lang $lang;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $description = null;

    /** Total number of lessons in the course. */
    #[ORM\Column(nullable: true)]
    private ?int $lessons = null;

    /** Price of the whole course, as a decimal string ("360.00"). */
    #[ORM\Column(type: Types::DECIMAL, precision: 12, scale: 2, nullable: true)]
    private ?string $totalPrice = null;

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

    public function getLang(): Lang
    {
        return $this->lang;
    }

    public function setLang(Lang $lang): static
    {
        $this->lang = $lang;

        return $this;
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

    public function getLessons(): ?int
    {
        return $this->lessons;
    }

    public function setLessons(?int $lessons): static
    {
        $this->lessons = $lessons;

        return $this;
    }

    public function getTotalPrice(): ?string
    {
        return $this->totalPrice;
    }

    public function setTotalPrice(?string $totalPrice): static
    {
        $this->totalPrice = $totalPrice;

        return $this;
    }

    /**
     * @return array{id: int|null, name: string, lang_id: int|null, lessons: int|null,
     *               description: string|null, total_price: float|null}
     */
    public function toClient(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'lang_id' => $this->lang->getId(),
            'lessons' => $this->lessons,
            'description' => $this->description,
            'total_price' => null === $this->totalPrice ? null : (float) $this->totalPrice,
        ];
    }
}
