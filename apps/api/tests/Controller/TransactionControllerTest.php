<?php

namespace App\Tests\Controller;

use App\Enum\StaffRole;
use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class TransactionControllerTest extends DatabaseTestCase
{
    private const STAFF = ['admin', 'manager'];

    private function hide(object $record): void
    {
        $record->markDeleted();
        $this->em()->flush();
    }

    private function body(array $override = []): array
    {
        return $override + ['type' => 'deposit', 'value' => 100, 'description' => 'Cash'];
    }

    // ---- student: reading

    #[DataProvider('roles')]
    public function testStudentHistoryAndBalanceAreScoped(string $role): void
    {
        $scope = $this->data->groupScope();
        $student = $scope['accounts']['student'];
        $this->data->transaction('student', $student->getId(), 'deposit', '50');
        $token = $this->tokenFor($scope['accounts'][$role]);
        $expected = match ($role) {
            'admin', 'manager', 'student' => 200,
            default => 403,
        };

        $this->json('GET', '/api/transactions/student/'.$student->getId(), token: $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('GET', "/api/students/{$student->getId()}/balance", token: $token);
        self::assertResponseStatusCodeSame($expected);
    }

    public function testCorporateAndTeacherCannotReadEmployeeTransactions(): void
    {
        $scope = $this->data->groupScope();
        $uri = '/api/transactions/student/'.$scope['employee']->getId();

        foreach (['corporate', 'teacher'] as $role) {
            $this->json('GET', $uri, token: $this->tokenFor($scope['accounts'][$role]));
            self::assertResponseStatusCodeSame(403, $role);
            $this->json('GET', "/api/students/{$scope['employee']->getId()}/balance", token: $this->tokenFor($scope['accounts'][$role]));
            self::assertResponseStatusCodeSame(403, $role.' balance');
        }
    }

    public function testStudentCannotSeeAnotherStudent(): void
    {
        $own = $this->data->student();
        $other = $this->data->student();
        $token = $this->tokenFor($own);

        $this->json('GET', '/api/transactions/student/'.$other->getId(), token: $token);
        self::assertResponseStatusCodeSame(404);
        $this->json('GET', "/api/students/{$other->getId()}/balance", token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    public function testUnknownAndHiddenStudentsAre404(): void
    {
        $hidden = $this->data->student();
        $this->hide($hidden);
        $token = $this->tokenAs('admin');

        foreach ([999, $hidden->getId()] as $id) {
            $this->json('GET', "/api/transactions/student/$id", token: $token);
            self::assertResponseStatusCodeSame(404, "list $id");
            $this->json('GET', "/api/students/$id/balance", token: $token);
            self::assertResponseStatusCodeSame(404, "balance $id");
            $this->json('POST', "/api/transactions/student/$id", $this->body(), $token);
            self::assertResponseStatusCodeSame(404, "post $id");
        }
    }

    public function testHiddenStudentOwnTokenIs401(): void
    {
        $student = $this->data->student();
        $token = $this->tokenFor($student);
        $this->hide($student);

        $this->json('GET', '/api/transactions/student/'.$student->getId(), token: $token);
        self::assertResponseStatusCodeSame(401);
        $this->json('GET', "/api/students/{$student->getId()}/balance", token: $token);
        self::assertResponseStatusCodeSame(401);
    }

    public function testStudentListShapeOrderAndIsolation(): void
    {
        $student = $this->data->student();
        $id = $student->getId();
        $other = $this->data->student();
        $admin = $this->data->user();
        self::assertSame($id, $admin->getId(), 'a user with the same numeric id');

        $old = $this->data->transaction('student', $id, 'deposit', '100.5', '2026-01-10 09:05:00', 'Cash');
        $sameA = $this->data->transaction('student', $id, 'payment', '30', '2026-02-01 12:00:00');
        $sameB = $this->data->transaction('student', $id, 'withdrawal', '5', '2026-02-01 12:00:00');
        $this->data->transaction('user', $id, 'deposit', '999');
        $this->data->transaction('student', $other->getId(), 'deposit', '999');

        $list = $this->json('GET', "/api/transactions/student/$id", token: $this->tokenFor($admin));

        self::assertResponseStatusCodeSame(200);
        self::assertSame([$sameB, $sameA, $old], array_column($list, 'id'));
        self::assertSame([
            'id' => $old, 'type' => 'deposit', 'entity_type' => 'student', 'entity_id' => $id, 'value' => 100.5,
            'date_create' => ['year' => 2026, 'month' => 1, 'day' => 10, 'hour' => 9, 'minute' => 5],
            'description' => 'Cash',
        ], $list[2]);
        self::assertNull($list[0]['description']);
        self::assertEquals(5, $list[0]['value']);
    }

    public function testStudentBalanceIsExactAndMayBeNegative(): void
    {
        $student = $this->data->student();
        $id = $student->getId();
        $token = $this->tokenAs('manager');

        $balance = $this->json('GET', "/api/students/$id/balance", token: $token);
        self::assertEquals(0, $balance['balance']);

        $this->data->transaction('student', $id, 'deposit', '100.10');
        $this->data->transaction('student', $id, 'payment', '30.05');
        self::assertSame(['balance' => 70.05], $this->json('GET', "/api/students/$id/balance", token: $token));

        $this->data->transaction('student', $id, 'withdrawal', '100');
        self::assertSame(['balance' => -29.95], $this->json('GET', "/api/students/$id/balance", token: $token));
    }

    // ---- student: creating

    #[DataProvider('roles')]
    public function testOnlyStaffAddsStudentTransactions(string $role): void
    {
        $student = $this->data->student();
        $uri = '/api/transactions/student/'.$student->getId();
        $expected = \in_array($role, self::STAFF, true) ? 200 : 403;

        $response = $this->json('POST', $uri, $this->body(), $this->tokenAs($role));
        self::assertResponseStatusCodeSame($expected);
        if (200 === $expected) {
            self::assertSame(['success' => true, 'id' => 1], $response);
        }
    }

    public function testCreateStoresServerSideFieldsAndIgnoresUnknownKeys(): void
    {
        $student = $this->data->student();
        $other = $this->data->student();
        $token = $this->tokenAs('admin');

        $created = $this->json('POST', '/api/transactions/student/'.$student->getId(), $this->body([
            'entity_type' => 'user', 'entity_id' => $other->getId(), 'date_create' => ['year' => 2000, 'month' => 1, 'day' => 1, 'hour' => 0, 'minute' => 0],
            'id' => 77, 'unknown' => 'x', 'value' => '12,50', 'type' => 'payment',
        ]), $token);
        self::assertSame(['success' => true, 'id' => 1], $created);

        $list = $this->json('GET', '/api/transactions/student/'.$student->getId(), token: $token);
        self::assertCount(1, $list);
        $row = $list[0];
        self::assertSame(1, $row['id']);
        self::assertSame('student', $row['entity_type']);
        self::assertSame($student->getId(), $row['entity_id']);
        self::assertSame('payment', $row['type']);
        self::assertSame(12.5, $row['value']);
        self::assertSame('Cash', $row['description']);
        $now = new \DateTimeImmutable();
        self::assertSame((int) $now->format('Y'), $row['date_create']['year']);
        self::assertSame((int) $now->format('n'), $row['date_create']['month']);
        self::assertSame((int) $now->format('j'), $row['date_create']['day']);
        self::assertSame([], $this->json('GET', '/api/transactions/student/'.$other->getId(), token: $token));
    }

    public function testValueAndDescriptionForms(): void
    {
        $student = $this->data->student();
        $uri = '/api/transactions/student/'.$student->getId();
        $token = $this->tokenAs('admin');

        foreach ([500, '500', '12,50', 12.5] as $value) {
            $this->json('POST', $uri, $this->body(['value' => $value]), $token);
            self::assertResponseStatusCodeSame(200, (string) $value);
        }
        foreach ([null, ''] as $description) {
            $this->json('POST', $uri, $this->body(['description' => $description]), $token);
            self::assertResponseStatusCodeSame(200);
        }

        $list = $this->json('GET', $uri, token: $token);
        self::assertEqualsCanonicalizing([500, 500, 12.5, 12.5, 100, 100], array_column($list, 'value'));
        self::assertSame([null, null], array_slice(array_column($list, 'description'), 0, 2));
    }

    public function testCreateValidation(): void
    {
        $student = $this->data->student();
        $uri = '/api/transactions/student/'.$student->getId();
        $token = $this->tokenAs('admin');

        foreach ([
            'no value' => ['type' => 'deposit'],
            'null value' => $this->body(['value' => null]),
            'empty value' => $this->body(['value' => '']),
            'zero' => $this->body(['value' => 0]),
            'zero string' => $this->body(['value' => '0']),
            'negative' => $this->body(['value' => -5]),
            'text' => $this->body(['value' => 'abc']),
            'too precise' => $this->body(['value' => '0.001']),
            'too large' => $this->body(['value' => 100000000]),
            'no type' => ['value' => 10],
            'null type' => $this->body(['type' => null]),
            'empty type' => $this->body(['type' => '']),
            'unknown type' => $this->body(['type' => 'refund']),
            'long description' => $this->body(['description' => str_repeat('a', 256)]),
        ] as $case => $body) {
            $response = $this->json('POST', $uri, $body, $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
        self::assertSame([], $this->json('GET', $uri, token: $token));
    }

    public function testAccessIsCheckedBeforeTheBody(): void
    {
        $student = $this->data->student();

        $this->json('POST', '/api/transactions/student/'.$student->getId(), ['type' => 'nope', 'value' => -1], $this->tokenAs('teacher'));
        self::assertResponseStatusCodeSame(403);
    }

    // ---- corporate user

    #[DataProvider('roles')]
    public function testCorporateUserHistoryAndBalanceAreScoped(string $role): void
    {
        $scope = $this->data->groupScope();
        $corporate = $scope['accounts']['corporate'];
        $this->data->transaction('user', $corporate->getId(), 'deposit', '50');
        $token = $this->tokenFor($scope['accounts'][$role]);
        $expected = \in_array($role, ['admin', 'manager', 'corporate'], true) ? 200 : 404;

        $this->json('GET', '/api/transactions/corporate-user/'.$corporate->getId(), token: $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('GET', "/api/transactions/corporate-user/{$corporate->getId()}/balance", token: $token);
        self::assertResponseStatusCodeSame($expected);
    }

    public function testAnotherCorporateUserIs404(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $other = $this->data->user(StaffRole::Corporate);

        $this->json('GET', '/api/transactions/corporate-user/'.$corporate->getId(), token: $this->tokenFor($other));
        self::assertResponseStatusCodeSame(404);
        $this->json('GET', "/api/transactions/corporate-user/{$corporate->getId()}/balance", token: $this->tokenFor($other));
        self::assertResponseStatusCodeSame(404);
    }

    public function testTeacherOrStudentWithTheSameNumericIdIs404(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $teacher = $this->data->teacher();
        $student = $this->data->student();
        self::assertSame($corporate->getId(), $teacher->getId());
        self::assertSame($corporate->getId(), $student->getId());

        foreach ([$teacher, $student] as $account) {
            $this->json('GET', '/api/transactions/corporate-user/'.$corporate->getId(), token: $this->tokenFor($account));
            self::assertResponseStatusCodeSame(404);
        }
    }

    public function testNonCorporateOrUnknownUserIs404ForAdmin(): void
    {
        $manager = $this->data->user(StaffRole::Manager);
        $token = $this->tokenAs('admin');

        foreach ([$manager->getId(), 999] as $id) {
            $this->json('GET', "/api/transactions/corporate-user/$id", token: $token);
            self::assertResponseStatusCodeSame(404);
            $this->json('GET', "/api/transactions/corporate-user/$id/balance", token: $token);
            self::assertResponseStatusCodeSame(404);
            $this->json('POST', "/api/transactions/user/$id", $this->body(), $token);
            self::assertResponseStatusCodeSame(404);
        }
    }

    public function testCorporateHistoryIncludesEmployeesIncludingHidden(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $employee = $this->data->student(corporateManager: $corporate);
        $hiddenEmployee = $this->data->student(corporateManager: $corporate);
        $stranger = $this->data->student();
        $this->hide($hiddenEmployee);

        $own = $this->data->transaction('user', $corporate->getId(), 'deposit', '1000', '2026-01-01 10:00:00', 'Top up');
        $a = $this->data->transaction('student', $employee->getId(), 'payment', '100', '2026-01-02 10:00:00');
        $b = $this->data->transaction('student', $hiddenEmployee->getId(), 'payment', '50', '2026-01-03 10:00:00');
        $this->data->transaction('student', $stranger->getId(), 'payment', '70');
        $this->data->transaction('user', $this->data->user(StaffRole::Corporate)->getId(), 'deposit', '70');

        $list = $this->json('GET', '/api/transactions/corporate-user/'.$corporate->getId(), token: $this->tokenFor($corporate));

        self::assertResponseStatusCodeSame(200);
        self::assertSame([$b, $a, $own], array_column($list, 'id'));
        self::assertEquals([
            'id' => $own, 'type' => 'deposit', 'entity_type' => 'user', 'entity_id' => $corporate->getId(), 'value' => 1000,
            'date_create' => ['year' => 2026, 'month' => 1, 'day' => 1, 'hour' => 10, 'minute' => 0],
            'description' => 'Top up',
        ], $list[2]);
        self::assertSame(['id', 'type', 'entity_type', 'entity_id', 'value', 'date_create', 'description'], array_keys($list[2]));
    }

    public function testCorporateBalanceCountsOnlyEmployeePayments(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $employee = $this->data->student(corporateManager: $corporate);
        $hiddenEmployee = $this->data->student(corporateManager: $corporate);
        $this->hide($hiddenEmployee);
        $uri = "/api/transactions/corporate-user/{$corporate->getId()}/balance";
        $token = $this->tokenFor($corporate);

        self::assertEquals(0, $this->json('GET', $uri, token: $token)['balance']);

        $this->data->transaction('user', $corporate->getId(), 'deposit', '1000.10');
        $this->data->transaction('user', $corporate->getId(), 'payment', '100');
        $this->data->transaction('user', $corporate->getId(), 'withdrawal', '200');
        $this->data->transaction('student', $employee->getId(), 'payment', '50.05');
        $this->data->transaction('student', $hiddenEmployee->getId(), 'payment', '50');
        $this->data->transaction('student', $employee->getId(), 'deposit', '5000');
        $this->data->transaction('student', $employee->getId(), 'withdrawal', '5000');

        self::assertSame(['balance' => 600.05], $this->json('GET', $uri, token: $token));
    }

    #[DataProvider('roles')]
    public function testOnlyStaffAddsUserTransactions(string $role): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $expected = \in_array($role, self::STAFF, true) ? 200 : 403;

        $this->json('POST', '/api/transactions/user/'.$corporate->getId(), $this->body(), $this->tokenAs($role));
        self::assertResponseStatusCodeSame($expected);
    }

    public function testUserTransactionIsStoredAsUser(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $token = $this->tokenAs('manager');

        $created = $this->json('POST', '/api/transactions/user/'.$corporate->getId(), $this->body(['value' => '20,5', 'entity_type' => 'student']), $token);
        self::assertSame(['success' => true, 'id' => 1], $created);

        $list = $this->json('GET', '/api/transactions/corporate-user/'.$corporate->getId(), token: $token);
        self::assertSame('user', $list[0]['entity_type']);
        self::assertSame($corporate->getId(), $list[0]['entity_id']);
        self::assertSame(20.5, $list[0]['value']);
    }

    public function testUserTransactionValidation(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $uri = '/api/transactions/user/'.$corporate->getId();
        $token = $this->tokenAs('admin');

        foreach ([
            'no value' => ['type' => 'deposit'],
            'zero' => $this->body(['value' => '0']),
            'negative' => $this->body(['value' => -1]),
            'text' => $this->body(['value' => 'abc']),
            'unknown type' => $this->body(['type' => 'refund']),
            'long description' => $this->body(['description' => str_repeat('a', 256)]),
        ] as $case => $body) {
            $response = $this->json('POST', $uri, $body, $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
    }

    // ---- delete

    #[DataProvider('roles')]
    public function testOnlyStaffDeletesTransactions(string $role): void
    {
        $student = $this->data->student();
        $id = $this->data->transaction('student', $student->getId(), 'deposit', '10');
        $expected = \in_array($role, self::STAFF, true) ? 200 : 403;

        $this->json('DELETE', "/api/transactions/$id", token: $this->tokenAs($role));
        self::assertResponseStatusCodeSame($expected);
    }

    public function testDeleteRemovesTheRowAndChangesTheBalance(): void
    {
        $student = $this->data->student();
        $sid = $student->getId();
        $this->data->transaction('student', $sid, 'deposit', '100');
        $payment = $this->data->transaction('student', $sid, 'payment', '30');
        $token = $this->tokenAs('admin');

        self::assertEquals(70, $this->json('GET', "/api/students/$sid/balance", token: $token)['balance']);

        $this->json('DELETE', "/api/transactions/$payment", token: $token);
        self::assertResponseStatusCodeSame(200);
        self::assertEquals(100, $this->json('GET', "/api/students/$sid/balance", token: $token)['balance']);
        self::assertCount(1, $this->json('GET', "/api/transactions/student/$sid", token: $token));

        $this->json('DELETE', "/api/transactions/$payment", token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    public function testDeleteOfUnknownTransactionIs404(): void
    {
        $response = $this->json('DELETE', '/api/transactions/999', token: $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(404);
        self::assertArrayHasKey('error', $response);
    }
}
