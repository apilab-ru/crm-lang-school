<?php

namespace App\Tests;

use App\Security\AuthAccount;
use App\Security\TokenService;
use App\Tests\Support\TestData;
use Doctrine\DBAL\Connection;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * Starts every test with empty tables and ids starting at 1.
 * Provides test data factories ($this->data) and JSON request helpers.
 */
abstract class DatabaseTestCase extends WebTestCase
{
    protected KernelBrowser $client;

    protected TestData $data;

    protected function setUp(): void
    {
        $this->client = self::createClient();
        $container = self::getContainer();

        $db = $container->get(Connection::class);
        $tables = $db->fetchFirstColumn(
            "SELECT quote_ident(tablename) FROM pg_tables
             WHERE schemaname = current_schema() AND tablename <> 'doctrine_migration_versions'",
        );
        $db->executeStatement('TRUNCATE '.implode(', ', $tables).' RESTART IDENTITY CASCADE');

        $this->data = new TestData(
            $container->get(EntityManagerInterface::class),
            $db,
            $container->get(UserPasswordHasherInterface::class),
        );
    }

    /** A valid Bearer token for the account, without going through the login endpoint. */
    protected function tokenFor(AuthAccount $account): string
    {
        return self::getContainer()->get(TokenService::class)->issue($account);
    }

    /** A token for a fresh account of the role (admin, manager, corporate, teacher, student). */
    protected function tokenAs(string $role): string
    {
        return $this->tokenFor($this->data->account($role));
    }

    /**
     * Data provider for the role matrix of docs/api-spec.md §8: pair it with tokenAs().
     *
     * @return iterable<string, array{string}>
     */
    public static function roles(): iterable
    {
        foreach (['admin', 'manager', 'corporate', 'teacher', 'student'] as $role) {
            yield $role => [$role];
        }
    }

    /**
     * Sends a JSON request and returns the decoded response body.
     *
     * @param array<string, mixed>|null $body
     *
     * @return array<mixed>
     */
    protected function json(string $method, string $uri, ?array $body = null, ?string $token = null): array
    {
        $server = ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'];
        if (null !== $token) {
            $server['HTTP_AUTHORIZATION'] = 'Bearer '.$token;
        }

        $this->client->request($method, $uri, server: $server, content: null === $body ? null : json_encode($body));

        return json_decode((string) $this->client->getResponse()->getContent(), true, flags: \JSON_THROW_ON_ERROR);
    }

    protected function em(): EntityManagerInterface
    {
        return self::getContainer()->get(EntityManagerInterface::class);
    }
}
