<?php

namespace App\Tests\Controller;

use App\Entity\User;
use App\Enum\StaffRole;
use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class UserControllerTest extends DatabaseTestCase
{
    private const FORM = ['name' => 'Ольга', 'email' => 'Olga@Test.ru', 'role' => 'manager', 'company' => '', 'password' => 'secret'];

    #[DataProvider('roles')]
    public function testOnlyStaffListsUsers(string $role): void
    {
        $response = $this->json('GET', '/api/users', token: $this->tokenAs($role));

        if (\in_array($role, ['admin', 'manager'], true)) {
            self::assertSame([['id' => 1, 'name' => ucfirst($role).' 1', 'email' => $role.'1@test.ru',
                'role' => $role, 'photo' => null, 'company' => null]], $response);
        } else {
            self::assertResponseStatusCodeSame(403);
        }
    }

    #[DataProvider('roles')]
    public function testOnlyStaffWrites(string $role): void
    {
        $token = $this->tokenAs($role);
        $allowed = \in_array($role, ['admin', 'manager'], true);
        $target = $this->data->user(StaffRole::Corporate);

        $this->json('POST', '/api/users', self::FORM, $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
        $this->json('PATCH', '/api/users/'.$target->getId(), ['email' => 'c@test.ru', 'role' => 'corporate'] + self::FORM, $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
        $this->json('DELETE', '/api/users/'.$target->getId(), token: $token);
        self::assertResponseStatusCodeSame($allowed ? 200 : 403);
    }

    public function testCorporateUserReadsOnlyItself(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $other = $this->data->user(StaffRole::Corporate);
        $token = $this->tokenFor($corporate);

        self::assertSame($corporate->toClient(), $this->json('GET', '/api/users/'.$corporate->getId(), token: $token));
        $this->json('GET', '/api/users/'.$other->getId(), token: $token);
        self::assertResponseStatusCodeSame(404);
    }

    public function testTeacherWithTheSameIdIsNotTheUser(): void
    {
        $this->data->user(StaffRole::Corporate);
        $teacher = $this->data->teacher();
        self::assertSame(1, $teacher->getId());

        $this->json('GET', '/api/users/1', token: $this->tokenFor($teacher));

        self::assertResponseStatusCodeSame(404);
    }

    public function testCreateAndUpdate(): void
    {
        $token = $this->tokenAs('admin');

        self::assertSame(['success' => true, 'id' => 2], $this->json('POST', '/api/users', self::FORM, $token));
        self::assertSame(['id' => 2, 'name' => 'Ольга', 'email' => 'olga@test.ru', 'role' => 'manager',
            'photo' => null, 'company' => null], $this->json('GET', '/api/users/2', token: $token));

        // The new user can log in with the e-mail in any case.
        $this->json('POST', '/api/auth/login', ['login' => 'OLGA@test.ru', 'password' => 'secret', 'type' => 'user']);
        self::assertResponseStatusCodeSame(200);

        // The form always sends password: null keeps the old one.
        $this->json('PATCH', '/api/users/2', ['role' => 'corporate', 'company' => 'ООО Ромашка', 'password' => null] + self::FORM, $token);
        self::assertResponseStatusCodeSame(200);
        self::assertSame('ООО Ромашка', $this->json('GET', '/api/users/2', token: $token)['company']);
        $this->json('POST', '/api/auth/login', ['login' => 'olga@test.ru', 'password' => 'secret', 'type' => 'user']);
        self::assertResponseStatusCodeSame(200);

        $this->json('PATCH', '/api/users/2', ['password' => 'new-secret'] + self::FORM, $token);
        $this->json('POST', '/api/auth/login', ['login' => 'olga@test.ru', 'password' => 'secret', 'type' => 'user']);
        self::assertResponseStatusCodeSame(401);
        $this->json('POST', '/api/auth/login', ['login' => 'olga@test.ru', 'password' => 'new-secret', 'type' => 'user']);
        self::assertResponseStatusCodeSame(200);
    }

    public function testValidation(): void
    {
        $token = $this->tokenAs('admin');

        foreach ([
            [['name' => ''] + self::FORM, 'Введите имя'],
            [['email' => 'not-an-email'] + self::FORM, 'Некорректный email'],
            [['role' => 'teacher'] + self::FORM, 'Неизвестная роль'],
            [['password' => null] + self::FORM, 'Введите пароль'],
        ] as [$form, $error]) {
            self::assertSame(['error' => $error], $this->json('POST', '/api/users', $form, $token), json_encode($form));
            self::assertResponseStatusCodeSame(400);
        }
    }

    public function testDuplicateEmailIs409(): void
    {
        $this->data->user(StaffRole::Manager, 'olga@test.ru');
        $other = $this->data->user(StaffRole::Manager);
        $token = $this->tokenAs('admin');

        self::assertSame(['error' => 'Пользователь с email olga@test.ru уже есть'], $this->json('POST', '/api/users', self::FORM, $token));
        self::assertResponseStatusCodeSame(409);
        $this->json('PATCH', '/api/users/'.$other->getId(), self::FORM, $token);
        self::assertResponseStatusCodeSame(409);
        // Saving a user with its own e-mail is fine.
        $this->json('PATCH', '/api/users/1', self::FORM, $token);
        self::assertResponseStatusCodeSame(200);
    }

    public function testManagerCantManageAdmins(): void
    {
        $admin = $this->data->user(StaffRole::Admin);
        $manager = $this->data->user(StaffRole::Manager);
        $other = $this->data->user(StaffRole::Manager);
        $token = $this->tokenFor($manager);
        $denied = ['error' => 'Менеджер не может управлять администраторами'];

        self::assertSame($denied, $this->json('POST', '/api/users', ['role' => 'admin'] + self::FORM, $token));
        self::assertSame($denied, $this->json('PATCH', '/api/users/'.$other->getId(), ['role' => 'admin'] + self::FORM, $token));
        self::assertSame($denied, $this->json('PATCH', '/api/users/'.$admin->getId(), ['role' => 'admin'] + self::FORM, $token));
        self::assertSame($denied, $this->json('DELETE', '/api/users/'.$admin->getId(), token: $token));
        self::assertResponseStatusCodeSame(403);
    }

    public function testNobodyDeletesThemselvesAndTheLastAdminStays(): void
    {
        $admin = $this->data->user(StaffRole::Admin);
        $token = $this->tokenFor($admin);

        self::assertSame(['error' => 'Нельзя удалить самого себя'], $this->json('DELETE', '/api/users/1', token: $token));
        self::assertResponseStatusCodeSame(409);
        self::assertSame(['error' => 'Нельзя снять роль с последнего администратора'],
            $this->json('PATCH', '/api/users/1', ['email' => $admin->getEmail(), 'role' => 'manager'] + self::FORM, $token));
        self::assertResponseStatusCodeSame(409);

        // With a second admin the demotion is allowed.
        $this->data->user(StaffRole::Admin);
        $this->json('PATCH', '/api/users/1', ['email' => $admin->getEmail(), 'role' => 'manager'] + self::FORM, $token);
        self::assertResponseStatusCodeSame(200);
    }

    public function testCorporateUserWithEmployeesOrPaymentsIsNotDeleted(): void
    {
        $corporate = $this->data->user(StaffRole::Corporate);
        $this->data->student(corporateManager: $corporate);
        $token = $this->tokenAs('admin');

        self::assertSame(['error' => 'Пользователя нельзя удалить, с ним связаны: учеников: 1'],
            $this->json('DELETE', '/api/users/1', token: $token));
        self::assertResponseStatusCodeSame(409);
    }

    public function testDeletedUserIsSignedOut(): void
    {
        $manager = $this->data->user(StaffRole::Manager);
        $managerToken = $this->tokenFor($manager);
        $id = $manager->getId();

        $this->json('DELETE', '/api/users/'.$id, token: $this->tokenAs('admin'));
        self::assertResponseStatusCodeSame(200);

        $this->em()->clear();
        self::assertNull($this->em()->find(User::class, $id));
        $this->json('GET', '/api/auth/me', token: $managerToken);
        self::assertResponseStatusCodeSame(401);
    }

    public function testUnknownUserIs404(): void
    {
        $token = $this->tokenAs('admin');

        $this->json('GET', '/api/users/99', token: $token);
        self::assertResponseStatusCodeSame(404);
        $this->json('DELETE', '/api/users/99', token: $token);
        self::assertResponseStatusCodeSame(404);
    }
}
