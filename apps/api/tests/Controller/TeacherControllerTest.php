<?php

namespace App\Tests\Controller;

use App\Entity\Teacher;
use App\Enum\StaffRole;
use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class TeacherControllerTest extends DatabaseTestCase
{
    private const PUBLIC_KEYS = ['id', 'name', 'email', 'phone', 'photo', 'rate'];

    private function form(array $override = []): array
    {
        return $override + [
            'name' => 'Анна', 'email' => 'Anna@Test.ru', 'password' => 'secret', 'phone' => '+375 29 111',
            'description' => 'Опыт 10 лет', 'birthday' => ['year' => 1990, 'month' => 2, 'day' => 3],
            'employment_date' => ['year' => 2020, 'month' => 9, 'day' => 1], 'sex' => 'female',
            'courses' => [], 'langs' => [], 'categories' => [],
        ];
    }

    #[DataProvider('roles')]
    public function testListShowsFieldsByRole(string $role): void
    {
        $teacher = $this->data->teacher();
        $teacher->setPhone('123')->setDescription('Секрет');
        $this->data->rateTeacher($teacher, $this->data->student(), 9);
        $this->data->rateTeacher($teacher, $this->data->student(), 8);
        $this->data->rateTeacher($teacher, $this->data->student(), 8);
        $this->em()->flush();
        $hidden = $this->data->teacher();
        $hidden->markDeleted();
        $this->em()->flush();

        $list = $this->json('GET', '/api/teachers', token: $this->tokenAs($role));

        // The caller is a teacher too when the role is "teacher"; the hidden one never shows.
        self::assertCount('teacher' === $role ? 2 : 1, $list, 'hidden teachers are not listed');
        self::assertSame(8.3, $list[0]['rate']);
        if (\in_array($role, ['admin', 'manager'], true)) {
            self::assertSame('Секрет', $list[0]['info']);
            self::assertSame('Секрет', $list[0]['description']);
            self::assertArrayNotHasKey('courses', $list[0]);
        } else {
            self::assertSame(self::PUBLIC_KEYS, array_keys($list[0]));
        }
    }

    public function testRateIsZeroWithoutMarks(): void
    {
        $this->data->teacher();

        self::assertSame(0, $this->json('GET', '/api/teachers', token: $this->tokenAs('admin'))[0]['rate']);
    }

    #[DataProvider('roles')]
    public function testOnlyStaffAndTheTeacherReadTheCard(string $role): void
    {
        $other = $this->data->teacher();
        $token = $this->tokenAs($role);
        $own = 'teacher' === $role ? $this->em()->find(Teacher::class, 2) : null;

        $this->json('GET', '/api/teachers/'.$other->getId(), token: $token);
        self::assertResponseStatusCodeSame(\in_array($role, ['admin', 'manager'], true) ? 200 : 404);

        if (null !== $own) {
            $card = $this->json('GET', '/api/teachers/'.$own->getId(), token: $token);
            self::assertResponseStatusCodeSame(200);
            self::assertSame([], $card['courses']);
        }
    }

    public function testCardHasEverything(): void
    {
        $lang = $this->data->lang();
        $course = $this->data->course($lang);
        $teacher = $this->data->teacher();
        $token = $this->tokenAs('admin');
        $this->json('PATCH', '/api/teachers/'.$teacher->getId(), $this->form([
            'email' => $teacher->getEmail(), 'courses' => [$course->getId()], 'langs' => [$lang->getId()],
        ]), $token);

        $card = $this->json('GET', '/api/teachers/'.$teacher->getId(), token: $token);

        self::assertSame([
            'id' => 1, 'name' => 'Анна', 'email' => $teacher->getEmail(), 'phone' => '+375 29 111', 'photo' => null, 'rate' => 0,
            'role' => 'teacher', 'sex' => 'female', 'birthday' => ['year' => 1990, 'month' => 2, 'day' => 3],
            'employment_date' => ['year' => 2020, 'month' => 9, 'day' => 1],
            'info' => 'Опыт 10 лет', 'description' => 'Опыт 10 лет',
            'courses' => [1], 'langs' => [1], 'categories' => [],
        ], $card);
    }

    #[DataProvider('roles')]
    public function testOnlyStaffWrites(string $role): void
    {
        $token = $this->tokenAs($role);
        $allowed = \in_array($role, ['admin', 'manager'], true);
        $target = $this->data->teacher();

        $this->json('POST', '/api/teachers', $this->form(), $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
        $this->json('PATCH', '/api/teachers/'.$target->getId(), $this->form(['email' => 'x@test.ru']), $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
        $this->json('DELETE', '/api/teachers/'.$target->getId(), token: $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
    }

    public function testCreateStoresEverythingAndTheTeacherCanLogIn(): void
    {
        $lang = $this->data->lang();
        $token = $this->tokenAs('manager');

        $created = $this->json('POST', '/api/teachers', $this->form(['langs' => [$lang->getId(), (string) $lang->getId()]]), $token);

        self::assertSame(['success' => true, 'id' => 1], $created);
        $card = $this->json('GET', '/api/teachers/1', token: $token);
        self::assertSame('anna@test.ru', $card['email']);
        self::assertSame([1], $card['langs'], 'duplicate ids collapse');
        $this->json('POST', '/api/auth/login', ['login' => 'ANNA@test.ru', 'password' => 'secret', 'type' => 'teacher']);
        self::assertResponseStatusCodeSame(200);
    }

    public function testUpdateAcceptsInfoAndKeepsThePasswordWhenNull(): void
    {
        $token = $this->tokenAs('admin');
        $this->json('POST', '/api/teachers', $this->form(), $token);

        // The whole form is sent, with null for empty controls; `info` is the model's name for the text.
        $this->json('PATCH', '/api/teachers/1', $this->form([
            'password' => null, 'description' => null, 'info' => 'Новый текст', 'birthday' => null, 'sex' => '', 'phone' => '',
        ]), $token);

        self::assertResponseStatusCodeSame(200);
        $card = $this->json('GET', '/api/teachers/1', token: $token);
        self::assertSame('Новый текст', $card['description']);
        self::assertNull($card['birthday']);
        self::assertNull($card['sex']);
        self::assertNull($card['phone']);
        $this->json('POST', '/api/auth/login', ['login' => 'anna@test.ru', 'password' => 'secret', 'type' => 'teacher']);
        self::assertResponseStatusCodeSame(200);
    }

    public function testLinksAreReplaced(): void
    {
        $lang = $this->data->lang();
        $german = $this->data->lang('Немецкий');
        $token = $this->tokenAs('admin');
        $this->json('POST', '/api/teachers', $this->form(['langs' => [$lang->getId()]]), $token);

        $this->json('PATCH', '/api/teachers/1', $this->form(['langs' => [$german->getId()]]), $token);

        self::assertSame([2], $this->json('GET', '/api/teachers/1', token: $token)['langs']);
    }

    public function testValidation(): void
    {
        $token = $this->tokenAs('admin');

        foreach ([
            [$this->form(['name' => '']), 'Введите имя'],
            [$this->form(['email' => 'nope']), 'Некорректный email'],
            [$this->form(['password' => null]), 'Введите пароль'],
            [$this->form(['sex' => 'other']), 'Неизвестный пол'],
            [$this->form(['birthday' => ['year' => 2026, 'month' => 2, 'day' => 30]]), 'Некорректная дата'],
            [$this->form(['courses' => [99]]), 'Курс не найден(а)'],
            [$this->form(['langs' => ['x']]), 'Некорректный список'],
        ] as [$form, $error]) {
            self::assertSame(['error' => $error], $this->json('POST', '/api/teachers', $form, $token), $error);
            self::assertResponseStatusCodeSame(400);
        }
    }

    public function testDuplicateEmailIs409EvenForHiddenTeachers(): void
    {
        $hidden = $this->data->teacher('anna@test.ru');
        $hidden->markDeleted();
        $this->em()->flush();

        $response = $this->json('POST', '/api/teachers', $this->form(), $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(409);
        self::assertSame(['error' => 'Педагог с email anna@test.ru уже есть'], $response);
    }

    public function testDeleteHidesTheTeacherAndSignsThemOut(): void
    {
        $teacher = $this->data->teacher();
        $teacherToken = $this->tokenFor($teacher);
        $this->data->group($teacher, status: 'archive');
        $id = $teacher->getId();

        $this->json('DELETE', '/api/teachers/'.$id, token: $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(200);
        $this->em()->clear();
        self::assertTrue($this->em()->find(Teacher::class, $id)->isDeleted(), 'the row stays');
        $this->json('GET', '/api/auth/me', token: $teacherToken);
        self::assertResponseStatusCodeSame(401);
        $this->json('GET', '/api/teachers/'.$id, token: $this->tokenAs('admin'));
        self::assertResponseStatusCodeSame(404);
        $this->json('DELETE', '/api/teachers/'.$id, token: $this->tokenAs('admin'));
        self::assertResponseStatusCodeSame(404);
    }

    public function testTeacherWithRunningGroupsIsNotDeleted(): void
    {
        $teacher = $this->data->teacher();
        $this->data->group($teacher, status: 'work');
        $this->data->group($teacher, status: 'archive');

        $response = $this->json('DELETE', '/api/teachers/'.$teacher->getId(), token: $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(409);
        self::assertSame(['error' => 'Педагога нельзя удалить: он ведёт группы (1). Передайте их другому педагогу или архивируйте'], $response);
    }

    public function testUnknownTeacherIs404(): void
    {
        $this->json('PATCH', '/api/teachers/99', $this->form(), $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(404);
    }
}
