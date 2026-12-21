<?php

namespace App\Tests\Controller;

use App\Entity\Student;
use App\Tests\DatabaseTestCase;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use PHPUnit\Framework\Attributes\DataProvider;

final class AttendanceControllerTest extends DatabaseTestCase
{
    private const DATE = ['year' => 2026, 'month' => 1, 'day' => 15];
    private const TIME = ['hour' => 18, 'minute' => 0];
    private const STAFF = ['admin', 'manager'];

    private int $charged;
    private int $absent;

    protected function setUp(): void
    {
        parent::setUp();
        $this->charged = $this->data->attendanceStatus('Посетил', true, true);
        $this->absent = $this->data->attendanceStatus('Пропустил', false, false);
    }

    /** @param array<string, mixed> $mark */
    private function save(string $token, int $groupId, int $studentId, int|string|null $statusId, array $mark = [], string $when = '2026-1-15 18:00'): array
    {
        [$date, $time] = explode(' ', $when);
        [$y, $m, $d] = array_map('intval', explode('-', $date));
        [$h, $min] = array_map('intval', explode(':', $time));

        return $this->json('POST', "/api/groups/$groupId/attendances", [
            'attendance' => $mark + [
                'id' => null, 'student_id' => $studentId, 'status_id' => $statusId,
                'rating' => null, 'comment' => null, 'homework_status' => null,
            ],
            'dateTime' => ['year' => $y, 'month' => $m, 'day' => $d, 'hour' => $h, 'minute' => $min],
        ], $token);
    }

    /** A group with a teacher, a price and one member. @return array{0: int, 1: Student} */
    private function paidGroup(?string $cost = '17.50'): array
    {
        $group = $this->data->group($this->data->teacher());
        $this->data->groupCost($group, $cost);
        $student = $this->data->student();
        $this->data->member($student, $group);

        return [$group, $student];
    }

    private function hide(Student $student): void
    {
        $student->markDeleted();
        $this->em()->flush();
    }

    /** @return list<array<string, mixed>> */
    private function transactions(): array
    {
        return array_map(static fn (array $r): array => [
            'id' => (int) $r['id'], 'type' => $r['type'], 'entity_type' => $r['entity_type'],
            'entity_id' => (int) $r['entity_id'], 'value' => (float) $r['value'],
            'description' => $r['description'], 'attendee_id' => null === $r['attendee_id'] ? null : (int) $r['attendee_id'],
        ], $this->em()->getConnection()->fetchAllAssociative('SELECT * FROM transactions ORDER BY id'));
    }

    /** @return list<array<string, mixed>> */
    private function marks(): array
    {
        return $this->em()->getConnection()->fetchAllAssociative(
            'SELECT id, attendance_id, student_id, status_id, rating, comment, homework_status FROM attendance_students ORDER BY id',
        );
    }

    private function countRows(string $table): int
    {
        return (int) $this->em()->getConnection()->fetchOne("SELECT COUNT(*) FROM $table");
    }

    private function homework(string $token, int $groupId, ?string $text, array $extra = []): array
    {
        return $this->json('POST', '/api/attendances', $extra + [
            'id' => null, 'group_id' => $groupId, 'date' => self::DATE, 'time' => self::TIME, 'home_work' => $text,
        ], $token);
    }

    // ---- GET groups/{id}/attendances/{y}/{m}/{d}/{h}/{min} ----

    public function testLessonShape(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');
        $this->homework($token, $group, 'Read unit 3');
        $this->save($token, $group, $student->getId(), $this->charged, ['rating' => 80, 'comment' => 'ok', 'homework_status' => 'part']);

        self::assertSame([
            'id' => 1, 'home_work' => 'Read unit 3',
            'list' => [[
                'id' => 1, 'student_id' => $student->getId(), 'status_id' => $this->charged,
                'rating' => 80, 'comment' => 'ok', 'homework_status' => 'part',
            ]],
        ], $this->json('GET', "/api/groups/$group/attendances/2026/1/15/18/0", token: $token));
    }

