<?php

namespace App\Tests\Controller;

use App\Entity\Course;
use App\Entity\Link;
use App\Enum\LinkEntity;
use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class CourseControllerTest extends DatabaseTestCase
{
    private const COURSE = ['id' => 1, 'name' => 'Basic English A1', 'lang_id' => 1, 'lessons' => 24,
        'description' => null, 'total_price' => 360];

    #[DataProvider('roles')]
    public function testEveryRoleReadsCourses(string $role): void
    {
        $this->data->course();
        $token = $this->tokenAs($role);

        self::assertSame([self::COURSE], $this->json('GET', '/api/courses', token: $token));
        self::assertSame(self::COURSE, $this->json('GET', '/api/courses/1', token: $token));
    }

    #[DataProvider('roles')]
    public function testOnlyStaffWrites(string $role): void
    {
        $token = $this->tokenAs($role);
        $allowed = \in_array($role, ['admin', 'manager'], true);
        $course = $this->data->course();
        $form = ['name' => 'Rich English B2', 'lang_id' => 1];

        $this->json('POST', '/api/courses', $form, $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
        $this->json('PATCH', '/api/courses/'.$course->getId(), $form, $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
        $this->json('POST', '/api/links/course/'.$course->getId(), ['links' => []], $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
        $this->json('DELETE', '/api/courses/'.$course->getId(), token: $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
    }

    public function testCreateAndUpdateAcceptStringNumbersAndEmptyFields(): void
    {
        $this->data->lang();
        $german = $this->data->lang('Немецкий');
        $token = $this->tokenAs('admin');

        // Number inputs of the client send strings.
        $created = $this->json('POST', '/api/courses', ['name' => 'Всё для профи', 'lang_id' => '1',
            'lessons' => '32', 'total_price' => '480,5', 'description' => 'Текст договора'], $token);
        self::assertSame(['success' => true, 'id' => 1], $created);
        self::assertSame(['id' => 1, 'name' => 'Всё для профи', 'lang_id' => 1, 'lessons' => 32,
            'description' => 'Текст договора', 'total_price' => 480.5], $this->json('GET', '/api/courses/1', token: $token));

        $this->json('PATCH', '/api/courses/1', ['name' => 'Всё для профи', 'lang_id' => $german->getId(),
            'lessons' => '', 'total_price' => null, 'description' => ''], $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame(['id' => 1, 'name' => 'Всё для профи', 'lang_id' => 2, 'lessons' => null,
            'description' => null, 'total_price' => null], $this->json('GET', '/api/courses/1', token: $token));
    }

    public function testValidation(): void
    {
        $this->data->lang();
        $token = $this->tokenAs('admin');

        foreach ([
            [['lang_id' => 1], 'Введите название курса'],
            [['name' => 'A1', 'lang_id' => null], 'Выберите язык'],
            [['name' => 'A1', 'lang_id' => 99], 'Язык не найден'],
            [['name' => 'A1', 'lang_id' => 1, 'lessons' => '2.5'], 'Поле «Занятий» должно быть целым неотрицательным числом'],
            [['name' => 'A1', 'lang_id' => 1, 'total_price' => 'abc'], 'Поле «Цена» должно быть числом'],
            [['name' => 'A1', 'lang_id' => 1, 'total_price' => -1], 'Поле «Цена» должно быть суммой от 0 до 9 999 999 999'],
        ] as [$form, $error]) {
            self::assertSame(['error' => $error], $this->json('POST', '/api/courses', $form, $token), json_encode($form));
            self::assertResponseStatusCodeSame(400);
        }
    }

    public function testUnknownCourseIs404(): void
    {
        $token = $this->tokenAs('admin');

        $this->json('GET', '/api/courses/99', token: $token);
        self::assertResponseStatusCodeSame(404);
        $this->json('GET', '/api/links/course/99', token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    public function testDeleteIsRefusedWhileTheCourseIsUsed(): void
    {
        $course = $this->data->course();
        $this->data->studentCourse($this->data->student(), $course);
        $hidden = $this->data->student()->markDeleted();
        $this->em()->flush();
        $this->data->studentCourse($hidden, $course);

        $response = $this->json('DELETE', '/api/courses/1', token: $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(409);
        self::assertSame(['error' => 'Курс нельзя удалить, он используется: учеников: 1'], $response);
    }

    public function testDeleteRemovesTheCourseLinks(): void
    {
        $course = $this->data->course();
        $other = $this->data->course($course->getLang(), 'Other');
        $token = $this->tokenAs('admin');
        $this->json('POST', '/api/links/course/1', ['links' => [['id' => null, 'name' => 'Учебник', 'link' => 'https://a.ru']]], $token);
        $this->json('POST', '/api/links/course/'.$other->getId(), ['links' => [['id' => null, 'name' => 'Тетрадь', 'link' => 'https://b.ru']]], $token);

        $this->json('DELETE', '/api/courses/1', token: $token);

        self::assertResponseStatusCodeSame(200);
        $this->em()->clear();
        self::assertNull($this->em()->find(Course::class, 1));
        self::assertSame(['Тетрадь'], array_map(static fn (Link $l) => $l->getName(), $this->em()->getRepository(Link::class)->findAll()));
    }

    public function testLinksAreReplacedAsAWholeSet(): void
    {
        $this->data->course();
        $other = $this->data->course($this->em()->find(Course::class, 1)->getLang(), 'Other');
        $token = $this->tokenAs('manager');

        $this->json('POST', '/api/links/course/1', ['links' => [
            ['id' => null, 'name' => 'Учебник', 'link' => 'https://a.ru'],
            ['id' => null, 'name' => 'Аудио', 'link' => 'https://b.ru'],
        ]], $token);
        $this->json('POST', '/api/links/course/'.$other->getId(), ['links' => [['id' => null, 'name' => 'Чужая', 'link' => 'https://c.ru']]], $token);

        // Keep and rename 1, drop 2, add a new one; id 3 belongs to the other course, so it is added as new.
        $response = $this->json('POST', '/api/links/course/1', ['links' => [
            ['id' => 1, 'name' => 'Учебник (новый)', 'link' => 'https://a.ru/v2'],
            ['id' => null, 'name' => 'Видео', 'link' => 'https://d.ru'],
            ['id' => 3, 'name' => 'Попытка', 'link' => 'https://e.ru'],
        ]], $token);

        self::assertSame(['success' => true], $response);
        self::assertSame([
            ['id' => 1, 'name' => 'Учебник (новый)', 'link' => 'https://a.ru/v2'],
            ['id' => 4, 'name' => 'Видео', 'link' => 'https://d.ru'],
            ['id' => 5, 'name' => 'Попытка', 'link' => 'https://e.ru'],
        ], $this->json('GET', '/api/links/course/1', token: $token));
        self::assertSame([['id' => 3, 'name' => 'Чужая', 'link' => 'https://c.ru']],
            $this->json('GET', '/api/links/course/'.$other->getId(), token: $token));
    }

    public function testLinkValidation(): void
    {
        $this->data->course();

        $response = $this->json('POST', '/api/links/course/1', ['links' => [['id' => null, 'name' => '', 'link' => 'https://a.ru']]], $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(400);
        self::assertSame(['error' => 'Введите название ссылки'], $response);
    }

    /** Course manuals: admin, manager, teacher and student read them; corporate users don't (§6.4). */
    #[DataProvider('roles')]
    public function testWhoReadsCourseLinks(string $role): void
    {
        $course = $this->data->course();
        $link = (new Link(LinkEntity::Course, (int) $course->getId()))->setName('Учебник')->setLink('https://a.ru');
        $this->em()->persist($link);
        $this->em()->flush();

        $response = $this->json('GET', '/api/links/course/1', token: $this->tokenAs($role));

        if ('corporate' === $role) {
            self::assertResponseStatusCodeSame(403);
        } else {
            self::assertSame([['id' => 1, 'name' => 'Учебник', 'link' => 'https://a.ru']], $response);
        }
    }
}
