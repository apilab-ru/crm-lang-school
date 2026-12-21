<?php

namespace App\Controller;

use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Http\Wire\DateDto;
use App\Repository\StatisticRepository;
use App\Security\Permission;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * The dashboard of admins and managers (docs/api-spec.md §6.9).
 */
#[IsGranted(Permission::STATISTICS_VIEW)]
final class StatisticController
{
    /** Chart modes and the shortest length of their bucket in days. */
    private const MODES = ['day' => 1, 'week' => 7, 'month' => 28, 'year' => 365];

    /** Ten years by days. */
    private const MAX_BUCKETS = 3700;

    public function __construct(
        private readonly StatisticRepository $statistic,
    ) {
    }

    #[Route('/statistic', name: 'statistic_totals', methods: ['GET'])]
    public function totals(): ApiJsonResponse
    {
        return new ApiJsonResponse($this->statistic->totals(new \DateTimeImmutable('today')));
    }

    #[Route('/leads/statistic/{from}/{to}/{mode}', name: 'statistic_leads', methods: ['GET'])]
    public function leads(string $from, string $to, string $mode): ApiJsonResponse
    {
        $days = self::MODES[$mode] ?? throw ApiException::badRequest('Неизвестный режим статистики');
        try {
            $from = DateDto::fromPath($from)->toDate();
            $to = DateDto::fromPath($to)->toDate();
        } catch (\InvalidArgumentException) {
            throw ApiException::badRequest('Некорректная дата');
        }
        if ($from > $to) {
            throw ApiException::badRequest('Начало периода позже конца');
        }
        if ($from->diff($to)->days / $days >= self::MAX_BUCKETS) {
            throw ApiException::badRequest('Слишком длинный период для этого режима');
        }

        $list = ['keys' => [], 'new' => [], 'work' => [], 'cancel' => [], 'complete' => []];
        foreach ($this->statistic->leadBuckets($from, $to, $mode) as $row) {
            $list['keys'][] = DateDto::from(new \DateTimeImmutable($row['bucket']));
            foreach (['new', 'work', 'cancel', 'complete'] as $status) {
                $list[$status][] = (int) $row[$status];
            }
        }

        $total = array_map(array_sum(...), \array_slice($list, 1));

        return new ApiJsonResponse(['list' => $list, 'totalStatistic' => $total + ['total' => array_sum($total)]]);
    }
}
