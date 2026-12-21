<?php

namespace App\Repository;

use App\Entity\Teacher;
use App\Enum\AuthType;
use App\Security\AuthAccountRepository;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Teacher>
 */
class TeacherRepository extends ServiceEntityRepository implements AuthAccountRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Teacher::class);
    }

    public function authType(): AuthType
    {
        return AuthType::Teacher;
    }

    public function findAccountByLogin(string $login): ?Teacher
    {
        $login = mb_strtolower(trim($login));

        return '' === $login ? null : $this->findOneBy(['email' => $login, 'deletedAt' => null]);
    }

    /** Hidden (soft-deleted) accounts can't log in, and their tokens stop working. */
    public function findAccount(int $id): ?Teacher
    {
        return $this->findOneBy(['id' => $id, 'deletedAt' => null]);
    }

    /** Link tables of a teacher and the column that points to the other side. */
    private const LINKS = [
        'courses' => ['teacher_courses', 'course_id'],
        'langs' => ['teacher_langs', 'lang_id'],
        'categories' => ['teacher_categories', 'category_id'],
    ];

    /**
     * Teacher rating (decision D6): the average of the loyalty marks students gave, rounded to
     * one decimal; 0 when nobody rated.
     *
     * @return array<int, float> teacher id => rate, only for rated teachers
     */
    public function rates(): array
    {
        $rows = $this->getEntityManager()->getConnection()->fetchAllKeyValue(
            'SELECT teacher_id, ROUND(AVG(loyalty), 1) FROM teachers_loyalty GROUP BY teacher_id',
        );

        return array_map('floatval', $rows);
    }

    /** @return list<Teacher> visible (not hidden) teachers */
    public function findVisible(): array
    {
        return $this->findBy(['deletedAt' => null], ['id' => 'ASC']);
    }

    /**
     * @return array{courses: list<int>, langs: list<int>, categories: list<int>}
     */
    public function links(Teacher $teacher): array
    {
        $db = $this->getEntityManager()->getConnection();
        $links = [];
        foreach (self::LINKS as $key => [$table, $column]) {
            $links[$key] = array_map('intval', $db->fetchFirstColumn(
                "SELECT $column FROM $table WHERE teacher_id = ? ORDER BY $column", [$teacher->getId()],
            ));
        }

        return $links;
    }

    /**
     * Replaces the whole sets (the form sends all of them). Ids must exist: the caller checks.
     *
     * @param array{courses: list<int>, langs: list<int>, categories: list<int>} $ids
     */
    public function replaceLinks(Teacher $teacher, array $ids): void
    {
        $db = $this->getEntityManager()->getConnection();
        foreach (self::LINKS as $key => [$table, $column]) {
            $db->executeStatement("DELETE FROM $table WHERE teacher_id = ?", [$teacher->getId()]);
            foreach (array_unique($ids[$key]) as $id) {
                $db->executeStatement("INSERT INTO $table (teacher_id, $column) VALUES (?, ?)", [$teacher->getId(), $id]);
            }
        }
    }

    /** Groups that still run (not archived); a teacher with such groups can't be removed (§7.5). */
    public function activeGroupCount(Teacher $teacher): int
    {
        return (int) $this->getEntityManager()->getConnection()->fetchOne(
            "SELECT COUNT(*) FROM groups WHERE teacher_id = ? AND status <> 'archive'", [$teacher->getId()],
        );
    }

    /** E-mails are unique across all teachers, hidden ones included (the column is unique). */
    public function findByEmail(string $email): ?Teacher
    {
        return $this->findOneBy(['email' => $email]);
    }
}
