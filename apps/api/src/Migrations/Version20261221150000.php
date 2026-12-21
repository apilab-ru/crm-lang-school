<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * The API always sets transactions.date_create. The column default used the time zone of the
 * database session, which can differ from the application's.
 */
final class Version20261221150000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Drop the default of transactions.date_create';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE transactions ALTER date_create DROP DEFAULT');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE transactions ALTER date_create SET DEFAULT LOCALTIMESTAMP(0)');
    }
}
