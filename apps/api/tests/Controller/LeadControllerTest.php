<?php

namespace App\Tests\Controller;

use App\Enum\StaffRole;
use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class LeadControllerTest extends DatabaseTestCase
{
    /** @var array<string, int> */
    private array $statuses;

    protected function setUp(): void
    {
        parent::setUp();
        $this->statuses = $this->data->leadStatuses();
    }

    private function form(array $override = []): array
    {
        return $override + [
            'name' => 'Анна', 'phone' => '+7 900 000-00-00', 'comment' => 'Звонить вечером', 'sources' => [],
            'status' => 'new', 'date_create' => ['year' => 2026, 'month' => 1, 'day' => 5], 'student_id' => null,
        ];
    }

    /** @return array{year: int, month: int, day: int} */
    private function date(string $date = 'today'): array
    {
        $date = new \DateTimeImmutable($date, new \DateTimeZone('UTC'));

        return ['year' => (int) $date->format('Y'), 'month' => (int) $date->format('n'), 'day' => (int) $date->format('j')];
    }

    private function history(): array
    {
        return $this->em()->getConnection()->fetchAllAssociative('SELECT lead_id, status_id, user_id FROM leads_to_status ORDER BY id');
    }

    #[DataProvider('roles')]
    public function testOnlyStaffUsesLeads(string $role): void
    {
        $id = $this->data->lead();
        $token = $this->tokenAs($role);
        $expected = \in_array($role, ['admin', 'manager'], true) ? 200 : 403;

        $this->json('GET', '/api/leads', token: $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('POST', '/api/leads', $this->form(), $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('PATCH', "/api/leads/$id", $this->form(), $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('DELETE', "/api/leads/$id", token: $token);
        self::assertResponseStatusCodeSame($expected);
    }

    public function testListShapeAndOrder(): void
    {
        $student = $this->data->student();
        $first = $this->data->source('A');
        $second = $this->data->source('B');
        $old = $this->data->lead('Old', 'work', '2026-01-05', '123', 'note', $student->getId());
        $this->data->leadSource($old, $second);
        $this->data->leadSource($old, $first);
        $newest = $this->data->lead('Newest', dateCreate: '2026-03-01');
        $sameDay = $this->data->lead('Same day', dateCreate: '2026-01-05');

        $list = $this->json('GET', '/api/leads', token: $this->tokenAs('manager'));

        self::assertResponseStatusCodeSame(200);
        self::assertSame([$newest, $sameDay, $old], array_column($list, 'id'), 'by date_create, then id, both descending');
        self::assertSame([
            'id' => $old, 'name' => 'Old', 'phone' => '123', 'comment' => 'note', 'status' => 'work',
            'sources' => [$first, $second], 'student_id' => $student->getId(),
            'date_create' => ['year' => 2026, 'month' => 1, 'day' => 5], 'date_change' => null,
        ], $list[2]);
    }

    public function testCreateAndReadBack(): void
    {
        $first = $this->data->source('A');
        $second = $this->data->source('B');
        $user = $this->data->user(StaffRole::Manager);
        $token = $this->tokenFor($user);

        $created = $this->json('POST', '/api/leads', $this->form([
            'sources' => [(string) $second, $first], 'status' => 'work', 'student_id' => '',
        ]), $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame(['success' => true, 'id' => 1], $created);

        self::assertSame([[
            'id' => 1, 'name' => 'Анна', 'phone' => '+7 900 000-00-00', 'comment' => 'Звонить вечером', 'status' => 'work',
            'sources' => [$first, $second], 'student_id' => null,
            'date_create' => ['year' => 2026, 'month' => 1, 'day' => 5], 'date_change' => $this->date(),
        ]], $this->json('GET', '/api/leads', token: $token));
        self::assertSame([['lead_id' => 1, 'status_id' => $this->statuses['work'], 'user_id' => $user->getId()]], $this->history());
    }

    public function testCreateFillsDefaults(): void
    {
        $user = $this->data->user(StaffRole::Admin);
        $token = $this->tokenFor($user);

        $this->json('POST', '/api/leads', ['name' => 'Только имя'], $token);
        self::assertResponseStatusCodeSame(200);
        $this->json('POST', '/api/leads', $this->form([
            'status' => '', 'sources' => null, 'date_create' => null, 'phone' => null, 'comment' => null,
        ]), $token);
        self::assertResponseStatusCodeSame(200);

        $list = $this->json('GET', '/api/leads', token: $token);
        self::assertSame([
            'id' => 1, 'name' => 'Только имя', 'phone' => null, 'comment' => null, 'status' => 'new',
            'sources' => [], 'student_id' => null, 'date_create' => $this->date(), 'date_change' => $this->date(),
        ], $list[1]);
        self::assertSame('new', $list[0]['status']);
        self::assertSame([], $list[0]['sources']);
        self::assertSame($this->date(), $list[0]['date_create']);
        self::assertSame(
            [$this->statuses['new'], $this->statuses['new']],
            array_column($this->history(), 'status_id'),
        );
    }

    public function testValidation(): void
    {
        $hidden = $this->data->student();
        $hidden->markDeleted();
        $this->em()->flush();
        $id = $this->data->lead('Kept');
        $token = $this->tokenAs('admin');
        $noName = $this->form();
        unset($noName['name']);

        foreach ([
            'no name' => $noName,
            'null name' => $this->form(['name' => null]),
            'blank name' => $this->form(['name' => '  ']),
            'unknown status' => $this->form(['status' => 'closed']),
            'unknown source' => $this->form(['sources' => [999]]),
            'source that is not a number' => $this->form(['sources' => ['abc']]),
            'unknown student' => $this->form(['student_id' => 999]),
            'hidden student' => $this->form(['student_id' => $hidden->getId()]),
            'invalid date' => $this->form(['date_create' => ['year' => 2026, 'month' => 2, 'day' => 30]]),
        ] as $case => $body) {
            foreach (['POST' => '/api/leads', 'PATCH' => "/api/leads/$id"] as $method => $uri) {
                $response = $this->json($method, $uri, $body, $token);
                self::assertResponseStatusCodeSame(400, "$method: $case");
                self::assertArrayHasKey('error', $response, "$method: $case");
            }
        }

        $list = $this->json('GET', '/api/leads', token: $token);
        self::assertSame(['Kept'], array_column($list, 'name'), 'nothing is created or changed');
        self::assertSame([], $this->history());
    }

    public function testUpdateReplacesTheForm(): void
    {
        $student = $this->data->student();
        $id = $this->data->lead('Old', 'work', '2025-12-31', '123', 'note', $student->getId());
        $this->data->leadSource($id, $this->data->source());
        $token = $this->tokenAs('manager');

        $response = $this->json('PATCH', "/api/leads/$id", [
            'name' => 'New', 'phone' => null, 'comment' => null, 'sources' => null, 'status' => '',
            'date_create' => null, 'student_id' => '',
            'id' => 99, 'date_change' => ['year' => 2000, 'month' => 1, 'day' => 1], 'email' => 'x@test.ru',
        ], $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame(['success' => true], $response);

        self::assertSame([[
            'id' => $id, 'name' => 'New', 'phone' => null, 'comment' => null, 'status' => 'work', 'sources' => [],
            'student_id' => null, 'date_create' => ['year' => 2025, 'month' => 12, 'day' => 31], 'date_change' => $this->date(),
        ]], $this->json('GET', '/api/leads', token: $token));
        self::assertSame([], $this->history());
    }

    public function testUpdateReplacesSourcesAndCreationDate(): void
    {
        $first = $this->data->source('A');
        $second = $this->data->source('B');
        $third = $this->data->source('C');
        $id = $this->data->lead(dateCreate: '2025-12-31');
        $this->data->leadSource($id, $first);
        $this->data->leadSource($id, $second);
        $token = $this->tokenAs('admin');

        $this->json('PATCH', "/api/leads/$id", $this->form(['sources' => [$third, (string) $second]]), $token);
        self::assertResponseStatusCodeSame(200);

        $lead = $this->json('GET', '/api/leads', token: $token)[0];
        self::assertSame([$second, $third], $lead['sources']);
        self::assertSame(['year' => 2026, 'month' => 1, 'day' => 5], $lead['date_create']);

        $this->json('PATCH', "/api/leads/$id", $this->form(['sources' => '']), $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame([], $this->json('GET', '/api/leads', token: $token)[0]['sources']);
    }

    public function testHistoryRecordsOnlyStatusChanges(): void
    {
        $id = $this->data->lead();
        $user = $this->data->user(StaffRole::Manager);
        $token = $this->tokenFor($user);

        foreach (['new', 'work', 'work', null, 'complete'] as $status) {
            $this->json('PATCH', "/api/leads/$id", $this->form(['status' => $status]), $token);
            self::assertResponseStatusCodeSame(200);
        }

        self::assertSame([
            ['lead_id' => $id, 'status_id' => $this->statuses['work'], 'user_id' => $user->getId()],
            ['lead_id' => $id, 'status_id' => $this->statuses['complete'], 'user_id' => $user->getId()],
        ], $this->history());
    }

    public function testLinkingAStudentKeepsTheStatus(): void
    {
        $student = $this->data->student();
        $id = $this->data->lead(status: 'work');
        $token = $this->tokenAs('admin');

        $this->json('PATCH', "/api/leads/$id", $this->form(['status' => null, 'student_id' => (string) $student->getId()]), $token);
        self::assertResponseStatusCodeSame(200);

        $lead = $this->json('GET', '/api/leads', token: $token)[0];
        self::assertSame($student->getId(), $lead['student_id']);
        self::assertSame('work', $lead['status']);
        self::assertSame([], $this->history());
    }

    public function testLeadOfAHiddenStudentCanStillBeSaved(): void
    {
        $hidden = $this->data->student();
        $hidden->markDeleted();
        $this->em()->flush();
        $id = $this->data->lead(studentId: $hidden->getId());

        $this->json('PATCH', "/api/leads/$id", $this->form(['student_id' => $hidden->getId()]), $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(200);
        self::assertSame(
            $hidden->getId(),
            $this->em()->getConnection()->fetchOne('SELECT student_id FROM leads WHERE id = ?', [$id]),
        );
    }

    public function testDeleteRemovesTheLeadWithItsLinksAndHistory(): void
    {
        $sourceId = $this->data->source();
        $token = $this->tokenAs('admin');
        $this->json('POST', '/api/leads', $this->form(['sources' => [$sourceId]]), $token);
        $other = $this->data->lead('Other');

        $response = $this->json('DELETE', '/api/leads/1', token: $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame(['success' => true], $response);

        self::assertSame([$other], array_column($this->json('GET', '/api/leads', token: $token), 'id'));
        $db = $this->em()->getConnection();
        self::assertSame(0, (int) $db->fetchOne('SELECT COUNT(*) FROM leads_sources'));
        self::assertSame([], $this->history());
        self::assertSame(1, (int) $db->fetchOne('SELECT COUNT(*) FROM sources'));
    }

    public function testUnknownLeadIsNotFound(): void
    {
        $token = $this->tokenAs('admin');

        $this->json('PATCH', '/api/leads/999', $this->form(), $token);
        self::assertResponseStatusCodeSame(404);
        $this->json('DELETE', '/api/leads/999', token: $token);
        self::assertResponseStatusCodeSame(404);
    }
}
