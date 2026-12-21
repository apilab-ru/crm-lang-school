<?php

namespace App\Entity;

use App\Enum\AuthType;
use App\Enum\Sex;
use App\Enum\StudentType;
use App\Http\Wire\DateDto;
use App\Repository\StudentRepository;
use App\Security\AuthAccount;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * Student (docs/api-spec.md §5.2). Logs in with type "student" when an e-mail and a password are set.
 */
#[ORM\Entity(repositoryClass: StudentRepository::class)]
#[ORM\Table(name: 'students')]
#[ORM\UniqueConstraint(name: 'uniq_students_email', columns: ['email'])]
#[ORM\Index(name: 'idx_students_corporate_manager', columns: ['corporate_manager'])]
#[ORM\Index(name: 'idx_students_lang_id', columns: ['lang_id'])]
#[ORM\Index(name: 'idx_students_level_id', columns: ['level_id'])]
#[ORM\Index(name: 'idx_students_category_id', columns: ['category_id'])]
class Student implements AuthAccount
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    private string $name = '';

    #[ORM\Column(length: 20, enumType: StudentType::class, options: ['default' => 'simple'])]
    private StudentType $type = StudentType::Simple;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $email = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $password = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $photo = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $phone = null;

    #[ORM\Column(length: 10, nullable: true, enumType: Sex::class)]
    private ?Sex $sex = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $birthday = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $address = null;

    /** Legacy: source id(s) as text. The API exposes it as `sources: number[]`. */
    #[ORM\Column(length: 255, nullable: true)]
    private ?string $sources = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    private ?Lang $lang = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    private ?Level $level = null;

    /** 0-10, see docs/api-spec.md §4. */
    #[ORM\Column(type: Types::SMALLINT, nullable: true)]
    private ?int $loyalty = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    private ?Category $category = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $parentName = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $parentPhone = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $school = null;

    #[ORM\Column(length: 20, nullable: true)]
    private ?string $passport = null;

    #[ORM\Column(length: 20, nullable: true)]
    private ?string $contractNumber = null;

    /** Corporate user who pays for this student (type "corporate"). */
    #[ORM\ManyToOne]
    #[ORM\JoinColumn(name: 'corporate_manager', onDelete: 'SET NULL')]
    private ?User $corporateManager = null;

    /** Set when the record is hidden (soft delete). Hidden records keep their history. */
    #[ORM\Column(type: Types::DATETIME_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $deletedAt = null;

    public static function authType(): AuthType
    {
        return AuthType::Student;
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

    public function getType(): StudentType
    {
        return $this->type;
    }

    public function setType(StudentType $type): static
    {
        $this->type = $type;

        return $this;
    }

    public function getEmail(): ?string
    {
        return $this->email;
    }

    public function setEmail(?string $email): static
    {
        $email = null === $email ? null : mb_strtolower(trim($email));
        $this->email = '' === $email ? null : $email;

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
        return 'student';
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

    public function getSex(): ?Sex
    {
        return $this->sex;
    }

    public function setSex(?Sex $sex): static
    {
        $this->sex = $sex;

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

    public function getAddress(): ?string
    {
        return $this->address;
    }

    public function setAddress(?string $address): static
    {
        $this->address = $address;

        return $this;
    }

    public function getSources(): ?string
    {
        return $this->sources;
    }

    public function setSources(?string $sources): static
    {
        $this->sources = $sources;

        return $this;
    }

    public function getLang(): ?Lang
    {
        return $this->lang;
    }

    public function setLang(?Lang $lang): static
    {
        $this->lang = $lang;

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

    public function getLoyalty(): ?int
    {
        return $this->loyalty;
    }

    public function setLoyalty(?int $loyalty): static
    {
        $this->loyalty = $loyalty;

        return $this;
    }

    public function getCategory(): ?Category
    {
        return $this->category;
    }

    public function setCategory(?Category $category): static
    {
        $this->category = $category;

        return $this;
    }

    public function getParentName(): ?string
    {
        return $this->parentName;
    }

    public function setParentName(?string $parentName): static
    {
        $this->parentName = $parentName;

        return $this;
    }

    public function getParentPhone(): ?string
    {
        return $this->parentPhone;
    }

    public function setParentPhone(?string $parentPhone): static
    {
        $this->parentPhone = $parentPhone;

        return $this;
    }

    public function getSchool(): ?string
    {
        return $this->school;
    }

    public function setSchool(?string $school): static
    {
        $this->school = $school;

        return $this;
    }

    public function getPassport(): ?string
    {
        return $this->passport;
    }

    public function setPassport(?string $passport): static
    {
        $this->passport = $passport;

        return $this;
    }

    public function getContractNumber(): ?string
    {
        return $this->contractNumber;
    }

    public function setContractNumber(?string $contractNumber): static
    {
        $this->contractNumber = $contractNumber;

        return $this;
    }

    public function getCorporateManager(): ?User
    {
        return $this->corporateManager;
    }

    public function setCorporateManager(?User $corporateManager): static
    {
        $this->corporateManager = $corporateManager;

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
            'role' => 'student',
            'photo' => $this->photo,
            'company' => null,
        ];
    }

    /** @return list<int> source ids; the legacy column holds them as text ("3" or "1,4") */
    public function getSourceIds(): array
    {
        preg_match_all('/\d+/', (string) $this->sources, $m);

        return array_values(array_unique(array_map('intval', $m[0])));
    }

    /**
     * The student card (docs/api-spec.md §5.2), also used by the lists. The password is never returned.
     *
     * @return array<string, mixed>
     */
    public function toCard(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'photo' => $this->photo,
            'role' => 'student',
            'type' => $this->type->value,
            'phone' => $this->phone,
            'sex' => $this->sex?->value,
            'birthday' => DateDto::fromNullable($this->birthday),
            'address' => $this->address,
            'sources' => $this->getSourceIds(),
            'lang_id' => $this->lang?->getId(),
            'level_id' => $this->level?->getId(),
            'category_id' => $this->category?->getId(),
            'loyalty' => $this->loyalty,
            'parent_name' => $this->parentName,
            'parent_phone' => $this->parentPhone,
            'school' => $this->school,
            'passport' => $this->passport,
            'contract_number' => $this->contractNumber,
            'corporate_manager' => $this->corporateManager?->getId(),
        ];
    }
}
