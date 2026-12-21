<?php

namespace App\Entity;

use App\Repository\LangRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: LangRepository::class)]
#[ORM\Table(name: 'langs')]
class Lang
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    private string $name = '';

    /** Name in the dative case ("английскому"), used in contract texts. */
    #[ORM\Column(length: 255, nullable: true)]
    private ?string $nameDative = null;

    /** Calendar color, "#rrggbb". */
    #[ORM\Column(length: 7, nullable: true)]
    private ?string $color = null;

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

    public function getNameDative(): ?string
    {
        return $this->nameDative;
    }

    public function setNameDative(?string $nameDative): static
    {
        $this->nameDative = $nameDative;

        return $this;
    }

    public function getColor(): ?string
    {
        return $this->color;
    }

    public function setColor(?string $color): static
    {
        $this->color = $color;

        return $this;
    }

    /** @return array{id: int|null, name: string, name_dative: string|null, color: string|null} */
    public function toClient(): array
    {
        return ['id' => $this->id, 'name' => $this->name, 'name_dative' => $this->nameDative, 'color' => $this->color];
    }
}
