<?php

namespace App\Entity;

use App\Enum\HomeworkStatus;
use App\Repository\AttendanceStudentRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * The mark of one student at one lesson (docs/api-spec.md §5.6): attendance status, rating,
 * comment and homework status.
 */
#[ORM\Entity(repositoryClass: AttendanceStudentRepository::class)]
#[ORM\Table(name: 'attendance_students')]
#[ORM\UniqueConstraint(name: 'uniq_attendance_students', columns: ['attendance_id', 'student_id'])]
#[ORM\Index(name: 'idx_attendance_students_student', columns: ['student_id'])]
#[ORM\Index(name: 'idx_attendance_students_status_id', columns: ['status_id'])]
class AttendanceStudent
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private Attendance $attendance;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false, onDelete: 'RESTRICT')]
    private Student $student;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    private ?AttendanceStatus $status = null;

    #[ORM\Column(type: Types::SMALLINT, nullable: true)]
    private ?int $rating = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $comment = null;

    #[ORM\Column(length: 20, nullable: true, enumType: HomeworkStatus::class)]
    private ?HomeworkStatus $homeworkStatus = null;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getAttendance(): Attendance
    {
        return $this->attendance;
    }

    public function setAttendance(Attendance $attendance): static
    {
        $this->attendance = $attendance;

        return $this;
    }

    public function getStudent(): Student
    {
        return $this->student;
    }

    public function setStudent(Student $student): static
    {
        $this->student = $student;

        return $this;
    }

    public function getStatus(): ?AttendanceStatus
    {
        return $this->status;
    }

    public function setStatus(?AttendanceStatus $status): static
    {
        $this->status = $status;

        return $this;
    }

    public function getRating(): ?int
    {
        return $this->rating;
    }

    public function setRating(?int $rating): static
    {
        $this->rating = $rating;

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

    public function getHomeworkStatus(): ?HomeworkStatus
    {
        return $this->homeworkStatus;
    }

    public function setHomeworkStatus(?HomeworkStatus $homeworkStatus): static
    {
        $this->homeworkStatus = $homeworkStatus;

        return $this;
    }
}
