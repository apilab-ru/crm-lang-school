<?php

namespace App\Command;

use App\Repository\ApiTokenRepository;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Style\SymfonyStyle;

/**
 * Deletes expired access tokens. Run it from cron, e.g. daily.
 */
#[AsCommand(name: 'app:tokens:purge', description: 'Delete expired API access tokens')]
final class PurgeTokensCommand
{
    public function __construct(
        private readonly ApiTokenRepository $tokens,
    ) {
    }

    public function __invoke(SymfonyStyle $io): int
    {
        $io->success(sprintf('Deleted %d expired token(s).', $this->tokens->deleteExpired()));

        return 0;
    }
}
