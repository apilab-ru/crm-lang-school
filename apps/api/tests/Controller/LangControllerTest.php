<?php

namespace App\Tests\Controller;

use App\Entity\Lang;
use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class LangControllerTest extends DatabaseTestCase
{
    #[DataProvider('roles')]
    public function testEveryRoleReadsLanguages(string $role): void
    {
        $this->data->lang('Английский')->setColor('#13ade8');
        $this->em()->flush();

        $list = $this->json('GET', '/api/langs', token: $this->tokenAs($role));

        self::assertSame([['id' => 1, 'name' => 'Английский', 'name_dative' => null, 'color' => '#13ade8']], $list);
    }

    #[DataProvider('roles')]
    public function testOnlyStaffWrites(string $role): void
    {
        $token = $this->tokenAs($role);
        $allowed = \in_array($role, ['admin', 'manager'], true);
        $lang = $this->data->lang();

        $this->json('POST', '/api/langs', ['name' => 'Немецкий'], $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
        $this->json('PATCH', '/api/langs/'.$lang->getId(), ['name' => 'Английский'], $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
        $this->json('DELETE', '/api/langs/'.$lang->getId(), token: $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
    }

    public function testCreateUpdateDelete(): void
    {
        $token = $this->tokenAs('manager');

        $created = $this->json('POST', '/api/langs', ['name' => ' Немецкий ', 'name_dative' => '', 'color' => '#FDF401'], $token);
        self::assertSame(['success' => true, 'id' => 1], $created);

        $lang = $this->em()->find(Lang::class, 1);
        self::assertSame(['id' => 1, 'name' => 'Немецкий', 'name_dative' => null, 'color' => '#fdf401'], $lang->toClient());

        // The whole form is sent; unknown keys are ignored.
        $updated = $this->json('PATCH', '/api/langs/1', ['id' => 1, 'name' => 'Немецкий', 'name_dative' => 'немецкому', 'color' => null], $token);
        self::assertSame(['success' => true], $updated);
        $this->em()->clear();
        self::assertSame(['id' => 1, 'name' => 'Немецкий', 'name_dative' => 'немецкому', 'color' => null],
            $this->em()->find(Lang::class, 1)->toClient());

        self::assertSame(['success' => true], $this->json('DELETE', '/api/langs/1', token: $token));
        self::assertSame([], $this->json('GET', '/api/langs', token: $token));
    }

    public function testValidation(): void
    {
        $token = $this->tokenAs('admin');

        self::assertSame(['error' => 'Введите название языка'], $this->json('POST', '/api/langs', ['name' => '  '], $token));
        self::assertResponseStatusCodeSame(400);
        self::assertSame(['error' => 'Цвет должен быть в формате #rrggbb'],
            $this->json('POST', '/api/langs', ['name' => 'Польский', 'color' => 'red'], $token));
        self::assertResponseStatusCodeSame(400);
    }

    public function testUnknownLanguageIs404(): void
    {
        $this->json('PATCH', '/api/langs/99', ['name' => 'X'], $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(404);
    }

    public function testDeleteIsRefusedWhileTheLanguageIsUsed(): void
    {
        $lang = $this->data->lang();
        $this->data->course($lang);
        $this->data->group($this->data->teacher(), $lang);
        $student = $this->data->student()->setLang($lang);
        $this->em()->flush();

        $response = $this->json('DELETE', '/api/langs/'.$lang->getId(), token: $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(409);
        self::assertSame(['error' => 'Язык нельзя удалить, он используется: групп: 1, курсов: 1, учеников: 1'], $response);

    }

    public function testHiddenStudentsDontBlockTheDelete(): void
    {
        $lang = $this->data->lang();
        $student = $this->data->student()->setLang($lang)->markDeleted();
        $this->em()->flush();

        $this->json('DELETE', '/api/langs/'.$lang->getId(), token: $this->tokenAs('admin'));

        self::assertResponseStatusCodeSame(200);
        $this->em()->clear();
        self::assertNull($this->em()->find($student::class, $student->getId())->getLang());
    }
}
