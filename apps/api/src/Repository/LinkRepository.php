<?php

namespace App\Repository;

use App\Dto\LinkItem;
use App\Entity\Link;
use App\Enum\LinkEntity;
use App\Http\Input;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Link>
 */
class LinkRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Link::class);
    }

    /**
     * @param int|list<int> $entityId one record or several
     *
     * @return list<Link>
     */
    public function findFor(LinkEntity $entity, int|array $entityId): array
    {
        return $this->findBy(['entity' => $entity, 'entityId' => $entityId], ['id' => 'ASC']);
    }

    /**
     * Replaces the whole set (docs/api-spec.md §6.4): links with a known id are updated,
     * the rest are added, links missing from the list are deleted.
     * An id of another record's link counts as a new link, so it can't be changed from here.
     * The caller flushes.
     *
     * @param list<LinkItem> $items
     */
    public function replaceAll(LinkEntity $entity, int $entityId, array $items): void
    {
        $existing = [];
        foreach ($this->findFor($entity, $entityId) as $link) {
            $existing[$link->getId()] = $link;
        }

        $em = $this->getEntityManager();
        foreach ($items as $item) {
            $link = null !== $item->id && isset($existing[$item->id]) ? $existing[$item->id] : new Link($entity, $entityId);
            unset($existing[$item->id]);
            $link->setName((string) Input::text($item->name))->setLink((string) Input::text($item->link));
            $em->persist($link);
        }

        foreach ($existing as $link) {
            $em->remove($link);
        }
    }

    public function deleteFor(LinkEntity $entity, int $entityId): void
    {
        $this->createQueryBuilder('l')->delete()
            ->where('l.entity = :entity AND l.entityId = :id')
            ->setParameter('entity', $entity)->setParameter('id', $entityId)
            ->getQuery()->execute();
    }
}
