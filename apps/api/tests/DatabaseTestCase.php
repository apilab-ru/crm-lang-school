<?php

namespace App\Tests;

use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Starts every test with empty tables and ids starting at 1.
 */
abstract class DatabaseTestCase extends WebTestCase
{
    protected KernelBrowser $client;

    protected function setUp(): void
    {
        $this->client = self::createClient();

        $db = self::getContainer()->get(Connection::class);
        $tables = $db->fetchFirstColumn(
            "SELECT quote_ident(tablename) FROM pg_tables
             WHERE schemaname = current_schema() AND tablename <> 'doctrine_migration_versions'",
        );
        $db->executeStatement('TRUNCATE '.implode(', ', $tables).' RESTART IDENTITY CASCADE');
    }
}
