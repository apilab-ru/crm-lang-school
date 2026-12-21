<?php

namespace App\Tests\Controller;

use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class GroupControllerTest extends DatabaseTestCase
{
    private const VISIBLE = [
        'admin' => [1, 2, 3], 'manager' => [1, 2, 3], 'teacher' => [1], 'student' => [1, 2], 'corporate' => [1],
    ];

    private function form(int $langId, int $teacherId, array $override = []): array
    {
        return $override + [
            'name' => 'Английский A1', 'status' => 'recruiting', 'level_id' => null, 'lang_id' => (string) $langId,
            'teacher_id' => $teacherId, 'course_id' => null, 'cost' => '15,50',
            'date_start' => ['year' => 2026, 'month' => 9, 'day' => 1], 'date_end' => ['year' => 2027, 'month' => 5, 'day' => 31],
            'note' => ' ', 'address' => 'ул. Ленина, 1', 'type_visit' => 'evening', 'id' => 99,
        ];
    }

    #[DataProvider('roles')]
    public function testListAndCardAreScoped(string $role): void
    {
        $scope = $this->data->groupScope();
        $token = $this->tokenFor($scope['accounts'][$role]);

        $list = $this->json('GET', '/api/groups', token: $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame(self::VISIBLE[$role], array_column($list, 'id'));

        foreach ([1, 2, 3] as $id) {
            $this->json('GET', '/api/groups/'.$id, token: $token);
            self::assertResponseStatusCodeSame(\in_array($id, self::VISIBLE[$role], true) ? 200 : 404, "group $id");
        }
    }

    public function testCorporateManagerFilterOnlyNarrows(): void
    {
        $scope = $this->data->groupScope();
        $corporateId = $scope['accounts']['corporate']->getId();

        $list = $this->json('GET', '/api/groups?corporate_manager='.$corporateId, token: $this->tokenFor($scope['accounts']['admin']));
        self::assertSame([1], array_column($list, 'id'));

        $other = $this->data->user(\App\Enum\StaffRole::Corporate);
        $list = $this->json('GET', '/api/groups?corporate_manager='.$corporateId, token: $this->tokenFor($other));
        self::assertSame([], $list, 'another corporate user sees nothing of these groups');
    }

    #[DataProvider('roles')]
    public function testOnlyStaffWritesGroups(string $role): void
    {
        $teacher = $this->data->teacher();
        $lang = $this->data->lang();
        $groupId = $this->data->group($teacher, $lang);
        $token = $this->tokenAs($role);
        $expected = \in_array($role, ['admin', 'manager'], true) ? 200 : 403;

        $this->json('POST', '/api/groups', $this->form((int) $lang->getId(), (int) $teacher->getId()), $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('PATCH', "/api/groups/$groupId/status/archive", token: $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('PATCH', "/api/groups/$groupId", $this->form((int) $lang->getId(), (int) $teacher->getId()), $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('DELETE', "/api/groups/$groupId", token: $token);
        self::assertResponseStatusCodeSame($expected);
    }

    public function testCreateAndReadBack(): void
    {
        $teacher = $this->data->teacher();
        $course = $this->data->course();
        $lang = $course->getLang();
        $token = $this->tokenAs('admin');

        $created = $this->json('POST', '/api/groups', $this->form((int) $lang->getId(), (int) $teacher->getId(), ['course_id' => $course->getId()]), $token);
        self::assertSame(['success' => true, 'id' => 1], $created);

        self::assertSame([
            'id' => 1, 'name' => 'Английский A1', 'status' => 'recruiting', 'level_id' => null,
            'lang_id' => $lang->getId(), 'teacher_id' => $teacher->getId(), 'course_id' => $course->getId(),
            'date_start' => ['year' => 2026, 'month' => 9, 'day' => 1], 'date_end' => ['year' => 2027, 'month' => 5, 'day' => 31],
            'cost' => 15.5, 'note' => null, 'address' => 'ул. Ленина, 1', 'type_visit' => 'evening',
        ], $this->json('GET', '/api/groups/1', token: $token));
    }

    public function testUpdateReplacesTheForm(): void
    {
        $teacher = $this->data->teacher();
        $lang = $this->data->lang();
        $groupId = $this->data->group($teacher, $lang);
        $token = $this->tokenAs('manager');

        $this->json('PATCH', "/api/groups/$groupId", $this->form((int) $lang->getId(), (int) $teacher->getId(), [
            'status' => null, 'cost' => null, 'type_visit' => '', 'date_end' => null,
        ]), $token);
        self::assertResponseStatusCodeSame(200);

        $group = $this->json('GET', "/api/groups/$groupId", token: $token);
        self::assertSame('other', $group['status']);
        self::assertNull($group['cost']);
        self::assertNull($group['type_visit']);
        self::assertNull($group['date_end']);
    }

    public function testValidation(): void
    {
        $teacher = $this->data->teacher();
        $lang = $this->data->lang();
        $hidden = $this->data->teacher();
        $hidden->markDeleted();
        $this->em()->flush();
        $token = $this->tokenAs('admin');
        $form = fn (array $override): array => $this->form((int) $lang->getId(), (int) $teacher->getId(), $override);

        foreach ([
            'no name' => $form(['name' => ' ']),
            'no language' => $form(['lang_id' => null]),
            'unknown language' => $form(['lang_id' => 999]),
            'no teacher' => $form(['teacher_id' => '']),
            'hidden teacher' => $form(['teacher_id' => $hidden->getId()]),
            'unknown level' => $form(['level_id' => 999]),
            'unknown course' => $form(['course_id' => 999]),
            'unknown status' => $form(['status' => 'closed']),
            'unknown visit type' => $form(['type_visit' => 'night']),
            'negative cost' => $form(['cost' => -1]),
            'cost that no payment can hold' => $form(['cost' => 100000000]),
            'end before start' => $form(['date_end' => ['year' => 2026, 'month' => 8, 'day' => 31]]),
            'invalid date' => $form(['date_start' => ['year' => 2026, 'month' => 2, 'day' => 30]]),
        ] as $case => $body) {
            $response = $this->json('POST', '/api/groups', $body, $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
    }

    public function testStatusEndpoint(): void
    {
        $groupId = $this->data->group($this->data->teacher());
        $token = $this->tokenAs('admin');

        $this->json('PATCH', "/api/groups/$groupId/status/archive", token: $token);
        self::assertSame('archive', $this->json('GET', "/api/groups/$groupId", token: $token)['status']);
        $this->json('PATCH', "/api/groups/$groupId/status/recruiting", token: $token);
        self::assertSame('recruiting', $this->json('GET', "/api/groups/$groupId", token: $token)['status']);

        $this->json('PATCH', "/api/groups/$groupId/status/closed", token: $token);
        self::assertResponseStatusCodeSame(400);
        $this->json('PATCH', '/api/groups/999/status/archive', token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    public function testDeleteIsRefusedWhenAttendanceIsRecorded(): void
    {
        $teacher = $this->data->teacher();
        $student = $this->data->student();
        $used = $this->data->group($teacher);
        $this->data->attended($student, $used);
        $free = $this->data->group($teacher);
        $this->data->member($student, $free);
        $this->data->lesson($free);
        $token = $this->tokenAs('admin');

        $response = $this->json('DELETE', "/api/groups/$used", token: $token);
        self::assertResponseStatusCodeSame(409);
        self::assertStringContainsString('архив', $response['error']);

        $this->json('DELETE', "/api/groups/$free", token: $token);
        self::assertResponseStatusCodeSame(200);
        $db = $this->em()->getConnection();
        self::assertSame(0, (int) $db->fetchOne('SELECT COUNT(*) FROM members WHERE group_id = ?', [$free]));
        self::assertSame(0, (int) $db->fetchOne('SELECT COUNT(*) FROM lessons WHERE group_id = ?', [$free]));
    }

    #[DataProvider('roles')]
    public function testWhoManagesMembers(string $role): void
    {
        $scope = $this->data->groupScope();
        $token = $this->tokenFor($scope['accounts'][$role]);
        $newcomer = $this->data->student();

        // Group 1 is visible to every role of the fixture.
        $this->json('POST', "/api/groups/1/students/{$newcomer->getId()}", token: $token);
        self::assertResponseStatusCodeSame(\in_array($role, ['admin', 'manager', 'teacher'], true) ? 200 : 403);
        $this->json('DELETE', "/api/groups/1/students/{$newcomer->getId()}", token: $token);
        self::assertResponseStatusCodeSame(\in_array($role, ['admin', 'manager', 'teacher'], true) ? 200 : 403);

        // Group 3 is another teacher's: invisible to everyone but the staff.
        $this->json('POST', "/api/groups/3/students/{$newcomer->getId()}", token: $token);
        self::assertResponseStatusCodeSame(\in_array($role, ['admin', 'manager'], true) ? 200 : 404);
    }

    public function testEnrollingTwiceIsANoOpAndRemovingKeepsAttendance(): void
    {
        $groupId = $this->data->group($this->data->teacher());
        $student = $this->data->student();
        $token = $this->tokenAs('admin');
        $db = $this->em()->getConnection();

        $this->json('POST', "/api/groups/$groupId/students/{$student->getId()}", token: $token);
        $this->json('POST', "/api/groups/$groupId/students/{$student->getId()}", token: $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame(1, (int) $db->fetchOne('SELECT COUNT(*) FROM members'));

        $this->data->attended($student, $groupId);
        $this->json('DELETE', "/api/groups/$groupId/students/{$student->getId()}", token: $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame(0, (int) $db->fetchOne('SELECT COUNT(*) FROM members'));
        self::assertSame(1, (int) $db->fetchOne('SELECT COUNT(*) FROM attendance_students'));

        $this->json('DELETE', "/api/groups/$groupId/students/{$student->getId()}", token: $token);
        self::assertResponseStatusCodeSame(200, 'removing a non-member is a no-op');
    }

    public function testUnknownOrHiddenStudentCantBeEnrolled(): void
    {
        $groupId = $this->data->group($this->data->teacher());
        $hidden = $this->data->student();
        $hidden->markDeleted();
        $this->em()->flush();
        $token = $this->tokenAs('admin');

        $this->json('POST', "/api/groups/$groupId/students/999", token: $token);
        self::assertResponseStatusCodeSame(404);
        $this->json('POST', "/api/groups/$groupId/students/{$hidden->getId()}", token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    #[DataProvider('roles')]
    public function testMembersListIsScoped(string $role): void
    {
        $scope = $this->data->groupScope();
        $hidden = $this->data->student();
        $this->data->member($hidden, 1);
        $hidden->markDeleted();
        $this->em()->flush();
        $student = $scope['accounts']['student'];
        $employee = $scope['employee'];

        $list = $this->json('GET', '/api/groups/1/students', token: $this->tokenFor($scope['accounts'][$role]));

        self::assertResponseStatusCodeSame(200);
        $expected = match ($role) {
            'corporate' => [$employee->getId()],
            'student' => [$student->getId()],
            default => [$employee->getId(), $student->getId()],
        };
        $ids = array_column($list, 'id');
        sort($ids);
        sort($expected);
        self::assertSame($expected, $ids);
        self::assertArrayNotHasKey('password', $list[0]);
        self::assertSame('student', $list[0]['role']);
    }

    public function testStudentCardShape(): void
    {
        $groupId = $this->data->group($this->data->teacher());
        $student = $this->data->student();
        $student->setLoyalty(7)->setBirthday(new \DateTimeImmutable('2010-03-04'));
        $this->em()->flush();
        $this->data->source('A');
        $this->data->studentSource($student, $this->data->source('B'));
        $this->data->studentSource($student, $this->data->source('C'));
        $this->data->member($student, $groupId);

        $card = $this->json('GET', "/api/groups/$groupId/students", token: $this->tokenAs('admin'))[0];

        self::assertSame([2, 3], $card['sources']);
        self::assertSame(7, $card['loyalty']);
        self::assertSame(['year' => 2010, 'month' => 3, 'day' => 4], $card['birthday']);
        self::assertSame('simple', $card['type']);
    }

    #[DataProvider('roles')]
    public function testTeacherGroups(string $role): void
    {
        $scope = $this->data->groupScope();
        $teacher = $scope['accounts']['teacher'];
        $token = $this->tokenFor($scope['accounts'][$role]);

        $list = $this->json('GET', "/api/teachers/{$teacher->getId()}/groups", token: $token);

        if (\in_array($role, ['admin', 'manager', 'teacher'], true)) {
            self::assertResponseStatusCodeSame(200);
            self::assertSame([1], array_column($list, 'id'));
            self::assertSame(2, $list[0]['students_count']);
        } else {
            self::assertResponseStatusCodeSame(404);
        }

        // Another teacher's list: staff only.
        $this->json('GET', "/api/teachers/{$scope['otherTeacher']->getId()}/groups", token: $token);
        self::assertResponseStatusCodeSame(\in_array($role, ['admin', 'manager'], true) ? 200 : 404);
    }
}
