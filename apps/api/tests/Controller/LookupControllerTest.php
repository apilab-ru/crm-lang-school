<?php

namespace App\Tests\Controller;

use App\Entity\AttendanceStatus;
use App\Entity\Category;
use App\Entity\Level;
use App\Entity\Source;
use App\Tests\DatabaseTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class LookupControllerTest extends DatabaseTestCase
{
    #[DataProvider('roles')]
    public function testEveryRoleReadsTheLookups(string $role): void
    {
        $em = $this->em();
        $em->persist((new Level())->setName('A1'));
        $em->persist((new Source())->setName('Instagram'));
        $em->persist((new Category())->setName('Школьники')->setAge(17));
        $em->persist((new AttendanceStatus())->setName('Посетил'));
        $em->persist((new AttendanceStatus())->setName('Болел')->setCharge(false));
        $em->flush();
        $token = $this->tokenAs($role);

        self::assertSame([['id' => 1, 'name' => 'A1']], $this->json('GET', '/api/levels', token: $token));
        self::assertSame([['id' => 1, 'name' => 'Instagram']], $this->json('GET', '/api/sources', token: $token));
        self::assertSame([['id' => 1, 'name' => 'Школьники', 'age' => 17]], $this->json('GET', '/api/categories', token: $token));
        self::assertSame([
            ['id' => 1, 'name' => 'Посетил', 'charge' => true],
            ['id' => 2, 'name' => 'Болел', 'charge' => false],
        ], $this->json('GET', '/api/attendances/statuses', token: $token));
    }

    public function testLookupsNeedAToken(): void
    {
        $this->json('GET', '/api/levels');

        self::assertResponseStatusCodeSame(401);
    }
}
