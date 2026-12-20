<?php

namespace App\Controller;

use App\Http\ApiJsonResponse;
use App\Repository\AttendanceStatusRepository;
use App\Repository\CategoryRepository;
use App\Repository\LevelRepository;
use App\Repository\SourceRepository;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Read-only lookup lists for any signed-in account (docs/api-spec.md §4, §6.10).
 * The UI has no editor for them; they come with the data.
 */
final class LookupController
{
    #[Route('/levels', name: 'levels', methods: ['GET'])]
    public function levels(LevelRepository $levels): ApiJsonResponse
    {
        return self::list($levels->findBy([], ['id' => 'ASC']));
    }

    #[Route('/sources', name: 'sources', methods: ['GET'])]
    public function sources(SourceRepository $sources): ApiJsonResponse
    {
        return self::list($sources->findBy([], ['id' => 'ASC']));
    }

    #[Route('/categories', name: 'categories', methods: ['GET'])]
    public function categories(CategoryRepository $categories): ApiJsonResponse
    {
        return self::list($categories->findBy([], ['id' => 'ASC']));
    }

    /** Ordered by id: the client uses the first status as the default ("present"). */
    #[Route('/attendances/statuses', name: 'attendance_statuses', methods: ['GET'])]
    public function attendanceStatuses(AttendanceStatusRepository $statuses): ApiJsonResponse
    {
        return self::list($statuses->findBy([], ['id' => 'ASC']));
    }

    /** @param list<object{toClient: callable}> $items */
    public static function list(array $items): ApiJsonResponse
    {
        return new ApiJsonResponse(array_map(static fn ($item) => $item->toClient(), $items));
    }
}
