<?php

namespace App\Controller;

use App\Dto\CourseRequest;
use App\Dto\LinksRequest;
use App\Entity\Course;
use App\Entity\Lang;
use App\Enum\LinkEntity;
use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Http\Input;
use App\Repository\CourseRepository;
use App\Repository\LinkRepository;
use App\Security\AccessScope;
use App\Security\AccountUser;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Courses and their manual links (docs/api-spec.md §6.4, §6.10).
 * Anyone signed in reads courses; admins and managers edit them.
 */
#[Route(requirements: ['id' => '\d+'])]
final class CourseController
{
    public function __construct(
        private readonly CourseRepository $courses,
        private readonly LinkRepository $links,
        private readonly EntityManagerInterface $em,
    ) {
    }

    #[Route('/courses', name: 'courses_list', methods: ['GET'])]
    public function list(): ApiJsonResponse
    {
        return LookupController::list($this->courses->findBy([], ['id' => 'ASC']));
    }

    #[Route('/courses/{id}', name: 'courses_show', methods: ['GET'])]
    public function show(Course $course): ApiJsonResponse
    {
        return new ApiJsonResponse($course->toClient());
    }

    #[Route('/courses', name: 'courses_create', methods: ['POST'])]
    #[IsGranted('ROLE_STAFF')]
    public function create(#[MapRequestPayload(validationFailedStatusCode: 400)] CourseRequest $request): ApiJsonResponse
    {
        $course = $this->fill(new Course(), $request);
        $this->em->persist($course);
        $this->em->flush();

        return ApiJsonResponse::created((int) $course->getId());
    }

    #[Route('/courses/{id}', name: 'courses_update', methods: ['PATCH'])]
    #[IsGranted('ROLE_STAFF')]
    public function update(Course $course, #[MapRequestPayload(validationFailedStatusCode: 400)] CourseRequest $request): ApiJsonResponse
    {
        $this->fill($course, $request);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    /** Refused while groups, students or teachers use the course; its links go with it. */
    #[Route('/courses/{id}', name: 'courses_delete', methods: ['DELETE'])]
    #[IsGranted('ROLE_STAFF')]
    public function delete(Course $course): ApiJsonResponse
    {
        $usage = $this->courses->usage($course);
        if (array_sum($usage) > 0) {
            throw ApiException::conflict('Курс нельзя удалить, он используется: '.LangController::describeUsage($usage, [
                'groups' => 'групп', 'students' => 'учеников', 'teachers' => 'педагогов',
            ]));
        }

        $this->em->wrapInTransaction(function () use ($course): void {
            $this->links->deleteFor(LinkEntity::Course, (int) $course->getId());
            $this->em->remove($course);
        });

        return ApiJsonResponse::ok();
    }

    /** Course manuals: everyone except corporate users (docs/api-spec.md §6.4, §8). */
    #[Route('/links/course/{id}', name: 'course_links_list', methods: ['GET'])]
    public function links(Course $course, #[CurrentUser] AccountUser $user): ApiJsonResponse
    {
        if (AccessScope::isCorporate($user)) {
            throw ApiException::forbidden();
        }

        return LookupController::list($this->links->findFor(LinkEntity::Course, (int) $course->getId()));
    }

    /** Replaces the whole set of links. */
    #[Route('/links/course/{id}', name: 'course_links_save', methods: ['POST'])]
    #[IsGranted('ROLE_STAFF')]
    public function saveLinks(Course $course, #[MapRequestPayload(validationFailedStatusCode: 400)] LinksRequest $request): ApiJsonResponse
    {
        $this->links->replaceAll(LinkEntity::Course, (int) $course->getId(), $request->links);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    private function fill(Course $course, CourseRequest $request): Course
    {
        $lang = $this->em->find(Lang::class, $request->langId()) ?? throw ApiException::badRequest('Язык не найден');

        return $course
            ->setName((string) Input::text($request->name))
            ->setLang($lang)
            ->setLessons($request->lessons())
            ->setTotalPrice($request->totalPrice())
            ->setDescription(Input::text($request->description));
    }
}
