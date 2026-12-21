<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * At most one transaction per attendance mark, so a lesson can't be charged twice
 * (docs/api-spec.md §7.3). Transactions entered by hand have no mark (NULL) and are not limited.
 */
final class Version20261221180000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Make transactions.attendee_id unique';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE UNIQUE INDEX uniq_transactions_attendee ON transactions (attendee_id)');
        $this->addSql('DROP INDEX idx_transactions_attendee');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('CREATE INDEX idx_transactions_attendee ON transactions (attendee_id)');
        $this->addSql('DROP INDEX uniq_transactions_attendee');
    }
}
