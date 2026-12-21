<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Prepares the lead tables for the API (docs/api-spec.md §5.7, §10):
 *  - seeds the four lead statuses on an empty database (the first one is the column default);
 *  - makes `leads.date_create` a DATE. The legacy data holds the local midnight of the school
 *    (UTC+3 or UTC+4) as a UTC moment, so 4 hours are added before the time is cut off.
 */
final class Version20261221210000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Seed lead statuses, store leads.date_create as a date';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            INSERT INTO lead_statuses (name, key)
            SELECT * FROM (VALUES ('Новый', 'new'), ('В работе', 'work'), ('Отменён', 'cancel'), ('Завершён', 'complete')) AS seed
            WHERE NOT EXISTS (SELECT 1 FROM lead_statuses)
            SQL);
        $this->addSql(<<<'SQL'
            UPDATE lead_statuses s SET parent = p.id
            FROM (VALUES ('work', 'new'), ('cancel', 'work'), ('complete', 'work')) AS flow (child, parent)
            JOIN lead_statuses p ON p.key = flow.parent
            WHERE s.key = flow.child AND s.parent IS NULL
            SQL);
        $this->addSql('CREATE UNIQUE INDEX uniq_lead_statuses_key ON lead_statuses (key)');
        $this->addSql('CREATE INDEX idx_lead_statuses_parent ON lead_statuses (parent)');

        $this->addSql('ALTER TABLE leads ALTER date_create DROP DEFAULT');
        $this->addSql("ALTER TABLE leads ALTER date_create TYPE DATE USING CAST((date_create AT TIME ZONE 'UTC') + INTERVAL '4 hours' AS DATE)");
    }

    public function down(Schema $schema): void
    {
        $this->addSql("ALTER TABLE leads ALTER date_create TYPE TIMESTAMP(0) WITH TIME ZONE USING CAST(date_create AS TIMESTAMP) AT TIME ZONE 'UTC'");
        $this->addSql('ALTER TABLE leads ALTER date_create SET DEFAULT NOW()');
        $this->addSql('DROP INDEX idx_lead_statuses_parent');
        $this->addSql('DROP INDEX uniq_lead_statuses_key');
    }
}
