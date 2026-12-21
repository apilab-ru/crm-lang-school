<?php

namespace App\Repository;

use App\Entity\Lead;
use App\Http\Wire\DateDto;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Leads with their sources and status history. `leads_sources` and `leads_to_status` have no
 * entities.
 *
 * @extends ServiceEntityRepository<Lead>
 */
class LeadRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Lead::class);
    }

    /**
     * All leads from the newest, in the wire shape (docs/api-spec.md §5.7). Two queries.
     *
     * @return list<array<string, mixed>>
     */
    public function cards(): array
    {
        $sources = [];
        $links = $this->getEntityManager()->getConnection()
            ->fetchAllNumeric('SELECT lead_id, source_id FROM leads_sources ORDER BY source_id');
        foreach ($links as [$leadId, $sourceId]) {
            $sources[$leadId][] = $sourceId;
        }

        $leads = $this->createQueryBuilder('l')
            ->addSelect('s')->join('l.status', 's')
            ->orderBy('l.dateCreate', 'DESC')->addOrderBy('l.id', 'DESC')
            ->getQuery()->getResult();

        return array_map(static fn (Lead $lead): array => [
            'id' => $lead->getId(),
            'name' => $lead->getName(),
            'phone' => $lead->getPhone(),
            'comment' => $lead->getComment(),
            'status' => $lead->getStatus()->getKey()?->value,
            'sources' => $sources[$lead->getId()] ?? [],
            'student_id' => $lead->getStudent()?->getId(),
            'date_create' => DateDto::from($lead->getDateCreate()),
            'date_change' => DateDto::fromNullable($lead->getDateChange()),
        ], $leads);
    }

    /** @param list<int> $sourceIds */
    public function replaceSources(Lead $lead, array $sourceIds): void
    {
        $db = $this->getEntityManager()->getConnection();
        $db->delete('leads_sources', ['lead_id' => $lead->getId()]);
        foreach ($sourceIds as $sourceId) {
            $db->insert('leads_sources', ['lead_id' => $lead->getId(), 'source_id' => $sourceId]);
        }
    }

    /** Adds the current status of a stored lead to its history. */
    public function recordStatus(Lead $lead, int $userId): void
    {
        $this->getEntityManager()->getConnection()->executeStatement(
            'INSERT INTO leads_to_status (lead_id, status_id, user_id) SELECT id, status, CAST(? AS INT) FROM leads WHERE id = ?',
            [$userId, $lead->getId()],
        );
    }
}
