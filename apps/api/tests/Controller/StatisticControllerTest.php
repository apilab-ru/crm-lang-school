<?php

namespace App\Tests\Controller;

use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class StatisticControllerTest extends DatabaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->data->leadStatuses();
    }

    private function day(string $modifier): string
    {
        return (new \DateTimeImmutable('today', new \DateTimeZone('UTC')))->modify($modifier)->format('Y-m-d');
    }

    /** @return array{year: int, month: int, day: int} */
    private static function date(int $year, int $month, int $day): array
    {
        return ['year' => $year, 'month' => $month, 'day' => $day];
    }

    #[DataProvider('roles')]
    public function testOnlyStaffSeesStatistics(string $role): void
    {
        $token = $this->tokenAs($role);
        $expected = \in_array($role, ['admin', 'manager'], true) ? 200 : 403;

        $this->json('GET', '/api/statistic', token: $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('GET', '/api/leads/statistic/2026-1-1/2026-1-31/day', token: $token);
        self::assertResponseStatusCodeSame($expected);
    }

    public function testTotals(): void
    {
        $this->data->lead(dateCreate: $this->day('today'));
        $this->data->lead(status: 'cancel', dateCreate: $this->day('-6 days'));
        $this->data->lead(status: 'complete', dateCreate: $this->day('-7 days'));
        $this->data->lead(dateCreate: $this->day('+1 day'));
        $this->data->student();
        $this->data->student();
        $hidden = $this->data->student();
        $hidden->markDeleted();
        $this->em()->flush();
        $teacher = $this->data->teacher();
        $lang = $this->data->lang();
        foreach (['work', 'recruiting', 'other', 'archive'] as $status) {
            $this->data->group($teacher, $lang, $status);
        }

        $response = $this->json('GET', '/api/statistic', token: $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(200);
        self::assertSame(['leads' => 4, 'leadsWeek' => 2, 'students' => 2, 'groups' => 3], $response);
    }

    public function testDailyLeadStatistic(): void
    {
        $this->data->lead(dateCreate: '2026-01-29');
        $this->data->lead(dateCreate: '2026-01-30');
        $this->data->lead(dateCreate: '2026-01-30');
        $this->data->lead(status: 'work', dateCreate: '2026-01-30');
        $this->data->lead(status: 'cancel', dateCreate: '2026-02-01');
        $this->data->lead(status: 'complete', dateCreate: '2026-02-02');
        $this->data->lead(dateCreate: '2026-02-03');

        $response = $this->json('GET', '/api/leads/statistic/2026-1-30/2026-2-2/day', token: $this->tokenAs('manager'));

        self::assertResponseStatusCodeSame(200);
        self::assertSame([
            'list' => [
                'keys' => [self::date(2026, 1, 30), self::date(2026, 1, 31), self::date(2026, 2, 1), self::date(2026, 2, 2)],
                'new' => [2, 0, 0, 0],
                'work' => [1, 0, 0, 0],
                'cancel' => [0, 0, 1, 0],
                'complete' => [0, 0, 0, 1],
            ],
            'totalStatistic' => ['new' => 2, 'work' => 1, 'cancel' => 1, 'complete' => 1, 'total' => 5],
        ], $response);
    }

    /**
     * @return iterable<string, array{string, string, list<string>, list<array{year: int, month: int, day: int}>, list<int>}>
     */
    public static function buckets(): iterable
    {
        yield 'weeks start on Monday' => [
            'week', '2026-1-7/2026-1-20',
            ['2026-01-06', '2026-01-07', '2026-01-11', '2026-01-20', '2026-01-21'],
            [self::date(2026, 1, 5), self::date(2026, 1, 12), self::date(2026, 1, 19)],
            [2, 0, 1],
        ];
        yield 'months across a year' => [
            'month', '2025-11-15/2026-2-10',
            ['2025-11-14', '2025-11-15', '2026-01-01', '2026-01-31', '2026-02-10', '2026-02-11'],
            [self::date(2025, 11, 1), self::date(2025, 12, 1), self::date(2026, 1, 1), self::date(2026, 2, 1)],
            [1, 0, 2, 1],
        ];
        yield 'years' => [
            'year', '2024-6-1/2026-3-1',
            ['2024-05-31', '2024-06-01', '2024-12-31', '2026-03-01', '2026-03-02'],
            [self::date(2024, 1, 1), self::date(2025, 1, 1), self::date(2026, 1, 1)],
            [2, 0, 1],
        ];
    }

    /**
     * @param list<string>                                    $leadDates
     * @param list<array{year: int, month: int, day: int}>    $keys
     * @param list<int>                                       $counts
     */
    #[DataProvider('buckets')]
    public function testBucketsAreZeroFilledAndBoundedByTheRange(string $mode, string $range, array $leadDates, array $keys, array $counts): void
    {
        foreach ($leadDates as $date) {
            $this->data->lead(dateCreate: $date);
        }

        $response = $this->json('GET', "/api/leads/statistic/$range/$mode", token: $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(200);
        self::assertSame($keys, $response['list']['keys']);
        self::assertSame($counts, $response['list']['new']);
        $zeros = array_fill(0, \count($keys), 0);
        self::assertSame($zeros, $response['list']['work']);
        self::assertSame($zeros, $response['list']['cancel']);
        self::assertSame($zeros, $response['list']['complete']);
        self::assertSame(
            ['new' => array_sum($counts), 'work' => 0, 'cancel' => 0, 'complete' => 0, 'total' => array_sum($counts)],
            $response['totalStatistic'],
        );
    }

    public function testRangeOfTooManyBucketsIsRefused(): void
    {
        $token = $this->tokenAs('admin');
        $from = new \DateTimeImmutable('2016-01-01');
        $uri = static fn (int $days): string => '/api/leads/statistic/2016-1-1/'.$from->modify("+$days days")->format('Y-n-j').'/day';

        $response = $this->json('GET', $uri(3699), token: $token);
        self::assertResponseStatusCodeSame(200);
        self::assertCount(3700, $response['list']['keys']);

        $response = $this->json('GET', $uri(3700), token: $token);
        self::assertResponseStatusCodeSame(400);
        self::assertArrayHasKey('error', $response);
    }

    public function testValidation(): void
    {
        $token = $this->tokenAs('admin');

        foreach ([
            'unknown mode' => '2026-1-1/2026-1-31/quarter',
            'impossible from' => '2026-2-30/2026-3-31/day',
            'impossible to' => '2026-1-1/2026-2-30/day',
            'from after to' => '2026-1-2/2026-1-1/day',
        ] as $case => $path) {
            $response = $this->json('GET', '/api/leads/statistic/'.$path, token: $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
    }
}
