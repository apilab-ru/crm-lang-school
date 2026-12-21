<?php

namespace App\Tests\Http;

use App\Http\Wire\DateDto;
use App\Http\Wire\DateTimeDto;
use App\Http\Wire\TimeDto;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Serializer\SerializerInterface;
use Symfony\Component\Validator\Validator\ValidatorInterface;

/** Request payload used to check how nested wire objects are read. */
final class WireFormatPayload
{
    public function __construct(
        public readonly ?DateDto $birthday = null,
        public readonly ?TimeDto $timeStart = null,
        public readonly ?DateTimeDto $dateTime = null,
    ) {
    }
}

final class WireFormatTest extends KernelTestCase
{
    public function testDatesAndTimesSerializeAsIsoStrings(): void
    {
        $at = new \DateTimeImmutable('2026-01-05 09:07:00');

        self::assertSame('"2026-01-05"', json_encode(DateDto::from($at)));
        self::assertSame('"09:07"', json_encode(TimeDto::from($at)));
        self::assertSame('"2026-01-05T09:07:00+00:00"', json_encode(DateTimeDto::from($at)));
        self::assertNull(DateDto::fromNullable(null));
    }

    public function testRoundTrip(): void
    {
        self::assertSame('2026-12-04', (new DateDto(2026, 12, 4))->toDate()->format('Y-m-d'));
        self::assertSame('18:30', (new TimeDto(18, 30))->toTime()->format('H:i'));
        self::assertSame('2026-12-04 18:30', (new DateTimeDto(2026, 12, 4, 18, 30))->toDateTime()->format('Y-m-d H:i'));
        self::assertSame(1110, (new TimeDto(18, 30))->minutes());
    }

    public function testPathDatesAreZeroPadded(): void
    {
        self::assertSame('2026-01-05', DateDto::fromPath('2026-01-05')->toDate()->format('Y-m-d'));
    }

    /** @return iterable<array{string}> */
    public static function invalidPathDates(): iterable
    {
        yield ['2026-02-30'];
        yield ['2026-13-01'];
        yield ['2026-1-5'];
        yield ['26-01-05'];
        yield ['2026/01/05'];
        yield [''];
    }

    #[\PHPUnit\Framework\Attributes\DataProvider('invalidPathDates')]
    public function testInvalidPathDatesAreRejected(string $value): void
    {
        $this->expectException(\InvalidArgumentException::class);
        DateDto::fromPath($value);
    }

    public function testNestedWireObjectsAreReadAndValidated(): void
    {
        self::bootKernel();
        $serializer = self::getContainer()->get(SerializerInterface::class);
        $validator = self::getContainer()->get(ValidatorInterface::class);

        $ok = $serializer->deserialize(
            '{"birthday":"2010-03-31","timeStart":"18:30","dateTime":"2026-12-04T09:00:00.000Z","unknown":1}',
            WireFormatPayload::class,
            'json',
        );
        self::assertSame('2010-03-31', $ok->birthday->toDate()->format('Y-m-d'));
        self::assertSame(18, $ok->timeStart->hour);
        self::assertSame('2026-12-04 09:00', $ok->dateTime->toDateTime()->format('Y-m-d H:i'));
        self::assertCount(0, $validator->validate($ok->birthday));

        $empty = $serializer->deserialize('{"birthday":"","timeStart":null}', WireFormatPayload::class, 'json');
        self::assertNull($empty->birthday);
        self::assertNull($empty->timeStart);

        $bad = $serializer->deserialize('{"birthday":"2026-02-30"}', WireFormatPayload::class, 'json');
        $violations = $validator->validate($bad->birthday);
        self::assertCount(1, $violations);
        self::assertSame('Некорректная дата', $violations[0]->getMessage());

        self::assertCount(2, $validator->validate(new TimeDto(24, 60)));
    }

    /** @return iterable<string, array{string}> */
    public static function otherFormats(): iterable
    {
        yield 'date object' => ['{"birthday":{"year":2026,"month":1,"day":5}}'];
        yield 'date without padding' => ['{"birthday":"2026-1-5"}'];
        yield 'time with seconds' => ['{"timeStart":"18:30:00"}'];
        yield 'moment without offset' => ['{"dateTime":"2026-12-04T09:00:00"}'];
        yield 'moment in another zone' => ['{"dateTime":"2026-12-04T09:00:00+03:00"}'];
    }

    #[\PHPUnit\Framework\Attributes\DataProvider('otherFormats')]
    public function testOtherFormatsAreRefused(string $json): void
    {
        self::bootKernel();
        $this->expectException(\Symfony\Component\Serializer\Exception\NotNormalizableValueException::class);
        self::getContainer()->get(SerializerInterface::class)->deserialize($json, WireFormatPayload::class, 'json');
    }
}
