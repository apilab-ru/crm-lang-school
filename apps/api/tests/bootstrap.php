<?php

use Symfony\Component\Dotenv\Dotenv;

require dirname(__DIR__).'/vendor/autoload.php';

if (method_exists(Dotenv::class, 'bootEnv')) {
    (new Dotenv())->bootEnv(dirname(__DIR__).'/.env');
}

if ($_SERVER['APP_DEBUG']) {
    umask(0000);
}

// Rebuild the test database (crm_test) from the migrations once per run, so tests use
// the real schema: all tables, CHECK constraints and foreign keys. Tests empty the
// tables themselves (see App\Tests\DatabaseTestCase).
$console = escapeshellarg(dirname(__DIR__).'/bin/console');
foreach ([
    'doctrine:database:drop --force --if-exists',
    'doctrine:database:create',
    'doctrine:migrations:migrate --no-interaction',
] as $command) {
    passthru(sprintf('%s %s %s --env=test --quiet', PHP_BINARY, $console, $command), $exitCode);
    if (0 !== $exitCode) {
        throw new RuntimeException("Test database setup failed: $command");
    }
}
