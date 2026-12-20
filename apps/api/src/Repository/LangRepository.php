<?php

namespace App\Repository;

use App\Entity\Lang;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Lang>
 */
class LangRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Lang::class);
    }

    /**
     * What still uses the language (docs/api-spec.md §7.5); a delete is refused while any count > 0.
     * Hidden students don't count: their language is cleared by the foreign key.
     *
     * @return array{groups: int, courses: int, students: int, teachers: int}
     */
    public function usage(Lang $lang): array
    {
        /** @var array{groups: int, courses: int, students: int, teachers: int} */
        return array_map('intval', $this->getEntityManager()->getConnection()->fetchAssociative(
            'SELECT (SELECT COUNT(*) FROM groups WHERE lang_id = :id) AS groups,
                    (SELECT COUNT(*) FROM courses WHERE lang_id = :id) AS courses,
                    (SELECT COUNT(*) FROM students WHERE lang_id = :id AND deleted_at IS NULL) AS students,
                    (SELECT COUNT(*) FROM teacher_langs t JOIN teachers ON teachers.id = t.teacher_id
                      WHERE t.lang_id = :id AND teachers.deleted_at IS NULL) AS teachers',
            ['id' => $lang->getId()],
        ));
    }
}
