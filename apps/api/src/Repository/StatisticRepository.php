<?php

namespace App\Repository;

use Doctrine\DBAL\Connection;

/**
 * Counts for the dashboard (docs/api-spec.md §6.9).
 */
final class StatisticRepository
{
    public function __construct(
        private readonly Connection $db,
    ) {
    }

    /**
     * All leads, the leads of the last 7 days (today included), visible students and groups
     * that aren't archived.
     *
     * @return array{leads: int, leadsWeek: int, students: int, groups: int}
     */
    public function totals(\DateTimeImmutable $today): array
    {
        $row = $this->db->fetchAssociative(
            "SELECT (SELECT COUNT(*) FROM leads) AS leads,
                    (SELECT COUNT(*) FROM leads WHERE date_create BETWEEN :from AND :today) AS leads_week,
                    (SELECT COUNT(*) FROM students WHERE deleted_at IS NULL) AS students,
                    (SELECT COUNT(*) FROM groups WHERE status <> 'archive') AS groups",
            ['from' => $today->modify('-6 days')->format('Y-m-d'), 'today' => $today->format('Y-m-d')],
        );

        return [
            'leads' => (int) $row['leads'],
            'leadsWeek' => (int) $row['leads_week'],
            'students' => (int) $row['students'],
            'groups' => (int) $row['groups'],
        ];
    }

    /**
     * Leads created from $from to $to, by bucket and current status. Empty buckets are included.
     *
     * @param 'day'|'week'|'month'|'year' $unit
     *
     * @return list<array{bucket: string, new: int, work: int, cancel: int, complete: int}>
     */
    public function leadBuckets(\DateTimeImmutable $from, \DateTimeImmutable $to, string $unit): array
    {
        return $this->db->fetchAllAssociative(
            <<<'SQL'
                WITH buckets AS (
                    SELECT CAST(generate_series(
                        date_trunc(:unit, CAST(:from AS TIMESTAMP)),
                        date_trunc(:unit, CAST(:to AS TIMESTAMP)),
                        CAST('1 ' || :unit AS INTERVAL)
                    ) AS DATE) AS bucket
                ), counted AS (
                    SELECT CAST(date_trunc(:unit, CAST(l.date_create AS TIMESTAMP)) AS DATE) AS bucket, s.key
                    FROM leads l JOIN lead_statuses s ON s.id = l.status
                    WHERE l.date_create BETWEEN :from AND :to
                )
                SELECT b.bucket,
                       COUNT(*) FILTER (WHERE c.key = 'new') AS new,
                       COUNT(*) FILTER (WHERE c.key = 'work') AS work,
                       COUNT(*) FILTER (WHERE c.key = 'cancel') AS cancel,
                       COUNT(*) FILTER (WHERE c.key = 'complete') AS complete
                FROM buckets b LEFT JOIN counted c ON c.bucket = b.bucket
                GROUP BY b.bucket ORDER BY b.bucket
                SQL,
            ['unit' => $unit, 'from' => $from->format('Y-m-d'), 'to' => $to->format('Y-m-d')],
        );
    }
}
