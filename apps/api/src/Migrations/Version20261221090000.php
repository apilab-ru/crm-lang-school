<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Indexes on the group references now mapped by the Group entity.
 */
final class Version20261221090000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Index groups.level_id and lang_id';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE INDEX idx_groups_level_id ON groups (level_id)');
        $this->addSql('CREATE INDEX idx_groups_lang_id ON groups (lang_id)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP INDEX idx_groups_lang_id');
        $this->addSql('DROP INDEX idx_groups_level_id');
    }
}
