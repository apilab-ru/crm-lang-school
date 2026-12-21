<?php

namespace App\Controller;

use App\Dto\GroupRequest;
use App\Entity\Course;
use App\Entity\Group;
use App\Entity\Lang;
use App\Entity\Level;
use App\Entity\Student;
use App\Entity\Teacher;
use App\Enum\GroupStatus;
use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Http\Input;
use App\Repository\GroupRepository;
use App\Repository\StudentRepository;
use App\Security\AccessScope;
use App\Security\AccountUser;
use App\Security\Permission;
use App\Security\Voter\GroupVoter;
use App\Security\Voter\TeacherVoter;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Attribute\MapQueryParameter;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Groups and their members (docs/api-spec.md §6.5).
 *  - list and card: every role, scoped by AccessScope (404 for groups the caller can't see);
 *  - create, update, delete, archive: admins and managers;
 *  - members: admins, managers and the group's teacher (Voter\GroupVoter::MANAGE).
 */
#[Route(requirements: ['id' => '\d+', 'studentId' => '\d+'])]
final class GroupController
{
    public function __construct(
        private readonly GroupRepository $groups,
        private readonly StudentRepository $students,
        private readonly AccessScope $scope,
        private readonly EntityManagerInterface $em,
    ) {
    }

    /**
     * All statuses: the client hides archived groups itself. `?corporate_manager=` narrows the list
     * to groups with that corporate user's employees (the corporate cabinet); it never widens the scope.
     */
    #[Route('/groups', name: 'groups_list', methods: ['GET'])]
    public function list(
        #[CurrentUser] AccountUser $me,
        #[MapQueryParameter(name: 'corporate_manager', filter: \FILTER_VALIDATE_INT)] ?int $corporateManager = null,
    ): ApiJsonResponse {
        return LookupController::list($this->groups->findScoped($this->scope->groupIds($me), $corporateManager));
    }

    #[Route('/groups/{id}', name: 'groups_show', methods: ['GET'])]
    #[IsGranted(GroupVoter::VIEW, subject: 'group', statusCode: 404)]
    public function show(Group $group): ApiJsonResponse
    {
        return new ApiJsonResponse($group->toClient());
    }

    #[Route('/groups', name: 'groups_create', methods: ['POST'])]
    #[IsGranted(Permission::GROUPS_MANAGE)]
    public function create(#[MapRequestPayload(validationFailedStatusCode: 400)] GroupRequest $request): ApiJsonResponse
    {
        $group = $this->fill(new Group(), $request);
        $this->em->persist($group);
        $this->em->flush();

        return ApiJsonResponse::created((int) $group->getId());
    }

    #[Route('/groups/{id}', name: 'groups_update', methods: ['PATCH'])]
    #[IsGranted(Permission::GROUPS_MANAGE)]
    public function update(Group $group, #[MapRequestPayload(validationFailedStatusCode: 400)] GroupRequest $request): ApiJsonResponse
    {
        $this->fill($group, $request);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    /** Archiving is the normal path; a group with recorded attendance can't be deleted (§7.5). */
    #[Route('/groups/{id}', name: 'groups_delete', methods: ['DELETE'])]
    #[IsGranted(Permission::GROUPS_MANAGE)]
    public function delete(Group $group): ApiJsonResponse
    {
        $lessons = $this->groups->attendanceCount($group);
        if ($lessons > 0) {
            throw ApiException::conflict(sprintf('Группу нельзя удалить: в ней отмечены занятия (%d). Переведите её в архив', $lessons));
        }

        $this->em->remove($group);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    /** Archive sets `archive`, restore sets `recruiting`; any status is accepted. */
    #[Route('/groups/{id}/status/{status}', name: 'groups_status', methods: ['PATCH'])]
    #[IsGranted(Permission::GROUPS_MANAGE)]
    public function status(Group $group, string $status): ApiJsonResponse
    {
        $group->setStatus(GroupStatus::tryFrom($status) ?? throw ApiException::badRequest('Неизвестный статус группы'));
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    /**
     * Visible members, scoped like GET students: a corporate user sees only its own employees,
     * a student only itself. Hidden students are not listed.
     */
    #[Route('/groups/{id}/students', name: 'groups_students', methods: ['GET'])]
    #[IsGranted(GroupVoter::VIEW, subject: 'group', statusCode: 404)]
    public function students(Group $group, #[CurrentUser] AccountUser $me): ApiJsonResponse
    {
        return new ApiJsonResponse($this->students->cards($this->groups->members($group, $this->scope->studentIds($me))));
    }

    /** Enrolling twice is a no-op (§7.2). */
    #[Route('/groups/{id}/students/{studentId}', name: 'groups_students_add', methods: ['POST'])]
    #[IsGranted(GroupVoter::VIEW, subject: 'group', statusCode: 404)]
    #[IsGranted(GroupVoter::MANAGE, subject: 'group')]
    public function addStudent(Group $group, int $studentId): ApiJsonResponse
    {
        $this->groups->addMember($group, $this->visibleStudent($studentId));

        return ApiJsonResponse::ok();
    }

    /** Attendance and payments stay (§7.2). Removing a student who isn't a member is a no-op. */
    #[Route('/groups/{id}/students/{studentId}', name: 'groups_students_remove', methods: ['DELETE'])]
    #[IsGranted(GroupVoter::VIEW, subject: 'group', statusCode: 404)]
    #[IsGranted(GroupVoter::MANAGE, subject: 'group')]
    public function removeStudent(Group $group, int $studentId): ApiJsonResponse
    {
        $student = $this->em->find(Student::class, $studentId) ?? throw ApiException::notFound('Ученик не найден');
        $this->groups->removeMember($group, $student);

        return ApiJsonResponse::ok();
    }

    /** The teacher's groups with `students_count` (§5.4, §9 #3): admins, managers, the teacher itself. */
    #[Route('/teachers/{id}/groups', name: 'teachers_groups', methods: ['GET'])]
    #[IsGranted(TeacherVoter::VIEW, subject: 'teacher', statusCode: 404)]
    public function teacherGroups(Teacher $teacher): ApiJsonResponse
    {
        $groups = $this->groups->findByTeacher($teacher);
        $counts = $this->groups->studentCounts(array_map(static fn (Group $g): int => (int) $g->getId(), $groups));

        return new ApiJsonResponse(array_map(
            static fn (Group $g): array => $g->toClient() + ['students_count' => $counts[$g->getId()] ?? 0],
            $groups,
        ));
    }

    private function visibleStudent(int $id): Student
    {
        $student = $this->em->find(Student::class, $id);
        if (null === $student || $student->isDeleted()) {
            throw ApiException::notFound('Ученик не найден');
        }

        return $student;
    }

    private function fill(Group $group, GroupRequest $request): Group
    {
        $teacher = $this->em->find(Teacher::class, $request->teacherId());
        if (null === $teacher || $teacher->isDeleted()) {
            throw ApiException::badRequest('Педагог не найден');
        }
        $levelId = $request->levelId();
        $courseId = $request->courseId();

        return $group
            ->setName((string) Input::text($request->name))
            ->setStatus($request->statusOrDefault())
            ->setLang($this->em->find(Lang::class, $request->langId()) ?? throw ApiException::badRequest('Язык не найден'))
            ->setTeacher($teacher)
            ->setLevel(null === $levelId ? null : ($this->em->find(Level::class, $levelId) ?? throw ApiException::badRequest('Уровень не найден')))
            ->setCourse(null === $courseId ? null : ($this->em->find(Course::class, $courseId) ?? throw ApiException::badRequest('Курс не найден')))
            ->setDateStart($request->date_start?->toDate())
            ->setDateEnd($request->date_end?->toDate())
            ->setCost($request->cost())
            ->setNote(Input::text($request->note))
            ->setAddress(Input::text($request->address))
            ->setTypeVisit($request->typeVisitOrNull());
    }
}
