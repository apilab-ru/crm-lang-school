<?php

namespace App\Controller;

use App\Dto\LessonRequest;
use App\Entity\Group;
use App\Entity\Lesson;
use App\Entity\Teacher;
use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Repository\LessonRepository;
use App\Security\Voter\GroupVoter;
use App\Security\Voter\TeacherVoter;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bridge\Doctrine\Attribute\MapEntity;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Group schedule slots (docs/api-spec.md §6.6). Access follows the group (Voter\GroupVoter):
 * read by whoever sees the group (404 otherwise); add, change and delete by admins, managers
 * and the group's teacher.
 */
#[Route('/lessons', name: 'lessons_', requirements: ['id' => '\d+', 'groupId' => '\d+', 'teacherId' => '\d+'])]
final class LessonController
{
    public function __construct(
        private readonly LessonRepository $lessons,
        private readonly EntityManagerInterface $em,
        private readonly Security $security,
    ) {
    }

    #[Route('/group/{groupId}', name: 'group', methods: ['GET'])]
    #[IsGranted(GroupVoter::VIEW, subject: 'group', statusCode: 404)]
    public function byGroup(#[MapEntity(id: 'groupId')] Group $group): ApiJsonResponse
    {
        return LookupController::list($this->lessons->findByGroup($group));
    }

    #[Route('/teacher/{teacherId}', name: 'teacher', methods: ['GET'])]
    #[IsGranted(TeacherVoter::VIEW, subject: 'teacher', statusCode: 404)]
    public function byTeacher(#[MapEntity(id: 'teacherId')] Teacher $teacher): ApiJsonResponse
    {
        return LookupController::list($this->lessons->findByTeacher($teacher));
    }

    #[Route('/group/{groupId}', name: 'create', methods: ['POST'])]
    #[IsGranted(GroupVoter::VIEW, subject: 'group', statusCode: 404)]
    #[IsGranted(GroupVoter::MANAGE, subject: 'group')]
    public function create(
        #[MapEntity(id: 'groupId')] Group $group,
        #[MapRequestPayload(validationFailedStatusCode: 400)] LessonRequest $request,
    ): ApiJsonResponse {
        $lesson = $this->fill((new Lesson())->setGroup($group), $request);
        $this->em->persist($lesson);
        $this->em->flush();

        return ApiJsonResponse::created((int) $lesson->getId());
    }

    #[Route('/{id}', name: 'show', methods: ['GET'])]
    #[IsGranted(GroupVoter::VIEW, subject: static function (array $args): Group { return $args['lesson']->getGroup(); }, statusCode: 404)]
    public function show(Lesson $lesson): ApiJsonResponse
    {
        return new ApiJsonResponse($lesson->toClient());
    }

    /** `group_id` in the body moves the slot; the caller must manage the target group too. */
    #[Route('/{id}', name: 'update', methods: ['PATCH'])]
    #[IsGranted(GroupVoter::VIEW, subject: static function (array $args): Group { return $args['lesson']->getGroup(); }, statusCode: 404)]
    #[IsGranted(GroupVoter::MANAGE, subject: static function (array $args): Group { return $args['lesson']->getGroup(); })]
    public function update(Lesson $lesson, #[MapRequestPayload(validationFailedStatusCode: 400)] LessonRequest $request): ApiJsonResponse
    {
        $targetId = $request->groupId();
        if (null !== $targetId && $targetId !== $lesson->getGroup()->getId()) {
            $target = $this->em->find(Group::class, $targetId);
            if (null === $target || !$this->security->isGranted(GroupVoter::VIEW, $target)) {
                throw ApiException::badRequest('Группа не найдена');
            }
            if (!$this->security->isGranted(GroupVoter::MANAGE, $target)) {
                throw ApiException::forbidden();
            }
            $lesson->setGroup($target);
        }

        $this->fill($lesson, $request);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    #[Route('/{id}', name: 'delete', methods: ['DELETE'])]
    #[IsGranted(GroupVoter::VIEW, subject: static function (array $args): Group { return $args['lesson']->getGroup(); }, statusCode: 404)]
    #[IsGranted(GroupVoter::MANAGE, subject: static function (array $args): Group { return $args['lesson']->getGroup(); })]
    public function delete(Lesson $lesson): ApiJsonResponse
    {
        $this->em->remove($lesson);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    private function fill(Lesson $lesson, LessonRequest $request): Lesson
    {
        // NotNull on both times is checked by the validator before we get here.
        return $lesson
            ->setWhen($request->isRegular(), $request->dayWeek(), $request->date())
            ->setTimes($request->time_start->toTime(), $request->time_end->toTime());
    }
}
