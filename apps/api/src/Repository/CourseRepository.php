<?php

namespace App\Repository;

use App\Entity\Course;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Course>
 */
class CourseRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Course::class);
    }

    /**
     * What still uses the course (docs/api-spec.md §7.5); a delete is refused while any count > 0.
     * Hidden students and teachers don't count: their links are removed by the foreign keys.
     *
     * @return array{groups: int, students: int, teachers: int}
     */
    public function usage(Course $course): array
    {
        /** @var array{groups: int, students: int, teachers: int} */
        return array_map('intval', $this->getEntityManager()->getConnection()->fetchAssociative(
            'SELECT (SELECT COUNT(*) FROM groups WHERE course_id = :id) AS groups,
                    (SELECT COUNT(*) FROM students_courses s JOIN students ON students.id = s.student_id
                      WHERE s.course_id = :id AND students.deleted_at IS NULL) AS students,
                    (SELECT COUNT(*) FROM teacher_courses t JOIN teachers ON teachers.id = t.teacher_id
                      WHERE t.course_id = :id AND teachers.deleted_at IS NULL) AS teachers',
            ['id' => $course->getId()],
        ));
    }
}
