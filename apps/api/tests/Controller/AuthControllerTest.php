<?php

namespace App\Tests\Controller;

use App\Entity\User;
use App\Enum\StaffRole;
use App\Security\AccountUser;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Tools\SchemaTool;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class AuthControllerTest extends WebTestCase
{
    private KernelBrowser $client;

    protected function setUp(): void
    {
        $this->client = self::createClient();
        $container = self::getContainer();

        /** @var EntityManagerInterface $em */
        $em = $container->get(EntityManagerInterface::class);
        $tool = new SchemaTool($em);
        $metadata = $em->getMetadataFactory()->getAllMetadata();
        $tool->dropSchema($metadata);
        $tool->createSchema($metadata);

        $user = (new User())
            ->setName('Admin')
            ->setEmail('admin@admin.ru')
            ->setRole(StaffRole::Admin);
        $user->setPassword(
            $container->get(UserPasswordHasherInterface::class)->hashPassword(new AccountUser($user), 'secret')
        );
        $em->persist($user);
        $em->flush();
    }

    public function testLoginReturnsTokenAndUser(): void
    {
        $data = $this->login('Admin@Admin.ru', 'secret');

        self::assertResponseIsSuccessful();
        self::assertMatchesRegularExpression('/^[a-f0-9]{64}$/', $data['token']);
        self::assertSame(
            ['id' => 1, 'name' => 'Admin', 'email' => 'admin@admin.ru', 'role' => 'admin', 'photo' => null, 'company' => null],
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

    /**
     * @param array<string, mixed>|null $body
     *
     * @return array<string, mixed>
     */
    private function json(string $method, string $uri, ?array $body = null, ?string $token = null): array
    {
        $server = ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'];
        if (null !== $token) {
            $server['HTTP_AUTHORIZATION'] = 'Bearer '.$token;
        }

        $this->client->request($method, $uri, server: $server, content: null === $body ? null : json_encode($body));

        return json_decode((string) $this->client->getResponse()->getContent(), true, flags: \JSON_THROW_ON_ERROR);
    }
}
