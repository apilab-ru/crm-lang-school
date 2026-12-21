<?php

namespace App\Tests\Controller;

use App\Entity\Student;
use App\Enum\StaffRole;
use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class StudentControllerTest extends DatabaseTestCase
{
    private function form(array $override = []): array
    {
        return $override + ['name' => 'Анна Иванова'];
    }

    private function hide(Student $student): void
    {
        $student->markDeleted();
        $this->em()->flush();
    }

    /** @return list<array<string, mixed>> */
    private function ratings(): array
    {
        return $this->em()->getConnection()->fetchAllAssociative('SELECT teacher_id, loyalty FROM teachers_loyalty ORDER BY teacher_id');
    }

    private function countRows(string $table): int
    {
        return (int) $this->em()->getConnection()->fetchOne("SELECT COUNT(*) FROM $table");
    }

    // --- Reading ---------------------------------------------------------------------

    #[DataProvider('roles')]
    public function testListAndCardAreScoped(string $role): void
    {
        $scope = $this->data->groupScope();
        $token = $this->tokenFor($scope['accounts'][$role]);
        $employee = $scope['employee']->getId();
        $student = $scope['accounts']['student']->getId();
        $visible = match ($role) {
            'corporate' => [$employee],
            'student' => [$student],
            default => [$employee, $student],
        };

        $list = $this->json('GET', '/api/students', token: $token);
        if ('student' === $role) {
            self::assertResponseStatusCodeSame(403);
        } else {
            self::assertResponseStatusCodeSame(200);
            self::assertSame($visible, array_column($list, 'id'));
        }

        foreach ([$employee, $student] as $id) {
            $this->json('GET', '/api/students/'.$id, token: $token);
            self::assertResponseStatusCodeSame(\in_array($id, $visible, true) ? 200 : 404, "student $id");
        }
    }

    #[DataProvider('roles')]
    public function testStudentSubResourcesFollowTheCardAccess(string $role): void
    {
        $scope = $this->data->groupScope();
        $token = $this->tokenFor($scope['accounts'][$role]);
        $employee = $scope['employee']->getId();
        $student = $scope['accounts']['student']->getId();
        $visible = match ($role) {
            'corporate' => [$employee],
            'student' => [$student],
            default => [$employee, $student],
        };

        foreach ([$employee, $student] as $id) {
            foreach (['groups', 'courses', 'loyalty'] as $part) {
                $this->json('GET', "/api/students/$id/$part", token: $token);
                self::assertResponseStatusCodeSame(\in_array($id, $visible, true) ? 200 : 404, "student $id $part");
            }
        }
    }

    #[DataProvider('roles')]
    public function testHiddenStudentIsInvisibleToEveryone(string $role): void
    {
        $scope = $this->data->groupScope();
        $token = $this->tokenFor($scope['accounts'][$role]);
        $this->hide($scope['employee']);
        $this->hide($scope['accounts']['student']);

        $list = $this->json('GET', '/api/students', token: $token);
        if ('student' !== $role) {
            self::assertSame([], $list);
        }
        // The token of a hidden student no longer works at all.
        $expected = 'student' === $role ? 401 : 404;
        foreach ([$scope['employee']->getId(), $scope['accounts']['student']->getId()] as $id) {
            foreach (['', '/groups', '/courses', '/loyalty'] as $part) {
                $this->json('GET', "/api/students/$id$part", token: $token);
                self::assertResponseStatusCodeSame($expected, "student $id $part");
            }
        }
    }

    public function testCardShape(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $lang = $this->data->lang();
        $student = $this->data->student('card@test.ru', corporateManager: $corporate);
        $student->setPhone('+7 900 000')->setSex(\App\Enum\Sex::Female)->setBirthday(new \DateTimeImmutable('2010-03-04'))
            ->setLoyalty(7)->setPassport('AB123')->setLang($lang)->setPhoto('p.jpg');
        $this->em()->flush();
        $this->data->studentSource($student, $this->data->source('A'));
        $this->data->studentSource($student, $this->data->source('B'));

        self::assertSame([
            'id' => $student->getId(), 'name' => $student->getName(), 'email' => 'card@test.ru', 'photo' => 'p.jpg',
            'role' => 'student', 'type' => 'corporate', 'phone' => '+7 900 000', 'sex' => 'female',
            'birthday' => ['year' => 2010, 'month' => 3, 'day' => 4], 'address' => null, 'sources' => [1, 2],
            'lang_id' => $lang->getId(), 'level_id' => null, 'category_id' => null, 'loyalty' => 7,
            'parent_name' => null, 'parent_phone' => null, 'school' => null, 'passport' => 'AB123',
            'contract_number' => null, 'corporate_manager' => $corporate->getId(),
        ], $this->json('GET', '/api/students/'.$student->getId(), token: $this->tokenAs('manager')));
    }

    public function testUnknownStudentIs404(): void
    {
        $token = $this->tokenAs('admin');
        foreach (['', '/groups', '/courses', '/loyalty', '/manuals'] as $part) {
            $this->json('GET', "/api/students/999$part", token: $token);
            self::assertResponseStatusCodeSame(404, $part);
        }
    }

    // --- Create ----------------------------------------------------------------------

    #[DataProvider('roles')]
    public function testOnlyAdminAndManagerWriteStudents(string $role): void
    {
        $scope = $this->data->groupScope();
        $token = $this->tokenFor($scope['accounts'][$role]);
        $target = $this->data->student();
        $course = $this->data->course();
        $expected = \in_array($role, ['admin', 'manager'], true) ? 200 : 403;
        $id = $target->getId();

        $this->json('POST', '/api/students', $this->form(), $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('PATCH', "/api/students/$id", $this->form(), $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('POST', "/api/students/$id/courses/{$course->getId()}", token: $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('DELETE', "/api/students/$id/courses/{$course->getId()}", token: $token);
        self::assertResponseStatusCodeSame($expected);
        $this->json('DELETE', "/api/students/$id", token: $token);
        self::assertResponseStatusCodeSame($expected);
    }

    public function testAccessIsCheckedBeforeTheForm(): void
    {
        $scope = $this->data->groupScope();
        $foreign = $this->data->student();
        $teacher = $this->tokenFor($scope['accounts']['teacher']);
        $student = $this->tokenFor($scope['accounts']['student']);

        $this->json('POST', '/api/students', ['type' => 'x'], $teacher);
        self::assertResponseStatusCodeSame(403);
        $this->json('PATCH', "/api/students/{$foreign->getId()}", ['type' => 'x'], $teacher);
        self::assertResponseStatusCodeSame(403);
        $this->json('POST', "/api/students/{$foreign->getId()}/loyalty", [], $student);
        self::assertResponseStatusCodeSame(404);
    }

    public function testCreateAndReadBack(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $lang = $this->data->lang();
        $level = $this->data->level();
        $category = $this->data->category();
        $this->data->source('A');
        $this->data->source('B');
        $token = $this->tokenAs('admin');

        $created = $this->json('POST', '/api/students', $this->form([
            'email' => 'Anna@Test.RU', 'password' => 'pass123', 'type' => 'corporate', 'phone' => '+7 900 000', 'sex' => 'female',
            'birthday' => ['year' => 2010, 'month' => 3, 'day' => 4], 'address' => 'ул. Ленина, 1', 'sources' => [2, '1', 2],
            'lang_id' => (string) $lang->getId(), 'level_id' => (string) $level, 'category_id' => $category, 'loyalty' => '8',
            'parent_name' => 'Мария', 'parent_phone' => '+7 911 111', 'school' => 'Школа 5', 'passport' => 'AB123',
            'contract_number' => 'C-1', 'corporate_manager' => $corporate->getId(), 'groups' => [], 'id' => 99, 'photo' => 'x.jpg',
        ]), $token);
        self::assertResponseStatusCodeSame(200);
        $id = $created['id'];
        self::assertSame(['success' => true, 'id' => $id], $created);

        self::assertSame([
            'id' => $id, 'name' => 'Анна Иванова', 'email' => 'anna@test.ru', 'photo' => null, 'role' => 'student',
            'type' => 'corporate', 'phone' => '+7 900 000', 'sex' => 'female',
            'birthday' => ['year' => 2010, 'month' => 3, 'day' => 4], 'address' => 'ул. Ленина, 1', 'sources' => [1, 2],
            'lang_id' => $lang->getId(), 'level_id' => $level, 'category_id' => $category, 'loyalty' => 8,
            'parent_name' => 'Мария', 'parent_phone' => '+7 911 111', 'school' => 'Школа 5', 'passport' => 'AB123',
            'contract_number' => 'C-1', 'corporate_manager' => $corporate->getId(),
        ], $this->json('GET', "/api/students/$id", token: $token));

        $login = $this->json('POST', '/api/auth/login', ['login' => 'anna@test.ru', 'password' => 'pass123', 'type' => 'student']);
        self::assertResponseStatusCodeSame(200);
        self::assertArrayHasKey('token', $login);
    }

    public function testCreateWithNameOnlyUsesDefaults(): void
    {
        $token = $this->tokenAs('manager');

        $id = $this->json('POST', '/api/students', ['name' => 'Борис'], $token)['id'];

        $card = $this->json('GET', "/api/students/$id", token: $token);
        self::assertSame(['simple', null, 5, [], null], [$card['type'], $card['email'], $card['loyalty'], $card['sources'], $card['corporate_manager']]);
    }

    public function testStudentsWithoutEmailDontConflict(): void
    {
        $token = $this->tokenAs('admin');

        $this->json('POST', '/api/students', $this->form(['email' => '']), $token);
        self::assertResponseStatusCodeSame(200);
        $this->json('POST', '/api/students', $this->form(['email' => null]), $token);
        self::assertResponseStatusCodeSame(200);
        $this->json('POST', '/api/students', $this->form(), $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame([null, null, null], array_column($this->json('GET', '/api/students', token: $token), 'email'));
    }

    public function testFormQuirksOnCreate(): void
    {
        $lang = $this->data->lang();
        $this->data->source();
        $token = $this->tokenAs('admin');

        $id = $this->json('POST', '/api/students', $this->form([
            'type' => null, 'sex' => '', 'sources' => '', 'lang_id' => (string) $lang->getId(), 'level_id' => '', 'category_id' => null,
            'loyalty' => null, 'phone' => '', 'whatever' => ['x'],
        ]), $token)['id'];
        self::assertResponseStatusCodeSame(200);

        $card = $this->json('GET', "/api/students/$id", token: $token);
        self::assertSame(['simple', null, [], $lang->getId(), null, null, 5, null], [
            $card['type'], $card['sex'], $card['sources'], $card['lang_id'], $card['level_id'], $card['category_id'], $card['loyalty'], $card['phone'],
        ]);

        $id = $this->json('POST', '/api/students', $this->form(['sources' => null, 'type' => '']), $token)['id'];
        self::assertSame([], $this->json('GET', "/api/students/$id", token: $token)['sources']);
    }

    public function testLoyaltyBoundsAreAccepted(): void
    {
        $token = $this->tokenAs('admin');
        foreach ([0, 10, '0'] as $loyalty) {
            $id = $this->json('POST', '/api/students', $this->form(['loyalty' => $loyalty]), $token)['id'];
            self::assertSame((int) $loyalty, $this->json('GET', "/api/students/$id", token: $token)['loyalty']);
        }
    }

    public function testCreateValidation(): void
    {
        $manager = $this->data->user(StaffRole::Manager);
        $this->data->source();
        $token = $this->tokenAs('admin');

        foreach ([
            'no name' => [],
            'blank name' => ['name' => ' '],
            'malformed email' => ['email' => 'not-an-email'],
            'unknown type' => ['type' => 'vip'],
            'unknown sex' => ['sex' => 'other'],
            'unknown source' => ['sources' => [999]],
            'non-numeric source' => ['sources' => ['abc']],
            'unknown lang' => ['lang_id' => 999],
            'unknown level' => ['level_id' => '999'],
            'unknown category' => ['category_id' => 999],
            'loyalty too high' => ['loyalty' => 11],
            'negative loyalty' => ['loyalty' => -1],
            'long passport' => ['passport' => str_repeat('1', 21)],
            'long contract number' => ['contract_number' => str_repeat('1', 21)],
            'unknown corporate manager' => ['type' => 'corporate', 'corporate_manager' => 999],
            'corporate manager is not corporate' => ['type' => 'corporate', 'corporate_manager' => $manager->getId()],
            'invalid birthday' => ['birthday' => ['year' => 2026, 'month' => 2, 'day' => 30]],
            'sources is a number' => ['sources' => 3],
            'sources holds null' => ['sources' => [null]],
            'sources holds a boolean' => ['sources' => [true]],
            'sources holds a list' => ['sources' => [[1]]],
            'source id is too large' => ['sources' => [99999999999]],
            'language is a list' => ['lang_id' => [1]],
            'name is a number' => ['name' => 123],
            'fractional loyalty' => ['loyalty' => 5.5],
        ] as $case => $override) {
            $body = 'no name' === $case ? $override : $this->form($override);
            $response = $this->json('POST', '/api/students', $body, $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
        self::assertSame(0, $this->countRows('students'));
    }

    public function testDuplicateEmailIsRefused(): void
    {
        $this->data->student('taken@test.ru');
        $hidden = $this->data->student('gone@test.ru');
        $this->hide($hidden);
        $token = $this->tokenAs('admin');

        foreach (['taken@test.ru', 'TAKEN@test.ru', 'gone@test.ru'] as $email) {
            $response = $this->json('POST', '/api/students', $this->form(['email' => $email]), $token);
            self::assertResponseStatusCodeSame(409, $email);
            self::assertArrayHasKey('error', $response);
        }

        $other = $this->data->student('other@test.ru');
        $this->json('PATCH', "/api/students/{$other->getId()}", $this->form(['email' => 'taken@test.ru']), $token);
        self::assertResponseStatusCodeSame(409);
        $this->json('PATCH', "/api/students/{$other->getId()}", $this->form(['email' => 'other@test.ru']), $token);
        self::assertResponseStatusCodeSame(200, 'keeping the own email is not a conflict');
    }

    public function testCorporateManagerIsStoredOnlyForCorporateStudents(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $token = $this->tokenAs('admin');
        $managerOf = fn (array $override): ?int => $this->json('GET', '/api/students/'.$this->json('POST', '/api/students', $this->form($override), $token)['id'], token: $token)['corporate_manager'];

        self::assertSame($corporate->getId(), $managerOf(['type' => 'corporate', 'corporate_manager' => (string) $corporate->getId()]));
        self::assertNull($managerOf(['type' => 'corporate', 'corporate_manager' => null]));
        self::assertNull($managerOf(['type' => 'simple', 'corporate_manager' => $corporate->getId()]));
    }

    public function testCreateEnrollsInGroupsAndToleratesDuplicates(): void
    {
        $teacher = $this->data->teacher();
        $first = $this->data->group($teacher);
        $second = $this->data->group($teacher);
        $token = $this->tokenAs('admin');

        $id = $this->json('POST', '/api/students', $this->form(['groups' => [$first, $second, $first]]), $token)['id'];

        self::assertResponseStatusCodeSame(200);
        self::assertSame([$first, $second], array_column($this->json('GET', "/api/students/$id/groups", token: $token), 'id'));
    }

    public function testUnknownGroupCreatesNoStudent(): void
    {
        $group = $this->data->group($this->data->teacher());

        $response = $this->json('POST', '/api/students', $this->form(['groups' => [$group, 999]]), $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(400);
        self::assertArrayHasKey('error', $response);
        self::assertSame(0, $this->countRows('students'));
        self::assertSame(0, $this->countRows('members'));
    }

    // --- Update ----------------------------------------------------------------------

    public function testUpdateReplacesTheForm(): void
    {
        $lang = $this->data->lang();
        $this->data->source('A');
        $second = $this->data->source('B');
        $group = $this->data->group($this->data->teacher());
        $student = $this->data->student('old@test.ru');
        $student->setPhone('123')->setLoyalty(9)->setLang($lang)->setPhoto('p.jpg')->setPassport('P1');
        $this->em()->flush();
        $this->data->studentSource($student, 1);
        $token = $this->tokenAs('manager');

        $this->json('PATCH', "/api/students/{$student->getId()}", $this->form([
            'name' => 'Новое имя', 'email' => '', 'phone' => null, 'lang_id' => '', 'sources' => [(string) $second],
            'loyalty' => null, 'passport' => '', 'groups' => [$group], 'photo' => 'hack.jpg', 'unknown' => 1,
        ]), $token);
        self::assertResponseStatusCodeSame(200);

        $card = $this->json('GET', "/api/students/{$student->getId()}", token: $token);
        self::assertSame(
            ['Новое имя', null, 'p.jpg', null, [$second], null, 9, null],
            [$card['name'], $card['email'], $card['photo'], $card['phone'], $card['sources'], $card['lang_id'], $card['loyalty'], $card['passport']],
        );
        self::assertSame(0, $this->countRows('members'), 'groups are ignored on update');
    }

    public function testRefusedUpdateChangesNothing(): void
    {
        $this->data->student('taken@test.ru');
        $student = $this->data->student();
        $this->data->studentSource($student, $this->data->source('A'));
        $token = $this->tokenAs('admin');
        $before = $this->json('GET', "/api/students/{$student->getId()}", token: $token);

        foreach ([400 => ['sources' => [999]], 409 => ['email' => 'taken@test.ru', 'sources' => []]] as $status => $override) {
            $this->json('PATCH', "/api/students/{$student->getId()}", $this->form($override), $token);
            self::assertResponseStatusCodeSame($status);
            self::assertSame($before, $this->json('GET', "/api/students/{$student->getId()}", token: $token));
        }
    }

    public function testUpdateValidationAndMissingRecords(): void
    {
        $student = $this->data->student();
        $hidden = $this->data->student();
        $this->hide($hidden);
        $token = $this->tokenAs('admin');

        foreach (['blank name' => ['name' => ''], 'unknown type' => ['type' => 'x'], 'loyalty 11' => ['loyalty' => 11]] as $case => $override) {
            $response = $this->json('PATCH', "/api/students/{$student->getId()}", $this->form($override), $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
        foreach ([999, $hidden->getId()] as $id) {
            $this->json('PATCH', "/api/students/$id", $this->form(), $token);
            self::assertResponseStatusCodeSame(404);
        }
    }

    public function testEmptyPasswordKeepsTheStoredOne(): void
    {
        $student = $this->data->student('login@test.ru', 'secret');
        $token = $this->tokenAs('admin');
        $login = function (string $password): int {
            $this->json('POST', '/api/auth/login', ['login' => 'login@test.ru', 'password' => $password, 'type' => 'student']);

            return $this->client->getResponse()->getStatusCode();
        };

        foreach ([null, ''] as $password) {
            $this->json('PATCH', "/api/students/{$student->getId()}", $this->form(['email' => 'login@test.ru', 'password' => $password]), $token);
            self::assertResponseStatusCodeSame(200);
            self::assertSame(200, $login('secret'));
        }

        $this->json('PATCH', "/api/students/{$student->getId()}", $this->form(['email' => 'login@test.ru', 'password' => 'fresh']), $token);
        self::assertSame(200, $login('fresh'));
        self::assertSame(401, $login('secret'));
    }

    // --- Delete ----------------------------------------------------------------------

    public function testDeleteHidesTheStudentAndKeepsHistory(): void
    {
        $student = $this->data->student('bye@test.ru', 'secret');
        $group = $this->data->group($this->data->teacher());
        $this->data->member($student, $group);
        $this->data->attended($student, $group);
        $studentToken = $this->tokenFor($student);
        $token = $this->tokenAs('admin');
        $id = $student->getId();

        $this->json('GET', '/api/auth/me', token: $studentToken);
        self::assertResponseStatusCodeSame(200);

        $this->json('DELETE', "/api/students/$id", token: $token);
        self::assertResponseStatusCodeSame(200);

        $this->json('GET', "/api/students/$id", token: $token);
        self::assertResponseStatusCodeSame(404);
        self::assertSame([], $this->json('GET', '/api/students', token: $token));
        $this->json('GET', '/api/auth/me', token: $studentToken);
        self::assertResponseStatusCodeSame(401);
        $this->json('POST', '/api/auth/login', ['login' => 'bye@test.ru', 'password' => 'secret', 'type' => 'student']);
        self::assertResponseStatusCodeSame(401);
        self::assertSame(1, $this->countRows('members'));
        self::assertSame(1, $this->countRows('attendance_students'));

        $this->json('DELETE', "/api/students/$id", token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    public function testDeleteUnknownStudentIs404(): void
    {
        $this->json('DELETE', '/api/students/999', token: $this->tokenAs('admin'));
        self::assertResponseStatusCodeSame(404);
    }

    // --- Groups ----------------------------------------------------------------------

    public function testGroupsListCurrentMembershipsWithAttendeeCount(): void
    {
        $teacher = $this->data->teacher();
        $student = $this->data->student();
        $visited = $this->data->attendanceStatus('Посетил', true, true);
        $trial = $this->data->attendanceStatus('Ознакомительный', false, true);
        $missed = $this->data->attendanceStatus('Пропустил', true, false);
        $current = $this->data->group($teacher);
        $other = $this->data->group($teacher, status: 'recruiting');
        $former = $this->data->group($teacher);
        $this->data->member($student, $current);
        $this->data->member($student, $other);
        $this->data->attended($student, $current, '2026-01-10', statusId: $visited);
        $this->data->attended($student, $current, '2026-01-11', statusId: $trial);
        $this->data->attended($student, $current, '2026-01-12', statusId: $missed);
        $this->data->attended($student, $current, '2026-01-13');
        $this->data->attended($student, $former, statusId: $visited);
        $this->data->attended($this->data->student(), $current, '2026-01-10', statusId: $visited);
        $token = $this->tokenAs('admin');

        $list = $this->json('GET', "/api/students/{$student->getId()}/groups", token: $token);

        self::assertResponseStatusCodeSame(200);
        self::assertSame([
            $this->json('GET', "/api/groups/$current", token: $token) + ['attendee_count' => 2],
            $this->json('GET', "/api/groups/$other", token: $token) + ['attendee_count' => 0],
        ], $list);
    }

    // --- Courses ---------------------------------------------------------------------

    public function testCourses(): void
    {
        $student = $this->data->student();
        $first = $this->data->course();
        $second = $this->data->course(name: 'Advanced');
        $token = $this->tokenAs('manager');
        $base = "/api/students/{$student->getId()}/courses";

        $this->json('POST', "$base/{$second->getId()}", token: $token);
        $this->json('POST', "$base/{$first->getId()}", token: $token);
        $this->json('POST', "$base/{$first->getId()}", token: $token);
        self::assertResponseStatusCodeSame(200, 'adding twice is a no-op');
        $list = $this->json('GET', $base, token: $token);
        usort($list, static fn (array $a, array $b): int => $a['course_id'] <=> $b['course_id']);
        self::assertSame([
            ['student_id' => $student->getId(), 'course_id' => $first->getId()],
            ['student_id' => $student->getId(), 'course_id' => $second->getId()],
        ], $list);

        $this->json('DELETE', "$base/{$first->getId()}", token: $token);
        $this->json('DELETE', "$base/{$first->getId()}", token: $token);
        self::assertResponseStatusCodeSame(200, 'removing an absent course is a no-op');
        self::assertSame([$second->getId()], array_column($this->json('GET', $base, token: $token), 'course_id'));
    }

    public function testCourseEndpointsRejectUnknownRecords(): void
    {
        $student = $this->data->student();
        $hidden = $this->data->student();
        $this->hide($hidden);
        $course = $this->data->course();
        $token = $this->tokenAs('admin');

        foreach (['POST', 'DELETE'] as $method) {
            $this->json($method, "/api/students/{$student->getId()}/courses/999", token: $token);
            self::assertResponseStatusCodeSame(404, "$method unknown course");
            $this->json($method, "/api/students/999/courses/{$course->getId()}", token: $token);
            self::assertResponseStatusCodeSame(404, "$method unknown student");
            $this->json($method, "/api/students/{$hidden->getId()}/courses/{$course->getId()}", token: $token);
            self::assertResponseStatusCodeSame(404, "$method hidden student");
        }
    }

    // --- Teacher loyalty -------------------------------------------------------------

    public function testLoyaltyListIsOrderedByTeacher(): void
    {
        $student = $this->data->student();
        $first = $this->data->teacher();
        $second = $this->data->teacher();
        $this->data->rateTeacher($second, $student, 4);
        $this->data->rateTeacher($first, $student, 9);

        self::assertSame([
            ['teacher_id' => $first->getId(), 'loyalty' => 9],
            ['teacher_id' => $second->getId(), 'loyalty' => 4],
        ], $this->json('GET', "/api/students/{$student->getId()}/loyalty", token: $this->tokenAs('teacher')));
    }

    #[DataProvider('roles')]
    public function testWhoMayRateATeacher(string $role): void
    {
        $scope = $this->data->groupScope();
        $token = $this->tokenFor($scope['accounts'][$role]);
        $teacherId = $scope['accounts']['teacher']->getId();
        $studentId = $scope['accounts']['student']->getId();

        $this->json('POST', "/api/students/$studentId/loyalty", ['teacher_id' => $teacherId, 'loyalty' => 7], $token);

        self::assertResponseStatusCodeSame(\in_array($role, ['admin', 'manager', 'student'], true) ? 200 : 403);
    }

    public function testStaffRatesAnyStudentAndTeacherAndRatingAgainReplaces(): void
    {
        $student = $this->data->student();
        $teacher = $this->data->teacher();
        $token = $this->tokenAs('manager');
        $uri = "/api/students/{$student->getId()}/loyalty";

        $response = $this->json('POST', $uri, ['teacher_id' => $teacher->getId(), 'loyalty' => 3], $token);
        self::assertSame(['success' => true], $response);
        $this->json('POST', $uri, ['teacher_id' => (string) $teacher->getId(), 'loyalty' => '0'], $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame([['teacher_id' => $teacher->getId(), 'loyalty' => 0]], $this->json('GET', $uri, token: $token));

        $this->json('POST', $uri, ['teacher_id' => $teacher->getId(), 'loyalty' => 10], $token);
        self::assertSame([['teacher_id' => $teacher->getId(), 'loyalty' => 10]], $this->ratings());
    }

    public function testStudentRatesOnlyTeachersOfItsGroupsAndOnlyItself(): void
    {
        $scope = $this->data->groupScope();
        $token = $this->tokenFor($scope['accounts']['student']);
        $own = $scope['accounts']['student']->getId();
        $uri = "/api/students/$own/loyalty";

        $this->json('POST', $uri, ['teacher_id' => $scope['accounts']['teacher']->getId(), 'loyalty' => 6], $token);
        self::assertResponseStatusCodeSame(200, 'teacher of a current group');
        $this->json('POST', $uri, ['teacher_id' => $scope['otherTeacher']->getId(), 'loyalty' => 6], $token);
        self::assertResponseStatusCodeSame(200, 'teacher of a former group with attendance');

        $stranger = $this->data->teacher();
        $response = $this->json('POST', $uri, ['teacher_id' => $stranger->getId(), 'loyalty' => 6], $token);
        self::assertResponseStatusCodeSame(400);
        self::assertArrayHasKey('error', $response);

        $this->json('POST', "/api/students/{$scope['employee']->getId()}/loyalty", ['teacher_id' => $scope['accounts']['teacher']->getId(), 'loyalty' => 6], $token);
        self::assertResponseStatusCodeSame(404);
    }

    public function testRatingValidation(): void
    {
        $student = $this->data->student();
        $teacher = $this->data->teacher();
        $hidden = $this->data->teacher();
        $hidden->markDeleted();
        $this->em()->flush();
        $token = $this->tokenAs('admin');
        $rate = ['teacher_id' => $teacher->getId(), 'loyalty' => 5];

        foreach ([
            'too high' => ['loyalty' => 11] + $rate,
            'negative' => ['loyalty' => -1] + $rate,
            'fractional' => ['loyalty' => 5.5] + $rate,
            'text' => ['loyalty' => 'good'] + $rate,
            'missing loyalty' => ['teacher_id' => $teacher->getId()],
            'null loyalty' => ['loyalty' => null] + $rate,
            'missing teacher' => ['loyalty' => 5],
            'unknown teacher' => ['teacher_id' => 999] + $rate,
            'hidden teacher' => ['teacher_id' => $hidden->getId()] + $rate,
        ] as $case => $body) {
            $response = $this->json('POST', "/api/students/{$student->getId()}/loyalty", $body, $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
        self::assertSame([], $this->ratings());

        $this->json('POST', '/api/students/999/loyalty', $rate, $token);
        self::assertResponseStatusCodeSame(404);
    }

    // --- Manuals ---------------------------------------------------------------------

    #[DataProvider('roles')]
    public function testWhoSeesManuals(string $role): void
    {
        $scope = $this->data->groupScope();
        $token = $this->tokenFor($scope['accounts'][$role]);
        $own = $scope['accounts']['student']->getId();
        $employee = $scope['employee']->getId();

        $this->json('GET', "/api/students/$own/manuals", token: $token);
        self::assertResponseStatusCodeSame('corporate' === $role ? 403 : 200, 'own card');

        $this->json('GET', "/api/students/$employee/manuals", token: $token);
        self::assertResponseStatusCodeSame(match ($role) {
            'corporate' => 403,
            'student' => 404,
            default => 200,
        }, 'someone else');
    }

    public function testManualsCombineCourseLinksOfStudentAndGroups(): void
    {
        $teacher = $this->data->teacher();
        $student = $this->data->student();
        $added = $this->data->course(name: 'Added');
        $viaGroup = $this->data->course(name: 'Via group');
        $unrelated = $this->data->course(name: 'Unrelated');
        $this->data->studentCourse($student, $added);
        $this->data->studentCourse($student, $viaGroup);
        $this->data->member($student, $this->data->group($teacher, course: $viaGroup));
        $this->data->member($student, $this->data->group($teacher, course: $viaGroup));
        $a = $this->data->link('course', (int) $added->getId(), 'Added manual', 'https://a.test');
        $b = $this->data->link('course', (int) $viaGroup->getId(), 'Group manual', 'https://b.test');
        $this->data->link('course', (int) $unrelated->getId(), 'Unrelated manual');
        $mine = $this->data->link('student', (int) $student->getId(), 'Mine', 'https://m.test');
        $this->data->link('student', (int) $this->data->student()->getId(), 'Not mine');

        $manuals = $this->json('GET', "/api/students/{$student->getId()}/manuals", token: $this->tokenAs('teacher'));

        usort($manuals['links'], static fn (array $x, array $y): int => $x['id'] <=> $y['id']);
        self::assertSame([
            'links' => [
                ['id' => $a, 'name' => 'Added manual', 'link' => 'https://a.test'],
                ['id' => $b, 'name' => 'Group manual', 'link' => 'https://b.test'],
            ],
            'linksStudent' => [['id' => $mine, 'name' => 'Mine', 'link' => 'https://m.test']],
        ], $manuals);
    }

    // --- Personal links --------------------------------------------------------------

    #[DataProvider('roles')]
    public function testWhoEditsStudentLinks(string $role): void
    {
        $scope = $this->data->groupScope();
        $token = $this->tokenFor($scope['accounts'][$role]);

        $this->json('POST', "/api/links/student/{$scope['employee']->getId()}", ['links' => []], $token);

        self::assertResponseStatusCodeSame(\in_array($role, ['admin', 'manager', 'teacher'], true) ? 200 : 403);
    }

    public function testSavingLinksReplacesTheWholeSet(): void
    {
        $student = $this->data->student();
        $stranger = $this->data->student();
        $course = $this->data->course();
        $kept = $this->data->link('student', (int) $student->getId(), 'Old', 'https://old.test');
        $this->data->link('student', (int) $student->getId(), 'Dropped');
        $courseLink = $this->data->link('course', (int) $course->getId(), 'Course manual', 'https://course.test');
        $foreign = $this->data->link('student', (int) $stranger->getId(), 'Foreign', 'https://foreign.test');
        $token = $this->tokenAs('teacher');

        $this->json('POST', "/api/links/student/{$student->getId()}", ['links' => [
            ['id' => $kept, 'name' => 'Renamed', 'link' => 'https://new.test'],
            ['id' => $courseLink, 'name' => 'From course', 'link' => 'https://c.test'],
            ['id' => $foreign, 'name' => 'From stranger', 'link' => 'https://s.test'],
            ['id' => null, 'name' => 'Fresh', 'link' => 'https://fresh.test'],
        ]], $token);
        self::assertResponseStatusCodeSame(200);

        $db = $this->em()->getConnection();
        $mine = $db->fetchAllAssociative('SELECT id, name, link FROM links WHERE entity = ? AND entity_id = ? ORDER BY id', ['student', $student->getId()]);
        self::assertSame($kept, (int) $mine[0]['id']);
        self::assertSame(['Renamed', 'From course', 'From stranger', 'Fresh'], array_column($mine, 'name'));
        self::assertNotContains($courseLink, array_map('intval', array_column($mine, 'id')));
        self::assertNotContains($foreign, array_map('intval', array_column($mine, 'id')));
        self::assertSame(['Course manual', 'https://course.test'], array_values($db->fetchNumeric('SELECT name, link FROM links WHERE id = ?', [$courseLink])));
        self::assertSame(['Foreign', 'https://foreign.test'], array_values($db->fetchNumeric('SELECT name, link FROM links WHERE id = ?', [$foreign])));

        $this->json('POST', "/api/links/student/{$student->getId()}", ['links' => []], $token);
        self::assertSame(0, (int) $db->fetchOne('SELECT COUNT(*) FROM links WHERE entity = ? AND entity_id = ?', ['student', $student->getId()]));
    }

    public function testLinkValidationAndMissingStudents(): void
    {
        $student = $this->data->student();
        $hidden = $this->data->student();
        $this->hide($hidden);
        $token = $this->tokenAs('manager');

        foreach ([
            'blank name' => [['id' => null, 'name' => ' ', 'link' => 'https://a.test']],
            'blank link' => [['id' => null, 'name' => 'A', 'link' => '']],
            'null link' => [['id' => null, 'name' => 'A', 'link' => null]],
        ] as $case => $links) {
            $response = $this->json('POST', "/api/links/student/{$student->getId()}", ['links' => $links], $token);
            self::assertResponseStatusCodeSame(400, $case);
            self::assertArrayHasKey('error', $response, $case);
        }
        foreach ([999, $hidden->getId()] as $id) {
            $this->json('POST', "/api/links/student/$id", ['links' => []], $token);
            self::assertResponseStatusCodeSame(404);
            $this->json('GET', "/api/students/$id/manuals", token: $token);
            self::assertResponseStatusCodeSame(404);
        }
    }
}
