<?php

namespace App\Tests\Controller;

use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class LessonControllerTest extends DatabaseTestCase
{
    private const REGULAR = [
        'is_regular' => true, 'day_week' => 3, 'date' => null,
        'time_start' => ['hour' => 18, 'minute' => 0], 'time_end' => ['hour' => 19, 'minute' => 30],
    ];

    public function testCreateReadUpdateDelete(): void
    {
        $groupId = $this->data->group($this->data->teacher());
        $token = $this->tokenAs('admin');

        $created = $this->json('POST', "/api/lessons/group/$groupId", self::REGULAR + ['date' => ['year' => 2026, 'month' => 1, 'day' => 5]], $token);
        self::assertSame(['success' => true, 'id' => 1], $created);
        self::assertSame([
            'id' => 1, 'group_id' => $groupId, 'is_regular' => true, 'day_week' => 3, 'date' => null,
            'time_start' => ['hour' => 18, 'minute' => 0], 'time_end' => ['hour' => 19, 'minute' => 30],
        ], $this->json('GET', '/api/lessons/1', token: $token), 'a regular lesson keeps no date');

        $this->json('PATCH', '/api/lessons/1', [
            'is_regular' => false, 'day_week' => 3, 'date' => ['year' => 2026, 'month' => 2, 'day' => 14],
            'time_start' => ['hour' => 9, 'minute' => 0], 'time_end' => ['hour' => 10, 'minute' => 0], 'group_id' => $groupId,
        ], $token);
        self::assertResponseStatusCodeSame(200);
        $lesson = $this->json('GET', '/api/lessons/1', token: $token);
        self::assertFalse($lesson['is_regular']);
        self::assertNull($lesson['day_week'], 'a one-off lesson keeps no weekday');
        self::assertSame(['year' => 2026, 'month' => 2, 'day' => 14], $lesson['date']);

        $this->json('DELETE', '/api/lessons/1', token: $token);
        self::assertResponseStatusCodeSame(200);
        $this->json('GET', '/api/lessons/1', token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    public function testGroupListIsOrdered(): void
    {
        $groupId = $this->data->group($this->data->teacher());
        $this->data->lesson($groupId, 5, '10:00', '11:00');
        $this->data->lesson($groupId, 1, '18:00', '19:00');
        $this->data->lesson($groupId, 1, '09:00', '10:00');
        $this->data->lesson($groupId, date: '2026-03-01');
        $this->data->lesson($this->data->group($this->data->teacher()));

        $list = $this->json('GET', "/api/lessons/group/$groupId", token: $this->tokenAs('admin'));

        self::assertSame([3, 2, 1, 4], array_column($list, 'id'), 'regular by weekday and time, then one-off');
    }

    public function testValidation(): void
    {
        $groupId = $this->data->group($this->data->teacher());
        $token = $this->tokenAs('admin');

        foreach ([
            'weekday 0' => ['day_week' => 0] + self::REGULAR,
            'weekday 8' => ['day_week' => '8'] + self::REGULAR,
            'no weekday' => ['day_week' => null] + self::REGULAR,
            'one-off without date' => ['is_regular' => false] + self::REGULAR,
            'end equals start' => ['time_end' => ['hour' => 18, 'minute' => 0]] + self::REGULAR,
            'end before start' => ['time_end' => ['hour' => 17, 'minute' => 0]] + self::REGULAR,
            'no start' => ['time_start' => null] + self::REGULAR,
            'bad minute' => ['time_end' => ['hour' => 19, 'minute' => 60]] + self::REGULAR,
        ] as $case => $body) {
            $response = $this->json('POST', "/api/lessons/group/$groupId", $body, $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
        $this->json('POST', '/api/lessons/group/999', self::REGULAR, $token);
        self::assertResponseStatusCodeSame(404);
    }

    #[DataProvider('roles')]
    public function testScheduleAccessFollowsTheGroup(string $role): void
    {
        $scope = $this->data->groupScope();
        [$own, , $foreign] = $scope['groups'];
        $ownLesson = $this->data->lesson($own);
        $foreignLesson = $this->data->lesson($foreign);
        $token = $this->tokenFor($scope['accounts'][$role]);
        $staff = \in_array($role, ['admin', 'manager'], true);
        $edits = $staff || 'teacher' === $role;

        // Group 1 is visible to every role of the fixture; only staff and its teacher edit it.
        $this->json('GET', "/api/lessons/group/$own", token: $token);
        self::assertResponseStatusCodeSame(200);
        $this->json('GET', "/api/lessons/$ownLesson", token: $token);
        self::assertResponseStatusCodeSame(200);
        $this->json('POST', "/api/lessons/group/$own", self::REGULAR, $token);
        self::assertResponseStatusCodeSame($edits ? 200 : 403);
        $this->json('PATCH', "/api/lessons/$ownLesson", self::REGULAR, $token);
        self::assertResponseStatusCodeSame($edits ? 200 : 403);
        $this->json('DELETE', "/api/lessons/$ownLesson", token: $token);
        self::assertResponseStatusCodeSame($edits ? 200 : 403);

        // Group 3 belongs to another teacher and has none of the fixture's students.
        $this->json('GET', "/api/lessons/group/$foreign", token: $token);
        self::assertResponseStatusCodeSame($staff ? 200 : 404);
        $this->json('GET', "/api/lessons/$foreignLesson", token: $token);
        self::assertResponseStatusCodeSame($staff ? 200 : 404);
        $this->json('POST', "/api/lessons/group/$foreign", self::REGULAR, $token);
        self::assertResponseStatusCodeSame($staff ? 200 : 404);
    }

    public function testMovingALessonNeedsTheTargetGroup(): void
    {
        $scope = $this->data->groupScope();
        [$own, , $foreign] = $scope['groups'];
        $lesson = $this->data->lesson($own);

        $this->json('PATCH', "/api/lessons/$lesson", self::REGULAR + ['group_id' => $foreign], $this->tokenFor($scope['accounts']['teacher']));
        self::assertResponseStatusCodeSame(400, "a teacher can't move a lesson to another teacher's group");

        $this->json('PATCH', "/api/lessons/$lesson", self::REGULAR + ['group_id' => $foreign], $this->tokenFor($scope['accounts']['admin']));
        self::assertResponseStatusCodeSame(200);
        self::assertSame($foreign, $this->json('GET', "/api/lessons/$lesson", token: $this->tokenAs('admin'))['group_id']);
    }

    #[DataProvider('roles')]
    public function testTeacherLessons(string $role): void
    {
        $scope = $this->data->groupScope();
        $teacher = $scope['accounts']['teacher'];
        [$own, , $foreign] = $scope['groups'];
        $this->data->lesson($own, 2);
        $this->data->lesson($own, 1);
        $this->data->lesson($foreign);
        $token = $this->tokenFor($scope['accounts'][$role]);

        $list = $this->json('GET', "/api/lessons/teacher/{$teacher->getId()}", token: $token);

        if (\in_array($role, ['admin', 'manager', 'teacher'], true)) {
            self::assertResponseStatusCodeSame(200);
            self::assertSame([2, 1], array_column($list, 'id'));
        } else {
            self::assertResponseStatusCodeSame(404);
        }
        $this->json('GET', "/api/lessons/teacher/{$scope['otherTeacher']->getId()}", token: $token);
        self::assertResponseStatusCodeSame(\in_array($role, ['admin', 'manager'], true) ? 200 : 404);
    }
}
