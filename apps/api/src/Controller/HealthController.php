<?php

namespace App\Controller;

use Doctrine\DBAL\Connection;
use App\Http\ApiJsonResponse;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Liveness check, public. Reports whether the database is reachable.
 */
final class HealthController
{
    #[Route('/health', name: 'health', methods: ['GET'])]
    public function __invoke(Connection $db): ApiJsonResponse
    {
        try {
            $db->executeQuery('SELECT 1');
            $database = 'ok';
        } catch (\Throwable) {
            $database = 'unavailable';
        }

        return new ApiJsonResponse(
            ['status' => 'ok' === $database ? 'ok' : 'degraded', 'database' => $database],
            'ok' === $database ? 200 : 503,
        );
    }
}
