<?php

namespace App\Controller;

use App\Dto\LinksRequest;
use App\Dto\StudentRequest;
use App\Dto\TeacherLoyaltyRequest;
use App\Entity\Category;
use App\Entity\Course;
use App\Entity\Group;
use App\Entity\Lang;
use App\Entity\Level;
use App\Entity\Student;
use App\Entity\Teacher;
use App\Entity\User;
use App\Enum\AuthType;
use App\Enum\LinkEntity;
use App\Enum\StaffRole;
use App\Enum\StudentType;
use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Http\Input;
use App\Repository\ApiTokenRepository;
use App\Repository\GroupRepository;
use App\Repository\LinkRepository;
use App\Repository\StudentRepository;
use App\Security\AccessScope;
use App\Security\AccountPasswords;
use App\Security\AccountUser;
use App\Security\Permission;
use App\Security\Voter\StudentVoter;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Students, their courses, teacher marks and manuals (docs/api-spec.md §6.3, §6.4).
 *  - reading a student: Voter\StudentVoter (404 for students the caller can't see);
 *  - create, update, delete, courses: admins and managers.
 *
 * A student is hidden, not removed (decision D2): attendance and payments keep pointing to them.
 */
#[Route(requirements: ['id' => '\d+', 'courseId' => '\d+'])]
final class StudentController
{
    private const DEFAULT_LOYALTY = 5;

    public function __construct(
        private readonly StudentRepository $students,
        private readonly GroupRepository $groups,
        private readonly LinkRepository $links,
        private readonly ApiTokenRepository $tokens,
        private readonly AccountPasswords $passwords,
        private readonly AccessScope $scope,
        private readonly EntityManagerInterface $em,
    ) {
    }

    #[Route('/students', name: 'students_list', methods: ['GET'])]
    #[IsGranted(Permission::STUDENTS_LIST)]
    public function list(#[CurrentUser] AccountUser $me): ApiJsonResponse
    {
        return new ApiJsonResponse($this->students->cards($this->students->findScoped($this->scope->studentIds($me))));
    }

    #[Route('/students/{id}', name: 'students_show', methods: ['GET'])]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function show(Student $student): ApiJsonResponse
    {
        return new ApiJsonResponse($this->students->cards([$student])[0]);
    }

    #[Route('/students', name: 'students_create', methods: ['POST'])]
    #[IsGranted(Permission::STUDENTS_MANAGE)]
    public function create(#[MapRequestPayload(validationFailedStatusCode: 400)] StudentRequest $request): ApiJsonResponse
    {
        $groups = [];
        foreach ($request->groupIds() as $groupId) {
            $groups[] = $this->em->find(Group::class, $groupId) ?? throw ApiException::badRequest('Группа не найдена');
        }

        $student = (new Student())->setLoyalty(self::DEFAULT_LOYALTY);
        $this->em->wrapInTransaction(function () use ($student, $request, $groups): void {
            $this->save($student, $request);
            foreach ($groups as $group) {
                $this->groups->addMember($group, $student);
            }
        });

        return ApiJsonResponse::created((int) $student->getId());
    }

    #[Route('/students/{id}', name: 'students_update', methods: ['PATCH'])]
    #[IsGranted(Permission::STUDENTS_MANAGE)]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function update(Student $student, #[MapRequestPayload(validationFailedStatusCode: 400)] StudentRequest $request): ApiJsonResponse
    {
        $this->em->wrapInTransaction(fn () => $this->save($student, $request));

        return ApiJsonResponse::ok();
    }

    /** Hides the student and signs them out. Their history and memberships stay. */
    #[Route('/students/{id}', name: 'students_delete', methods: ['DELETE'])]
    #[IsGranted(Permission::STUDENTS_MANAGE)]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function delete(Student $student): ApiJsonResponse
    {
        $this->em->wrapInTransaction(function () use ($student): void {
            $student->markDeleted();
            $this->tokens->deleteForAccount(AuthType::Student, (int) $student->getId());
        });

        return ApiJsonResponse::ok();
    }

    /** Current groups with `attendee_count`, the lessons the student visited in each (§5.4). */
    #[Route('/students/{id}/groups', name: 'students_groups', methods: ['GET'])]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function groups(Student $student): ApiJsonResponse
    {
        $visited = $this->students->visitedLessonCounts($student);

        return new ApiJsonResponse(array_map(
            static fn (Group $g): array => $g->toClient() + ['attendee_count' => $visited[$g->getId()] ?? 0],
            $this->groups->findByStudent($student),
        ));
    }

    #[Route('/students/{id}/courses', name: 'students_courses', methods: ['GET'])]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function courses(Student $student): ApiJsonResponse
    {
        return new ApiJsonResponse(array_map(
            static fn (int $courseId): array => ['student_id' => $student->getId(), 'course_id' => $courseId],
            $this->students->courseIds($student),
        ));
    }

    /** Adding a course twice is a no-op. */
    #[Route('/students/{id}/courses/{courseId}', name: 'students_courses_add', methods: ['POST'])]
    #[IsGranted(Permission::STUDENTS_MANAGE)]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function addCourse(Student $student, int $courseId): ApiJsonResponse
    {
        $this->students->addCourse($student, $this->course($courseId));

        return ApiJsonResponse::ok();
    }

    /** Removing a course the student doesn't have is a no-op. */
    #[Route('/students/{id}/courses/{courseId}', name: 'students_courses_remove', methods: ['DELETE'])]
    #[IsGranted(Permission::STUDENTS_MANAGE)]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function removeCourse(Student $student, int $courseId): ApiJsonResponse
    {
        $this->students->removeCourse($student, $this->course($courseId));

        return ApiJsonResponse::ok();
    }

    /** Open to a corporate user too: the client loads the marks together with the groups tab. */
    #[Route('/students/{id}/loyalty', name: 'students_loyalty', methods: ['GET'])]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function loyalty(Student $student): ApiJsonResponse
    {
        return new ApiJsonResponse($this->students->teacherMarks($student));
    }

    /** One mark per teacher, a new one replaces it. A student rates only teachers of its own groups. */
    #[Route('/students/{id}/loyalty', name: 'students_loyalty_save', methods: ['POST'])]
    #[IsGranted(Permission::TEACHER_RATE)]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function saveLoyalty(
        Student $student,
        #[MapRequestPayload(validationFailedStatusCode: 400)] TeacherLoyaltyRequest $request,
        #[CurrentUser] AccountUser $me,
    ): ApiJsonResponse {
        $loyalty = $request->loyalty();
        $teacher = $this->em->find(Teacher::class, $request->teacherId());
        if (null === $teacher || $teacher->isDeleted()) {
            throw ApiException::badRequest('Педагог не найден');
        }
        if (AccessScope::isStudent($me) && !$this->groups->hasTeacher($this->scope->groupIds($me) ?? [], $teacher)) {
            throw ApiException::badRequest('Оценить можно только своего педагога');
        }

        $this->students->rateTeacher($student, $teacher, $loyalty);

        return ApiJsonResponse::ok();
    }

    /** `links`: manuals of the student's courses and of the courses of its groups. `linksStudent`: personal links. */
    #[Route('/students/{id}/manuals', name: 'students_manuals', methods: ['GET'])]
    #[IsGranted(Permission::STUDENT_MANUALS_VIEW)]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function manuals(Student $student): ApiJsonResponse
    {
        $toClient = static fn ($link): array => $link->toClient();

        return new ApiJsonResponse([
            'links' => array_map($toClient, $this->links->findFor(LinkEntity::Course, $this->students->studiedCourseIds($student))),
            'linksStudent' => array_map($toClient, $this->links->findFor(LinkEntity::Student, (int) $student->getId())),
        ]);
    }

    /** Replaces the whole set of personal links. */
    #[Route('/links/student/{id}', name: 'student_links_save', methods: ['POST'])]
    #[IsGranted(Permission::STUDENT_LINKS_EDIT)]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function saveLinks(Student $student, #[MapRequestPayload(validationFailedStatusCode: 400)] LinksRequest $request): ApiJsonResponse
    {
        $this->links->replaceAll(LinkEntity::Student, (int) $student->getId(), $request->links);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    private function course(int $id): Course
    {
        return $this->em->find(Course::class, $id) ?? throw ApiException::notFound('Курс не найден');
    }

    /** Fills and stores the student with its sources; run it in a transaction. */
    private function save(Student $student, StudentRequest $request): void
    {
        $email = $request->normalizedEmail();
        $owner = null === $email ? null : $this->students->findOneBy(['email' => $email]);
        if (null !== $owner && $owner !== $student) {
            throw ApiException::conflict(sprintf('Ученик с email %s уже есть', $email));
        }

        $sourceIds = $request->sourceIds();
        if (!$this->students->sourcesExist($sourceIds)) {
            throw ApiException::badRequest('Источник не найден');
        }

        $type = $request->typeOrDefault();
        $student->setName((string) Input::text($request->name))
            ->setEmail($email)
            ->setType($type)
            ->setPhone(Input::text($request->phone))
            ->setSex($request->sexOrNull())
            ->setBirthday($request->birthday?->toDate())
            ->setAddress(Input::text($request->address))
            ->setLang($this->reference(Lang::class, $request->langId(), 'Язык не найден'))
            ->setLevel($this->reference(Level::class, $request->levelId(), 'Уровень не найден'))
            ->setCategory($this->reference(Category::class, $request->categoryId(), 'Категория не найдена'))
            ->setLoyalty($request->loyalty() ?? $student->getLoyalty())
            ->setParentName(Input::text($request->parent_name))
            ->setParentPhone(Input::text($request->parent_phone))
            ->setSchool(Input::text($request->school))
            ->setPassport(Input::text($request->passport))
            ->setContractNumber(Input::text($request->contract_number))
            ->setCorporateManager(StudentType::Corporate === $type ? $this->corporateManager($request->corporateManagerId()) : null);
        $this->passwords->apply($student, $request->password);

        $this->em->persist($student);
        $this->em->flush();
        $this->students->replaceSources($student, $sourceIds);
    }

    private function corporateManager(?int $id): ?User
    {
        $user = $this->reference(User::class, $id, 'Корпоративный менеджер не найден');
        if (null !== $user && StaffRole::Corporate !== $user->getRole()) {
            throw ApiException::badRequest('Выбранный пользователь не корпоративный');
        }

        return $user;
    }

    /**
     * @template T of object
     *
     * @param class-string<T> $class
     *
     * @return T|null null for an empty id
     */
    private function reference(string $class, ?int $id, string $notFound): ?object
    {
        return null === $id ? null : ($this->em->find($class, $id) ?? throw ApiException::badRequest($notFound));
    }
}
