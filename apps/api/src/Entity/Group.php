<?php

namespace App\Entity;

use App\Enum\GroupStatus;
use App\Enum\GroupVisitType;
use App\Http\Wire\DateDto;
use App\Repository\GroupRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * A study group (docs/api-spec.md §5.4). Members live in the `members` link table
 * (GroupRepository), the schedule in Lesson. Archived, not deleted, in normal use.
 */
#[ORM\Entity(repositoryClass: GroupRepository::class)]
#[ORM\Table(name: 'groups')]
#[ORM\Index(name: 'idx_groups_teacher', columns: ['teacher_id'])]
#[ORM\Index(name: 'idx_groups_course_id', columns: ['course_id'])]
#[ORM\Index(name: 'idx_groups_level_id', columns: ['level_id'])]
#[ORM\Index(name: 'idx_groups_lang_id', columns: ['lang_id'])]
class Group
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    private string $name = '';

    #[ORM\Column(length: 20, enumType: GroupStatus::class, options: ['default' => 'other'])]
    private GroupStatus $status = GroupStatus::Other;

    /** Price of one lesson (docs/api-spec.md §7.3), as a decimal string ("15.00"). */
    #[ORM\Column(type: Types::DECIMAL, precision: 12, scale: 2, nullable: true)]
    private ?string $cost = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    private ?Level $level = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false, onDelete: 'RESTRICT')]
    private Lang $lang;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $dateStart = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $dateEnd = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false, onDelete: 'RESTRICT')]
    private Teacher $teacher;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    private ?Course $course = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $note = null;

    #[ORM\Column(length: 20, nullable: true, enumType: GroupVisitType::class)]
    private ?GroupVisitType $typeVisit = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $address = null;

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

    public function getStatus(): GroupStatus
    {
        return $this->status;
    }

    public function setStatus(GroupStatus $status): static
    {
        $this->status = $status;

        return $this;
    }

    public function getCost(): ?string
    {
        return $this->cost;
    }

    public function setCost(?string $cost): static
    {
        $this->cost = $cost;

        return $this;
    }

    public function getLevel(): ?Level
    {
        return $this->level;
    }

    public function setLevel(?Level $level): static
    {
        $this->level = $level;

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

    public function getDateStart(): ?\DateTimeImmutable
    {
        return $this->dateStart;
    }

    public function setDateStart(?\DateTimeImmutable $dateStart): static
    {
        $this->dateStart = $dateStart;

        return $this;
    }

    public function getDateEnd(): ?\DateTimeImmutable
    {
        return $this->dateEnd;
    }

    public function setDateEnd(?\DateTimeImmutable $dateEnd): static
    {
        $this->dateEnd = $dateEnd;

        return $this;
    }

    public function getTeacher(): Teacher
    {
        return $this->teacher;
    }

    public function setTeacher(Teacher $teacher): static
    {
        $this->teacher = $teacher;

        return $this;
    }

    public function getCourse(): ?Course
    {
        return $this->course;
    }

    public function setCourse(?Course $course): static
    {
        $this->course = $course;

        return $this;
    }

    public function getNote(): ?string
    {
        return $this->note;
    }

    public function setNote(?string $note): static
    {
        $this->note = $note;

        return $this;
    }

    public function getTypeVisit(): ?GroupVisitType
    {
        return $this->typeVisit;
    }

    public function setTypeVisit(?GroupVisitType $typeVisit): static
    {
        $this->typeVisit = $typeVisit;

        return $this;
    }

    public function getAddress(): ?string
    {
        return $this->address;
    }

    public function setAddress(?string $address): static
    {
        $this->address = $address;

        return $this;
    }

    /**
     * The client fills in lang, level, teacher and course from its lookup lists, so only the ids
     * travel (docs/api-spec.md §5.4).
     *
     * @return array<string, mixed>
     */
    public function toClient(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'status' => $this->status->value,
            'level_id' => $this->level?->getId(),
            'lang_id' => $this->lang->getId(),
            'teacher_id' => $this->teacher->getId(),
            'course_id' => $this->course?->getId(),
            'date_start' => DateDto::fromNullable($this->dateStart),
            'date_end' => DateDto::fromNullable($this->dateEnd),
            'cost' => null === $this->cost ? null : (float) $this->cost,
            'note' => $this->note,
            'address' => $this->address,
            'type_visit' => $this->typeVisit?->value,
        ];
    }
}
