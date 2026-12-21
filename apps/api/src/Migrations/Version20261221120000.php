<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Moves the source ids of students from text ("3", "1,4") to a link table
 * (docs/api-spec.md §10). Ids without a row in `sources` ("0" and deleted sources) are dropped.
 */
final class Version20261221120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Replace students.sources with the student_sources link table';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE student_sources (student_id INT NOT NULL, source_id INT NOT NULL, PRIMARY KEY (student_id, source_id))');
        $this->addSql('CREATE INDEX idx_student_sources_source_id ON student_sources (source_id)');
        $this->addSql('ALTER TABLE student_sources ADD CONSTRAINT fk_student_sources_student_id FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE DEFERRABLE');
        $this->addSql('ALTER TABLE student_sources ADD CONSTRAINT fk_student_sources_source_id FOREIGN KEY (source_id) REFERENCES sources (id) ON DELETE CASCADE DEFERRABLE');
        $this->addSql(<<<'SQL'
            INSERT INTO student_sources (student_id, source_id)
            SELECT DISTINCT s.id, x.id
            FROM students s
            CROSS JOIN LATERAL regexp_matches(s.sources, '\d+', 'g') AS m
            JOIN sources x ON x.id::text = LTRIM(m[1], '0')
            SQL);
        $this->addSql('ALTER TABLE students DROP COLUMN sources');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE students ADD sources VARCHAR(255) DEFAULT NULL');
        $this->addSql(<<<'SQL'
            UPDATE students s SET sources = l.ids
            FROM (SELECT student_id, STRING_AGG(source_id::text, ',' ORDER BY source_id) AS ids FROM student_sources GROUP BY student_id) l
            WHERE l.student_id = s.id
            SQL);
        $this->addSql('DROP TABLE student_sources');
    }
}
