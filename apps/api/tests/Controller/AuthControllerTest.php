<?php

namespace App\Tests\Controller;

use App\Entity\Student;
use App\Entity\Teacher;
use App\Entity\User;
use App\Enum\StaffRole;
use App\Security\AccountUser;
use App\Tests\DatabaseTestCase;
use Doctrine\ORM\EntityManagerInterface;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class AuthControllerTest extends DatabaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->data->user(StaffRole::Admin, 'admin@admin.ru', 'secret');
    }

    public function testLoginReturnsTokenAndUser(): void
    {
        $data = $this->login('Admin@Admin.ru', 'secret');

        self::assertResponseIsSuccessful();
        self::assertMatchesRegularExpression('/^[a-f0-9]{64}$/', $data['token']);
        self::assertSame(
            ['id' => 1, 'name' => 'Admin 1', 'email' => 'admin@admin.ru', 'role' => 'admin', 'photo' => null, 'company' => null],
            $data['user'],
        );
    }

    public function testLegacyMd5PasswordIsAcceptedAndUpgraded(): void
    {
        $em = self::getContainer()->get(EntityManagerInterface::class);
        $legacy = (new User())
            ->setName('Legacy')
            ->setEmail('legacy@admin.ru')
            ->setRole(StaffRole::Manager)
            ->setPassword(md5('old-secret')); // how the old backend stored passwords
        $em->persist($legacy);
        $em->flush();
        $id = $legacy->getId();

        $this->login('legacy@admin.ru', 'wrong');
        self::assertResponseStatusCodeSame(401);

        $this->login('legacy@admin.ru', 'old-secret');
        self::assertResponseIsSuccessful();

        $em->clear();
        $hash = $em->find(User::class, $id)->getPassword();
        self::assertNotSame(md5('old-secret'), $hash, 'MD5 hash should be replaced after login');
        self::assertTrue(password_verify('old-secret', $hash));

        $this->login('legacy@admin.ru', 'old-secret');
        self::assertResponseIsSuccessful();
    }

    public function testStudentLogin(): void
    {
        $student = $this->data->student('student@mail.ru', 'student-pass');

        $data = $this->login('student@mail.ru', 'student-pass', 'student');
        self::assertResponseIsSuccessful();
        self::assertSame('student', $data['user']['role']);
        self::assertSame($student->getName(), $data['user']['name']);

        $me = $this->json('GET', '/api/auth/me', token: $data['token']);
        self::assertResponseIsSuccessful();
        self::assertSame(['id' => $data['user']['id'], 'name' => $student->getName(), 'email' => 'student@mail.ru', 'role' => 'student', 'photo' => null, 'company' => null], $me);
    }

    public function testTeacherLogin(): void
    {
        $this->data->teacher('teacher@mail.ru', 'teacher-pass');

        $data = $this->login('Teacher@Mail.ru', 'teacher-pass', 'teacher');
        self::assertResponseIsSuccessful();
        self::assertSame('teacher', $data['user']['role']);

        $me = $this->json('GET', '/api/auth/me', token: $data['token']);
        self::assertSame('teacher', $me['role']);
    }

    public function testLoginChecksTheTableOfTheGivenType(): void
    {
        $this->data->student('student@mail.ru', 'student-pass');

        $this->login('student@mail.ru', 'student-pass', 'teacher');
        self::assertResponseStatusCodeSame(401);

        $this->login('student@mail.ru', 'student-pass', 'user');
        self::assertResponseStatusCodeSame(401);
    }

    public function testStudentWithoutPasswordCannotLogIn(): void
    {
        $this->data->student('nopass@mail.ru', null);

        $this->login('nopass@mail.ru', '', 'student');
        self::assertResponseStatusCodeSame(400); // empty password is rejected by validation

        $this->login('nopass@mail.ru', 'anything', 'student');
        self::assertResponseStatusCodeSame(401);
    }

    public function testTokenResolvesToTheRightAccountWhenIdsCollide(): void
    {
        // The staff user from setUp() has id 1; this student gets id 1 in its own table.
        $student = $this->data->student('student@mail.ru', 'student-pass');
        self::assertSame(1, $student->getId());

        $token = $this->login('student@mail.ru', 'student-pass', 'student')['token'];
        $me = $this->json('GET', '/api/auth/me', token: $token);

        self::assertSame('student', $me['role']);
        self::assertSame('student@mail.ru', $me['email']);
    }

    public function testLegacyMd5StudentPasswordIsUpgraded(): void
    {
        $id = $this->data->student('legacy@mail.ru', null)->getId();
        $em = self::getContainer()->get(EntityManagerInterface::class);
        $em->find(Student::class, $id)->setPassword(md5('old-secret'));
        $em->flush();

        $this->login('legacy@mail.ru', 'old-secret', 'student');
        self::assertResponseIsSuccessful();

        $em->clear();
        self::assertTrue(password_verify('old-secret', $em->find(Student::class, $id)->getPassword()));
    }

    public function testHiddenStudentCannotLogInAndLosesTheirToken(): void
    {
        $student = $this->data->student('student@mail.ru', 'student-pass');
        $token = $this->login('student@mail.ru', 'student-pass', 'student')['token'];

        $em = $this->em();
        $em->find(Student::class, $student->getId())->markDeleted();
        $em->flush();

        $this->json('GET', '/api/auth/me', token: $token);
        self::assertResponseStatusCodeSame(401);

        $this->login('student@mail.ru', 'student-pass', 'student');
        self::assertResponseStatusCodeSame(401);
    }

    public function testHiddenTeacherCannotLogIn(): void
    {
        $teacher = $this->data->teacher('teacher@mail.ru', 'teacher-pass');
        $em = $this->em();
        $em->find(Teacher::class, $teacher->getId())->markDeleted();
        $em->flush();

        $this->login('teacher@mail.ru', 'teacher-pass', 'teacher');
        self::assertResponseStatusCodeSame(401);
    }

    #[DataProvider('demoRoles')]
    public function testDemoLoginOpensTheAccountOfTheRole(string $role): void
    {
        $this->data->user(StaffRole::Manager);
        $this->data->teacher();
        $this->data->student();

        $data = $this->json('POST', '/api/auth/demo', ['role' => $role]);
        self::assertResponseIsSuccessful();
        self::assertSame($role, $data['user']['role']);

        $me = $this->json('GET', '/api/auth/me', token: $data['token']);
        self::assertResponseIsSuccessful();
        self::assertSame($data['user'], $me);
    }

    /** @return iterable<string, array{string}> */
    public static function demoRoles(): iterable
    {
        foreach (['admin', 'manager', 'teacher', 'student'] as $role) {
            yield $role => [$role];
        }
    }

    public function testDemoLoginWithoutTheAccountIs404(): void
    {
        $this->json('POST', '/api/auth/demo', ['role' => 'corporate']);

        self::assertResponseStatusCodeSame(404);
    }

    public function testDemoLoginRefusesAnAccountWhoseRoleChanged(): void
    {
        $this->data->user(StaffRole::Admin); // id 2, configured as the demo manager

        $this->json('POST', '/api/auth/demo', ['role' => 'manager']);

        self::assertResponseStatusCodeSame(404);
    }

    public function testDemoLoginWithUnknownRoleIs400(): void
    {
        $this->json('POST', '/api/auth/demo', ['role' => 'boss']);

        self::assertResponseStatusCodeSame(400);
    }

    public function testWrongPasswordIs401(): void
    {
        $data = $this->login('admin@admin.ru', 'wrong');

        self::assertResponseStatusCodeSame(401);
        self::assertSame('Логин или пароль не верны', $data['error']);
    }

    public function testWrongAuthTypeIs401(): void
    {
        $this->login('admin@admin.ru', 'secret', 'teacher');

        self::assertResponseStatusCodeSame(401);
    }

    public function testInvalidPayloadIs400(): void
    {
        $data = $this->json('POST', '/api/auth/login', ['login' => '', 'type' => 'boss']);

        self::assertResponseStatusCodeSame(400);
        self::assertStringContainsString('Введите логин', $data['error']);
        self::assertStringContainsString('Неизвестный тип пользователя', $data['error']);
    }

    public function testMeRequiresToken(): void
    {
        $data = $this->json('GET', '/api/auth/me');

        self::assertResponseStatusCodeSame(401);
        self::assertSame('Требуется авторизация', $data['error']);
    }

    public function testMeWithInvalidTokenIs401(): void
    {
        $this->json('GET', '/api/auth/me', token: 'nope');

        self::assertResponseStatusCodeSame(401);
    }

    public function testMeAndLogout(): void
    {
        $token = $this->login('admin@admin.ru', 'secret')['token'];

        $me = $this->json('GET', '/api/auth/me', token: $token);
        self::assertResponseIsSuccessful();
        self::assertSame('admin@admin.ru', $me['email']);

        $this->json('POST', '/api/auth/logout', token: $token);
        self::assertResponseIsSuccessful();

        $this->json('GET', '/api/auth/me', token: $token);
        self::assertResponseStatusCodeSame(401);
    }

    public function testHealthIsPublic(): void
    {
        $data = $this->json('GET', '/api/health');

        self::assertResponseIsSuccessful();
        self::assertSame('ok', $data['status']);
    }

    public function testUnknownRouteIsJson404(): void
    {
        $data = $this->json('GET', '/api/unknown', token: $this->login('admin@admin.ru', 'secret')['token']);

        self::assertResponseStatusCodeSame(404);
        self::assertSame('Не найдено', $data['error']);
    }

    /** @return array<string, mixed> */
    private function login(string $login, string $password, string $type = 'user'): array
    {
        return $this->json('POST', '/api/auth/login', ['login' => $login, 'password' => $password, 'type' => $type]);
    }
}
