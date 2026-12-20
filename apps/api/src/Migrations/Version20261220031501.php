<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Indexes on the student references now mapped by the Student entity.
 */
final class Version20261220031501 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Index students.lang_id, level_id and category_id';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE INDEX idx_students_lang_id ON students (lang_id)');
        $this->addSql('CREATE INDEX idx_students_level_id ON students (level_id)');
        $this->addSql('CREATE INDEX idx_students_category_id ON students (category_id)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP INDEX idx_students_category_id');
        $this->addSql('DROP INDEX idx_students_level_id');
        $this->addSql('DROP INDEX idx_students_lang_id');
    }
}
