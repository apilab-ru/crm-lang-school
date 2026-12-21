<?php

namespace App\Entity;

use App\Enum\AuthType;
use App\Enum\Sex;
use App\Http\Wire\DateDto;
use App\Repository\TeacherRepository;
use App\Security\AuthAccount;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * Teacher account (docs/api-spec.md §5.3). Logs in with type "teacher".
 */
#[ORM\Entity(repositoryClass: TeacherRepository::class)]
#[ORM\Table(name: 'teachers')]
#[ORM\UniqueConstraint(name: 'uniq_teachers_email', columns: ['email'])]
class Teacher implements AuthAccount
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    private string $name = '';

    #[ORM\Column(length: 255)]
    private string $email = '';

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $password = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $photo = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $phone = null;

    /** Free text about the teacher. The client model calls it `info` (docs/api-spec.md §9 #1). */
    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $description = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $birthday = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $employmentDate = null;

    #[ORM\Column(length: 10, nullable: true, enumType: Sex::class)]
    private ?Sex $sex = null;

    /** Set when the record is hidden (soft delete). Hidden records keep their history. */
    #[ORM\Column(type: Types::DATETIME_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $deletedAt = null;

    public static function authType(): AuthType
    {
        return AuthType::Teacher;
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

    public function getEmail(): string
    {
        return $this->email;
    }

    public function setEmail(string $email): static
    {
        $this->email = mb_strtolower(trim($email));

        return $this;
    }

    public function getPassword(): ?string
    {
        return $this->password;
    }

    public function setPassword(?string $password): static
    {
        $this->password = $password;

        return $this;
    }

    public function getRoleName(): string
    {
        return 'teacher';
    }

    public function getPhoto(): ?string
    {
        return $this->photo;
    }

    public function setPhoto(?string $photo): static
    {
        $this->photo = $photo;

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

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function setDescription(?string $description): static
    {
        $this->description = $description;

        return $this;
    }

    public function getBirthday(): ?\DateTimeImmutable
    {
        return $this->birthday;
    }

    public function setBirthday(?\DateTimeImmutable $birthday): static
    {
        $this->birthday = $birthday;

        return $this;
    }

    public function getEmploymentDate(): ?\DateTimeImmutable
    {
        return $this->employmentDate;
    }

    public function setEmploymentDate(?\DateTimeImmutable $employmentDate): static
    {
        $this->employmentDate = $employmentDate;

        return $this;
    }

    public function getSex(): ?Sex
    {
        return $this->sex;
    }

    public function setSex(?Sex $sex): static
    {
        $this->sex = $sex;

        return $this;
    }

    public function getDeletedAt(): ?\DateTimeImmutable
    {
        return $this->deletedAt;
    }

    public function isDeleted(): bool
    {
        return null !== $this->deletedAt;
    }

    /** Hides the record. It disappears from lists and can no longer log in. */
    public function markDeleted(\DateTimeImmutable $at = new \DateTimeImmutable()): static
    {
        $this->deletedAt = $at;

        return $this;
    }

    public function toClient(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => 'teacher',
            'photo' => $this->photo,
            'company' => null,
        ];
    }

    /**
     * Fields every signed-in role may read in the list (docs/api-spec.md §6.8): the group views
     * show the teacher's name and contacts.
     *
     * @return array<string, mixed>
     */
    public function toPublic(float $rate): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'photo' => $this->photo,
            'rate' => $rate,
        ];
    }

    /**
     * The teacher card and the list for admins and managers (docs/api-spec.md §5.3).
     * The text is returned under both `info` and `description` (§9 #1).
     *
     * @return array<string, mixed>
     */
    public function toStaffList(float $rate): array
    {
        return $this->toPublic($rate) + [
            'role' => 'teacher',
            'sex' => $this->sex?->value,
            'birthday' => DateDto::fromNullable($this->birthday),
            'employment_date' => DateDto::fromNullable($this->employmentDate),
            'info' => $this->description,
            'description' => $this->description,
        ];
    }

    /**
     * @param array{courses: list<int>, langs: list<int>, categories: list<int>} $links
     *
     * @return array<string, mixed>
     */
    public function toDetail(float $rate, array $links): array
    {
        return $this->toStaffList($rate) + $links;
    }
}