    public function testNothingRecordedGivesAnEmptyLesson(): void
    {
        [$group] = $this->paidGroup();

        $response = $this->json('GET', "/api/groups/$group/attendances/2026/1/15/18/0", token: $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(200);
        self::assertSame(['id' => null, 'home_work' => null, 'list' => []], $response);
    }

    public function testInvalidDateOrTimeIsRefused(): void
    {
        [$group] = $this->paidGroup();
        $token = $this->tokenAs('admin');

        foreach (['2026/2/30/18/0' => 'no such day', '2026/13/1/18/0' => 'month 13', '2026/1/15/25/0' => 'hour 25', '2026/1/15/18/60' => 'minute 60'] as $path => $case) {
            $response = $this->json('GET', "/api/groups/$group/attendances/$path", token: $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
    }

    public function testLessonOfUnknownGroupIs404(): void
    {
        $this->json('GET', '/api/groups/999/attendances/2026/1/15/18/0', token: $this->tokenAs('admin'));
        self::assertResponseStatusCodeSame(404);
    }

    #[DataProvider('roles')]
    public function testLessonFollowsTheGroup(string $role): void
    {
        $scope = $this->data->groupScope();
        [$own, $past, $foreign] = $scope['groups'];
        $token = $this->tokenFor($scope['accounts'][$role]);
        $staff = \in_array($role, self::STAFF, true);

        $this->json('GET', "/api/groups/$own/attendances/2026/1/15/18/0", token: $token);
        self::assertResponseStatusCodeSame(200);
        $this->json('GET', "/api/groups/$past/attendances/2026/1/15/18/0", token: $token);
        self::assertResponseStatusCodeSame($staff || 'student' === $role ? 200 : 404);
        $this->json('GET', "/api/groups/$foreign/attendances/2026/1/15/18/0", token: $token);
        self::assertResponseStatusCodeSame($staff ? 200 : 404);
    }

    #[DataProvider('roles')]
    public function testLessonListIsScopedToTheCaller(string $role): void
    {
        $scope = $this->data->groupScope();
        $own = $scope['groups'][0];
        $student = $scope['accounts']['student'];
        $this->data->attended($student, $own, '2026-01-15', '18:00', $this->charged);
        $this->data->attended($scope['employee'], $own, '2026-01-15', '18:00', $this->charged);

        $list = $this->json('GET', "/api/groups/$own/attendances/2026/1/15/18/0", token: $this->tokenFor($scope['accounts'][$role]))['list'];

        $expected = match ($role) {
            'student' => [$student->getId()],
            'corporate' => [$scope['employee']->getId()],
            default => [$student->getId(), $scope['employee']->getId()],
        };
        $ids = array_column($list, 'student_id');
        sort($ids);
        sort($expected);
        self::assertSame($expected, $ids);
    }

    // ---- POST groups/{id}/attendances: marks ----

    public function testSaveCreatesTheLessonAndTheMark(): void
    {
        [$group, $student] = $this->paidGroup(null);

        $response = $this->save($this->tokenAs('admin'), $group, $student->getId(), $this->absent, ['rating' => '80', 'comment' => 'late', 'homework_status' => 'not_ready']);

        self::assertResponseStatusCodeSame(200);
        self::assertSame(['success' => true], $response);
        self::assertSame(1, $this->countRows('attendance'));
        self::assertEquals([[
            'id' => 1, 'attendance_id' => 1, 'student_id' => $student->getId(), 'status_id' => $this->absent,
            'rating' => 80, 'comment' => 'late', 'homework_status' => 'not_ready',
        ]], $this->marks());
    }

    public function testSaveUpsertsByLessonAndStudentAndIgnoresTheId(): void
    {
        [$group, $student] = $this->paidGroup(null);
        $other = $this->data->student();
        $this->data->member($other, $group);
        $token = $this->tokenAs('admin');
        $this->save($token, $group, $student->getId(), $this->absent);
        $this->save($token, $group, $other->getId(), $this->absent, ['comment' => 'untouched']);

        foreach ([null, 2, 999] as $id) {
            $this->save($token, $group, $student->getId(), $this->absent, ['id' => $id, 'comment' => "id $id"]);
            self::assertResponseStatusCodeSame(200);
        }

        $marks = $this->marks();
        self::assertCount(2, $marks);
        self::assertSame('id 999', $marks[0]['comment']);
        self::assertSame('untouched', $marks[1]['comment'], 'a wrong id never changes another mark');
        self::assertSame(1, $this->countRows('attendance'));
    }

    public function testSaveNeverChangesTheHomeworkOfTheLesson(): void
    {
        [$group, $student] = $this->paidGroup(null);
        $token = $this->tokenAs('admin');
        $this->homework($token, $group, 'Exercise 5');

        $this->save($token, $group, $student->getId(), $this->absent);

        self::assertSame('Exercise 5', $this->json('GET', "/api/groups/$group/attendances/2026/1/15/18/0", token: $token)['home_work']);
    }

    public function testSaveNormalizesEmptyValues(): void
    {
        [$group, $student] = $this->paidGroup(null);
        $token = $this->tokenAs('admin');

        foreach ([null, '', 0] as $status) {
            $this->save($token, $group, $student->getId(), $this->absent);
            $this->save($token, $group, $student->getId(), $status, ['rating' => '', 'comment' => '', 'homework_status' => '']);
            self::assertResponseStatusCodeSame(200);
            self::assertEquals([[
                'id' => 1, 'attendance_id' => 1, 'student_id' => $student->getId(), 'status_id' => null,
                'rating' => null, 'comment' => null, 'homework_status' => null,
            ]], $this->marks(), 'status '.var_export($status, true));
        }
        $this->save($token, $group, $student->getId(), null, ['rating' => null, 'homework_status' => null]);
        self::assertNull($this->marks()[0]['rating']);
        foreach (['0' => 0, '100' => '100'] as $case => $rating) {
            $this->save($token, $group, $student->getId(), null, ['rating' => $rating]);
            self::assertResponseStatusCodeSame(200, "rating $case");
        }
        foreach (['complete', 'part', 'not_ready'] as $homework) {
            $this->save($token, $group, $student->getId(), null, ['homework_status' => $homework]);
            self::assertResponseStatusCodeSame(200, $homework);
        }
    }

    public function testSaveValidation(): void
    {
        [$group, $student] = $this->paidGroup();
        $hidden = $this->data->student();
        $this->data->member($hidden, $group);
        $this->hide($hidden);
        $token = $this->tokenAs('admin');
        $sid = $student->getId();

        foreach ([
            'unknown status' => ['status_id' => 999],
            'rating below 0' => ['rating' => -1],
            'rating above 100' => ['rating' => 101],
            'rating text' => ['rating' => 'abc'],
            'rating fraction' => ['rating' => 50.5],
            'bad homework status' => ['homework_status' => 'done'],
            'not a member' => ['student_id' => $this->data->student()->getId()],
            'hidden member' => ['student_id' => $hidden->getId()],
            'unknown student' => ['student_id' => 999],
            'no student' => ['student_id' => null],
        ] as $case => $override) {
            $response = $this->save($token, $group, $sid, $this->charged, $override);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }

        $time = ['dateTime' => ['year' => 2026, 'month' => 1, 'day' => 15, 'hour' => 18, 'minute' => 0]];
        $attendance = ['attendance' => ['id' => null, 'student_id' => $sid, 'status_id' => null]];
        foreach ([
            'no attendance' => $time,
            'no dateTime' => $attendance,
            'no student_id' => ['attendance' => ['status_id' => null]] + $time,
            'bad day' => $attendance + ['dateTime' => ['year' => 2026, 'month' => 2, 'day' => 30, 'hour' => 18, 'minute' => 0]],
            'empty body' => [],
        ] as $case => $body) {
            $response = $this->json('POST', "/api/groups/$group/attendances", $body, $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }

        self::assertSame(0, $this->countRows('attendance'), 'a refused save stores no lesson');
        self::assertSame(0, $this->countRows('attendance_students'));
        self::assertSame([], $this->transactions());
    }

    public function testStudentWithAMarkCanBeSavedAgainAfterLeavingTheGroup(): void
    {
        [$group] = $this->paidGroup(null);
        $left = $this->data->student();
        $this->data->attended($left, $group);

        $this->save($this->tokenAs('admin'), $group, $left->getId(), $this->absent, ['comment' => 'again']);

        self::assertResponseStatusCodeSame(200);
        self::assertSame('again', $this->marks()[0]['comment']);
        self::assertCount(1, $this->marks());
    }

    public function testSaveToUnknownGroupIs404(): void
    {
        $this->save($this->tokenAs('admin'), 999, 1, null);
        self::assertResponseStatusCodeSame(404);
    }

    #[DataProvider('roles')]
    public function testSaveAccess(string $role): void
    {
        $scope = $this->data->groupScope();
        [$own, $past, $foreign] = $scope['groups'];
        $token = $this->tokenFor($scope['accounts'][$role]);
        $staff = \in_array($role, self::STAFF, true);
        $writes = $staff || 'teacher' === $role;
        $employee = $scope['employee']->getId();
        $member = $this->data->student();
        $this->data->member($member, $past);
        $this->data->member($member, $foreign);

        $this->save($token, $own, $employee, null);
        self::assertResponseStatusCodeSame($writes ? 200 : 403);
        $this->json('POST', "/api/groups/$own/attendances", [], $token);
        self::assertResponseStatusCodeSame($writes ? 400 : 403, 'a read-only caller gets 403 even with an invalid body');

        $this->save($token, $foreign, $member->getId(), null);
        self::assertResponseStatusCodeSame($staff ? 200 : 404);
        $this->json('POST', "/api/groups/$foreign/attendances", [], $token);
        self::assertResponseStatusCodeSame($staff ? 400 : 404, 'an invisible group answers 404 even with an invalid body');

        $this->save($token, $past, $member->getId(), null);
        self::assertResponseStatusCodeSame($staff ? 200 : ('student' === $role ? 403 : 404));
    }

    // ---- billing ----

    public function testChargedStatusCreatesOnePayment(): void
    {
        [$group, $student] = $this->paidGroup();

        $this->save($this->tokenAs('admin'), $group, $student->getId(), $this->charged);

        self::assertSame([[
            'id' => 1, 'type' => 'payment', 'entity_type' => 'student', 'entity_id' => $student->getId(),
            'value' => 17.5, 'description' => 'Оплата занятия', 'attendee_id' => (int) $this->marks()[0]['id'],
        ]], $this->transactions());
    }

    public function testCorporateStudentIsChargedAsAStudent(): void
    {
        $scope = $this->data->groupScope();
        $group = $scope['groups'][0];
        $this->data->groupCost($group, '20');

        $this->save($this->tokenAs('admin'), $group, $scope['employee']->getId(), $this->charged);

        $rows = $this->transactions();
        self::assertCount(1, $rows);
        self::assertSame('student', $rows[0]['entity_type']);
        self::assertSame($scope['employee']->getId(), $rows[0]['entity_id']);
        $corporate = $scope['accounts']['corporate'];
        self::assertEquals(['balance' => -20], $this->json('GET', "/api/transactions/corporate-user/{$corporate->getId()}/balance", token: $this->tokenAs('admin')));
    }

    public function testBalanceReflectsTheCharge(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');
        $this->data->transaction('student', $student->getId(), 'deposit', '100');

        $this->save($token, $group, $student->getId(), $this->charged);

        self::assertSame(['balance' => 82.5], $this->json('GET', "/api/students/{$student->getId()}/balance", token: $token));
    }

    public function testSavingAgainKeepsTheSameTransaction(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');
        $other = $this->data->attendanceStatus('Опоздал', true, true);
        $this->save($token, $group, $student->getId(), $this->charged);
        $before = $this->transactions();

        $this->save($token, $group, $student->getId(), $this->charged);
        $this->save($token, $group, $student->getId(), $other, ['comment' => 'changed', 'rating' => 70]);
        $this->save($token, $group, $student->getId(), $this->charged, ['id' => 999]);

        self::assertSame($before, $this->transactions());
    }

    public function testCostChangeDoesNotChangeAnExistingCharge(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');
        $this->save($token, $group, $student->getId(), $this->charged);

        $this->data->groupCost($group, '30');
        $this->save($token, $group, $student->getId(), $this->charged, ['comment' => 'again']);

        $rows = $this->transactions();
        self::assertCount(1, $rows);
        self::assertSame(1, $rows[0]['id']);
        self::assertSame(17.5, $rows[0]['value']);
    }

    public function testNonChargedOrEmptyStatusRemovesThePayment(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');

        foreach ([$this->absent, null, ''] as $status) {
            $this->save($token, $group, $student->getId(), $this->charged);
            self::assertCount(1, $this->transactions());
            $this->save($token, $group, $student->getId(), $status);
            self::assertSame([], $this->transactions(), 'status '.var_export($status, true));
        }
    }

    public function testReturningToAChargedStatusChargesTheCurrentCost(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');
        $this->save($token, $group, $student->getId(), $this->charged);
        $this->save($token, $group, $student->getId(), $this->absent);

        $this->data->groupCost($group, '25.25');
        $this->save($token, $group, $student->getId(), $this->charged);

        $rows = $this->transactions();
        self::assertCount(1, $rows);
        self::assertSame(25.25, $rows[0]['value']);
    }

    public function testNoChargeWithoutAPrice(): void
    {
        [$group, $student] = $this->paidGroup(null);
        $token = $this->tokenAs('admin');

        $this->save($token, $group, $student->getId(), $this->charged);
        self::assertSame([], $this->transactions());
        $this->data->groupCost($group, '0');
        $this->save($token, $group, $student->getId(), $this->charged);
        self::assertSame([], $this->transactions());

        $this->data->groupCost($group, '12');
        $this->save($token, $group, $student->getId(), $this->charged);
        self::assertSame([], $this->transactions(), 'a price set later does not charge old marks');
    }

    public function testGroupWithACourseIsCharged(): void
    {
        $group = $this->data->group($this->data->teacher(), null, 'work', $this->data->course());
        $this->data->groupCost($group, '40');
        $student = $this->data->student();
        $this->data->member($student, $group);

        $this->save($this->tokenAs('admin'), $group, $student->getId(), $this->charged);

        self::assertSame([40.0], array_column($this->transactions(), 'value'));
    }

    public function testStudentsAndLessonsAreChargedSeparately(): void
    {
        [$group, $first] = $this->paidGroup();
        $second = $this->data->student();
        $this->data->member($second, $group);
        $token = $this->tokenAs('admin');

        $this->save($token, $group, $first->getId(), $this->charged);
        $this->save($token, $group, $second->getId(), $this->charged);
        $this->save($token, $group, $first->getId(), $this->charged, when: '2026-1-16 18:00');
        $this->save($token, $group, $first->getId(), $this->charged, when: '2026-1-16 19:00');

        $rows = $this->transactions();
        self::assertCount(4, $rows);
        self::assertCount(4, array_unique(array_column($rows, 'attendee_id')));
        $this->save($token, $group, $first->getId(), $this->absent, when: '2026-1-16 18:00');
        self::assertCount(3, $this->transactions(), 'removing one charge leaves the others');
    }

    public function testManualTransactionsAreNeverTouched(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');
        $this->data->transaction('student', $student->getId(), 'deposit', '100');
        $this->data->transaction('student', $student->getId(), 'payment', '17.50', description: 'Manual');

        $this->save($token, $group, $student->getId(), $this->charged);
        $this->save($token, $group, $student->getId(), $this->absent);
        $this->save($token, $group, $student->getId(), null);

        self::assertSame([1, 2], array_column($this->transactions(), 'id'));
    }

    public function testRefusedSaveCharges(): void
    {
        [$group] = $this->paidGroup();

        $this->save($this->tokenAs('admin'), $group, $this->data->student()->getId(), $this->charged);

        self::assertResponseStatusCodeSame(400);
        self::assertSame([], $this->transactions());
    }

    public function testAChargeDeletedByHandStaysDeleted(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');
        $this->save($token, $group, $student->getId(), $this->charged);
        $this->json('DELETE', '/api/transactions/'.$this->transactions()[0]['id'], token: $token);
        self::assertSame([], $this->transactions());
        self::assertCount(1, $this->marks(), 'the mark stays');

        $this->save($token, $group, $student->getId(), $this->charged, ['comment' => 'again']);
        self::assertSame([], $this->transactions());
    }

    public function testAnOldUnpaidMarkStaysUnpaid(): void
    {
        [$group, $student] = $this->paidGroup();
        $alsoCharged = $this->data->attendanceStatus('Опоздал', true, true);
        $this->data->attended($student, $group, statusId: $this->charged);
        $token = $this->tokenAs('admin');

        $this->save($token, $group, $student->getId(), $this->charged, ['comment' => 'edited']);
        $this->save($token, $group, $student->getId(), $alsoCharged);
        self::assertSame([], $this->transactions());

        $this->save($token, $group, $student->getId(), $this->absent);
        $this->save($token, $group, $student->getId(), $this->charged);
        self::assertCount(1, $this->transactions(), 'changing the status to a charged one charges');
    }

    public function testAStudentWhoLeftIsChargedWhenTheMarkIsCorrected(): void
    {
        [$group] = $this->paidGroup();
        $left = $this->data->student();
        $this->data->attended($left, $group, statusId: $this->absent);

        $this->save($this->tokenAs('admin'), $group, $left->getId(), $this->charged);

        self::assertResponseStatusCodeSame(200);
        self::assertSame([$left->getId()], array_column($this->transactions(), 'entity_id'));
    }

    public function testAHiddenStudentIsNotCharged(): void
    {
        [$group, $student] = $this->paidGroup();
        $this->data->attended($student, $group, statusId: $this->absent);
        $this->hide($student);

        $this->save($this->tokenAs('admin'), $group, $student->getId(), $this->charged);

        self::assertResponseStatusCodeSame(400);
        self::assertSame([], $this->transactions());
        self::assertEquals($this->absent, $this->marks()[0]['status_id']);
    }

    public function testAFailedChargeKeepsTheOldMark(): void
    {
        [$group, $student] = $this->paidGroup('100000000');
        $this->data->attended($student, $group, statusId: $this->absent);

        $this->save($this->tokenAs('admin'), $group, $student->getId(), $this->charged, ['comment' => 'new']);

        self::assertResponseStatusCodeSame(500);
        self::assertSame([], $this->transactions());
        self::assertEquals($this->absent, $this->marks()[0]['status_id']);
        self::assertNull($this->marks()[0]['comment']);
    }

    public function testTooLargeIdsAreRefused(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');

        $this->save($token, $group, 3000000000, $this->charged);
        self::assertResponseStatusCodeSame(400);
        $this->save($token, $group, $student->getId(), '3000000000');
        self::assertResponseStatusCodeSame(400);
    }

    public function testDatabaseRefusesASecondTransactionForTheSameMark(): void
    {
        [$group, $student] = $this->paidGroup();
        $this->save($this->tokenAs('admin'), $group, $student->getId(), $this->charged);
        $markId = (int) $this->marks()[0]['id'];

        $this->expectException(UniqueConstraintViolationException::class);
        $this->em()->getConnection()->executeStatement(
            "INSERT INTO transactions (type, entity_type, entity_id, value, date_create, attendee_id) VALUES ('payment', 'student', ?, 1, NOW(), ?)",
            [$student->getId(), $markId],
        );
    }

    // ---- POST attendances: homework ----

    public function testHomeworkUpsertsByGroupDateAndTimeAndIgnoresTheId(): void
    {
        [$group] = $this->paidGroup();
        $token = $this->tokenAs('admin');

        self::assertSame(['success' => true], $this->homework($token, $group, 'First'));
        $this->homework($token, $group, 'Second', ['id' => 999]);
        $this->homework($token, $group, 'Third', ['id' => 1]);

        self::assertSame(1, $this->countRows('attendance'));
        self::assertSame('Third', $this->json('GET', "/api/groups/$group/attendances/2026/1/15/18/0", token: $token)['home_work']);
        $this->homework($token, $group, '');
        self::assertNull($this->json('GET', "/api/groups/$group/attendances/2026/1/15/18/0", token: $token)['home_work']);
    }

    public function testHomeworkKeepsMarksAndCharges(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');
        $this->save($token, $group, $student->getId(), $this->charged, ['comment' => 'kept']);
        $marks = $this->marks();
        $rows = $this->transactions();

        $this->homework($token, $group, 'Homework');

        self::assertSame($marks, $this->marks());
        self::assertSame($rows, $this->transactions());
    }

    public function testHomeworkValidation(): void
    {
        [$group] = $this->paidGroup();
        $token = $this->tokenAs('admin');

        foreach ([
            'no group_id' => ['group_id' => null],
            'no date' => ['date' => null],
            'no time' => ['time' => null],
            'bad date' => ['date' => ['year' => 2026, 'month' => 2, 'day' => 30]],
            'bad time' => ['time' => ['hour' => 25, 'minute' => 0]],
        ] as $case => $override) {
            $response = $this->homework($token, $group, 'x', $override);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
        $this->homework($token, 999, 'x');
        self::assertResponseStatusCodeSame(404);
        self::assertSame(0, $this->countRows('attendance'));
    }

    #[DataProvider('roles')]
    public function testHomeworkAccess(string $role): void
    {
        $scope = $this->data->groupScope();
        [$own, , $foreign] = $scope['groups'];
        $token = $this->tokenFor($scope['accounts'][$role]);
        $staff = \in_array($role, self::STAFF, true);

        $this->homework($token, $own, 'x');
        self::assertResponseStatusCodeSame($staff || 'teacher' === $role ? 200 : 403);
        $this->homework($token, $foreign, 'x');
        self::assertResponseStatusCodeSame($staff ? 200 : ('teacher' === $role ? 404 : 403));
    }

    // ---- GET teachers/{id}/attendances ----

    public function testTeacherLessonsAreNewestFirst(): void
    {
        $scope = $this->data->groupScope();
        [$own, , $foreign] = $scope['groups'];
        $teacher = $scope['accounts']['teacher'];
        $student = $scope['accounts']['student'];
        $this->data->attended($student, $own, '2026-01-10', '18:00');
        $this->data->attended($student, $own, '2026-01-15', '18:00');
        $this->data->attended($student, $own, '2026-01-15', '09:00');
        $this->data->attended($student, $foreign, '2026-02-01', '18:00');
        $this->em()->getConnection()->executeStatement("UPDATE attendance SET home_work = 'Unit 2' WHERE id = 3");

        $list = $this->json('GET', "/api/teachers/{$teacher->getId()}/attendances", token: $this->tokenAs('admin'));

        // Id 1 is the lesson of the past group from groupScope().
        self::assertSame([3, 4, 2], array_column($list, 'id'));
        self::assertSame([
            'id' => 3, 'group_id' => $own, 'date' => self::DATE, 'time' => self::TIME, 'home_work' => 'Unit 2',
        ], $list[0]);
        self::assertNull($list[1]['home_work']);
    }

    #[DataProvider('roles')]
    public function testTeacherLessonsAccess(string $role): void
    {
        $scope = $this->data->groupScope();
        $this->data->attended($scope['accounts']['student'], $scope['groups'][0]);
        $token = $this->tokenFor($scope['accounts'][$role]);
        $staff = \in_array($role, self::STAFF, true);

        $this->json('GET', "/api/teachers/{$scope['accounts']['teacher']->getId()}/attendances", token: $token);
        self::assertResponseStatusCodeSame($staff || 'teacher' === $role ? 200 : 404);
        $this->json('GET', "/api/teachers/{$scope['otherTeacher']->getId()}/attendances", token: $token);
        self::assertResponseStatusCodeSame($staff ? 200 : 404);
        $this->json('GET', '/api/teachers/999/attendances', token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    // ---- GET students/{id}/attendances ----

    public function testStudentLessonsShapeAndOrder(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenAs('admin');
        $this->save($token, $group, $student->getId(), $this->charged, ['rating' => 90, 'comment' => 'good', 'homework_status' => 'complete'], '2026-1-10 18:00');
        $this->save($token, $group, $student->getId(), $this->absent, when: '2026-1-15 18:00');
        $this->homework($token, $group, 'Unit 2');

        $list = $this->json('GET', "/api/students/{$student->getId()}/attendances", token: $token);

        self::assertSame([2, 1], array_column($list, 'id'));
        self::assertEquals([
            'id' => 2, 'group_id' => $group, 'date' => self::DATE, 'time' => self::TIME, 'home_work' => 'Unit 2',
            'status_id' => $this->absent, 'rating' => null, 'comment' => null, 'homework_status' => null, 'cost' => 0,
        ], $list[0]);
        self::assertSame(
            ['id', 'group_id', 'date', 'time', 'home_work', 'status_id', 'rating', 'comment', 'homework_status', 'cost'],
            array_keys($list[1]),
        );
        self::assertEquals(17.5, $list[1]['cost']);
        self::assertEquals(0, $list[0]['cost']);
    }

    #[DataProvider('roles')]
    public function testStudentLessonsAreLimitedToVisibleGroups(string $role): void
    {
        $scope = $this->data->groupScope();
        [$own, $past, $foreign] = $scope['groups'];
        $subject = 'student' === $role ? $scope['accounts']['student'] : $scope['employee'];
        foreach ([$own, $past, $foreign] as $i => $group) {
            $this->data->attended($subject, $group, '2026-01-1'.$i);
        }

        $list = $this->json('GET', "/api/students/{$subject->getId()}/attendances", token: $this->tokenFor($scope['accounts'][$role]));

        self::assertResponseStatusCodeSame(200);
        $seen = array_values(array_unique(array_column($list, 'group_id')));
        sort($seen);
        $expected = match ($role) {
            'admin', 'manager', 'student' => [$own, $past, $foreign],
            default => [$own],
        };
        sort($expected);
        self::assertSame($expected, $seen);
    }

    #[DataProvider('roles')]
    public function testStudentLessonsAccessFollowsTheStudentCard(string $role): void
    {
        $scope = $this->data->groupScope();
        $stranger = $this->data->student();
        $this->data->member($stranger, $scope['groups'][2]);
        $token = $this->tokenFor($scope['accounts'][$role]);
        $staff = \in_array($role, self::STAFF, true);

        $this->json('GET', "/api/students/{$scope['accounts']['student']->getId()}/attendances", token: $token);
        self::assertResponseStatusCodeSame(match ($role) {
            'corporate' => 404,
            default => 200,
        });
        $this->json('GET', "/api/students/{$stranger->getId()}/attendances", token: $token);
        self::assertResponseStatusCodeSame($staff || 'teacher' === $role ? 200 : 404);
        $this->json('GET', '/api/students/999/attendances', token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    // ---- GET groups/{id}/statistic ----

    public function testStatisticOfTheLastMonth(): void
    {
        $group = $this->data->group($this->data->teacher());
        $a = $this->data->student();
        $b = $this->data->student();
        $c = $this->data->student();
        $hidden = $this->data->student();
        $left = $this->data->student();
        foreach ([[$a, 'A'], [$b, 'B'], [$c, 'C'], [$hidden, 'D'], [$left, 'E']] as [$student, $name]) {
            $student->setName($name);
        }
        $this->em()->flush();
        foreach ([$a, $b, $c, $hidden] as $student) {
            $this->data->member($student, $group);
        }
        $this->hide($hidden);
        $token = $this->tokenAs('admin');

        $today = new \DateTimeImmutable('today');
        $when = static fn (string $modify): string => $today->modify($modify)->format('Y-n-j').' 18:00';
        $this->save($token, $group, $a->getId(), $this->charged, ['rating' => 90], $when('today'));
        $this->save($token, $group, $a->getId(), $this->charged, ['rating' => 70], $when('-10 days'));
        $this->save($token, $group, $a->getId(), $this->absent, ['rating' => 85], $when('-30 days'));
        $this->save($token, $group, $a->getId(), $this->charged, ['rating' => 0], $when('-31 days'));
        $this->save($token, $group, $a->getId(), $this->charged, ['rating' => 0], $when('+1 day'));
        $this->save($token, $group, $b->getId(), $this->absent, [], $when('-10 days'));
        $this->data->attended($hidden, $group, $today->format('Y-m-d'), '18:00', $this->charged);
        $this->data->attended($left, $group, $today->format('Y-m-d'), '18:00', $this->charged);
        $other = $this->data->group($this->data->teacher());
        $this->data->member($a, $other);
        $this->save($token, $other, $a->getId(), $this->charged, ['rating' => 10], $when('today'));

        $response = $this->json('GET', "/api/groups/$group/statistic", token: $token);

        self::assertSame([
            ['student_id' => $a->getId(), 'rating' => 82, 'visited_lesson' => 2, 'total_lesson' => 3],
            ['student_id' => $b->getId(), 'rating' => null, 'visited_lesson' => 0, 'total_lesson' => 3],
            ['student_id' => $c->getId(), 'rating' => null, 'visited_lesson' => 0, 'total_lesson' => 3],
        ], $response);
    }

    #[DataProvider('roles')]
    public function testStatisticAccess(string $role): void
    {
        $scope = $this->data->groupScope();
        [$own, , $foreign] = $scope['groups'];
        $token = $this->tokenFor($scope['accounts'][$role]);
        $staff = \in_array($role, self::STAFF, true);

        $list = $this->json('GET', "/api/groups/$own/statistic", token: $token);
        self::assertResponseStatusCodeSame(200);
        $ids = array_column($list, 'student_id');
        sort($ids);
        $expected = match ($role) {
            'student' => [$scope['accounts']['student']->getId()],
            'corporate' => [$scope['employee']->getId()],
            default => [$scope['accounts']['student']->getId(), $scope['employee']->getId()],
        };
        sort($expected);
        self::assertSame($expected, $ids);

        $this->json('GET', "/api/groups/$foreign/statistic", token: $token);
        self::assertResponseStatusCodeSame($staff ? 200 : 404);
        $this->json('GET', '/api/groups/999/statistic', token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    // ---- hidden accounts ----

    public function testHiddenStudentTokenIsRefusedEverywhere(): void
    {
        [$group, $student] = $this->paidGroup();
        $token = $this->tokenFor($student);
        $this->hide($student);
        $id = $student->getId();

        foreach ([
            ['GET', "/api/groups/$group/attendances/2026/1/15/18/0"],
            ['POST', "/api/groups/$group/attendances"],
            ['POST', '/api/attendances'],
            ['GET', "/api/students/$id/attendances"],
            ['GET', "/api/groups/$group/statistic"],
        ] as [$method, $uri]) {
            $this->json($method, $uri, 'GET' === $method ? null : [], $token);
            self::assertResponseStatusCodeSame(401, "$method $uri");
        }
    }
}
