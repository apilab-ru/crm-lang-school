<?php

namespace App\Repository;

use App\Entity\Group;
use App\Entity\Lesson;
use App\Entity\Teacher;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Lesson>
 */
class LessonRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Lesson::class);
    }

    /** @return list<Lesson> */
    public function findByGroup(Group $group): array
    {
        return $this->ordered()->andWhere('l.group = :group')->setParameter('group', $group)->getQuery()->getResult();
    }

    /** @return list<Lesson> slots of every group the teacher teaches */
    public function findByTeacher(Teacher $teacher): array
    {
        return $this->ordered()
            ->join('l.group', 'g')
            ->andWhere('g.teacher = :teacher')->setParameter('teacher', $teacher)
            ->getQuery()->getResult();
    }

    private function ordered(): \Doctrine\ORM\QueryBuilder
    {
        return $this->createQueryBuilder('l')
            ->orderBy('l.isRegular', 'DESC')
            ->addOrderBy('l.dayWeek', 'ASC')
            ->addOrderBy('l.date', 'ASC')
            ->addOrderBy('l.timeStart', 'ASC')
            ->addOrderBy('l.id', 'ASC');
    }
}
