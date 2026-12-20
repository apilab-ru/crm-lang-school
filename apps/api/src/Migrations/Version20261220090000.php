<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Lookup lists the UI can't edit (docs/api-spec.md §6.10), for a fresh database.
 * A table that already has rows (a restored dump) is left alone.
 */
final class Version20261220090000 extends AbstractMigration
{
    private const SEED = [
        'attendance_status (name, charge, visited)' => [
            // The first status is the client's default (docs/api-spec.md §4).
            "('Посетил', TRUE, TRUE)", "('Пропустил', TRUE, FALSE)",
            "('Болел', FALSE, FALSE)", "('Ознакомительный', FALSE, TRUE)",
        ],
        'levels (name)' => ["('A1')", "('A2')", "('B1')", "('B2')", "('C1')"],
        'categories (name, age)' => [
            "('Дошкольники', 7)", "('Школьники', 17)", "('Взрослые', 18)", "('Студент', 18)",
        ],
        'sources (name)' => [
            "('С группы ВК')", "('С звонка')", "('По рекомендации')", "('Ранее учился/училась')",
            "('Instagram')", "('Буклет/визитка')", "('Реклама в лифте/на остановке')",
            "('Facebook')", "('Официальный сайт')", "('Google')",
        ],
    ];

    public function getDescription(): string
    {
        return 'Seed attendance statuses, levels, categories and sources when empty';
    }

    public function up(Schema $schema): void
    {
        foreach (self::SEED as $target => $rows) {
            $table = strstr($target, ' ', true);
            $this->addSql(sprintf(
                'INSERT INTO %s SELECT * FROM (VALUES %s) AS seed WHERE NOT EXISTS (SELECT 1 FROM %s)',
                $target, implode(', ', $rows), $table,
            ));
        }
    }

    public function down(Schema $schema): void
    {
        // Data only: the rows may be in use, so they stay.
    }
}
