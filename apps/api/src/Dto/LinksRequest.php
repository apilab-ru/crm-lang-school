<?php

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/links/{entity}/{id}: the whole new set of links (docs/api-spec.md §6.4).
 */
final class LinksRequest
{
    /**
     * @param list<LinkItem> $links
     */
    public function __construct(
        #[Assert\Valid]
        public readonly array $links = [],
    ) {
    }
}
