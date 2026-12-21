<?php

namespace App\Controller;

use App\Dto\TeacherRequest;
use App\Entity\Teacher;
use App\Enum\AuthType;
use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Http\Input;
use App\Repository\ApiTokenRepository;
use App\Repository\TeacherRepository;
use App\Security\AccessScope;
use App\Security\AccountPasswords;
use App\Security\AccountUser;
use App\Security\Permission;
use App\Security\Voter\TeacherVoter;
use Doctrine\DBAL\Connection;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Teachers (docs/api-spec.md §6.8).
 *  - the list is open to every signed-in role (the group views show the teacher's contacts):
 *    admins and managers get the cards without the id lists, everyone else only public fields;
 *  - the card: admins and managers, and a teacher itself (Voter\TeacherVoter, 404 otherwise);
 *  - create, update, delete: admins and managers.
 *
 * A teacher is hidden, not removed (decision D2): groups and attendance keep pointing to them.
 */
#[Route('/teachers', name: 'teachers_', requirements: ['id' => '\d+'])]
final class TeacherController
{
    /** Tables that the ids of the form must exist in. */
    private const LINK_TABLES = ['courses' => 'courses', 'langs' => 'langs', 'categories' => 'categories'];
    private const LINK_LABELS = ['courses' => 'Курс', 'langs' => 'Язык', 'categories' => 'Категория'];

    public function __construct(
        private readonly TeacherRepository $teachers,
        private readonly ApiTokenRepository $tokens,
        private readonly AccountPasswords $passwords,
        private readonly EntityManagerInterface $em,
        private readonly Connection $db,
    ) {
    }

    #[Route('', name: 'list', methods: ['GET'])]
    public function list(#[CurrentUser] AccountUser $me): ApiJsonResponse
    {
        $rates = $this->teachers->rates();
        $staff = AccessScope::isStaff($me);

        return new ApiJsonResponse(array_map(
            static fn (Teacher $t): array => $staff
                ? $t->toStaffList($rates[$t->getId()] ?? 0.0)
                : $t->toPublic($rates[$t->getId()] ?? 0.0),
            $this->teachers->findVisible(),
        ));
    }

    /** 404, not 403, for cards the caller may not see: ids of other teachers don't leak. */
    #[Route('/{id}', name: 'show', methods: ['GET'])]
    #[IsGranted(TeacherVoter::VIEW, subject: 'teacher', statusCode: 404)]
    public function show(Teacher $teacher): ApiJsonResponse
    {
        return new ApiJsonResponse($teacher->toDetail(
            $this->teachers->rates()[$teacher->getId()] ?? 0.0,
            $this->teachers->links($teacher),
        ));
    }

    #[Route('', name: 'create', methods: ['POST'])]
    #[IsGranted(Permission::TEACHERS_MANAGE)]
    public function create(#[MapRequestPayload(validationFailedStatusCode: 400)] TeacherRequest $request): ApiJsonResponse
    {
        if (null === $request->password || '' === trim($request->password)) {
            throw ApiException::badRequest('Введите пароль');
        }

        $teacher = new Teacher();
        $this->em->wrapInTransaction(function () use ($teacher, $request): void {
            $this->fill($teacher, $request);
            $this->em->persist($teacher);
            $this->em->flush();
            $this->teachers->replaceLinks($teacher, $request->linkIds());
        });

        return ApiJsonResponse::created((int) $teacher->getId());
    }

    #[Route('/{id}', name: 'update', methods: ['PATCH'])]
    #[IsGranted(Permission::TEACHERS_MANAGE)]
    #[IsGranted(TeacherVoter::VIEW, subject: 'teacher', statusCode: 404)]
    public function update(Teacher $teacher, #[MapRequestPayload(validationFailedStatusCode: 400)] TeacherRequest $request): ApiJsonResponse
    {
        $this->em->wrapInTransaction(function () use ($teacher, $request): void {
            $this->fill($teacher, $request);
            $this->em->flush();
            $this->teachers->replaceLinks($teacher, $request->linkIds());
        });

        return ApiJsonResponse::ok();
    }

    /** Hides the teacher and signs them out. 409 while they teach a group that isn't archived. */
    #[Route('/{id}', name: 'delete', methods: ['DELETE'])]
    #[IsGranted(Permission::TEACHERS_MANAGE)]
    #[IsGranted(TeacherVoter::VIEW, subject: 'teacher', statusCode: 404)]
    public function delete(Teacher $teacher): ApiJsonResponse
    {
        $groups = $this->teachers->activeGroupCount($teacher);
        if ($groups > 0) {
            throw ApiException::conflict(sprintf('Педагога нельзя удалить: он ведёт группы (%d). Передайте их другому педагогу или архивируйте', $groups));
        }

        $this->em->wrapInTransaction(function () use ($teacher): void {
            $teacher->markDeleted();
            $this->tokens->deleteForAccount(AuthType::Teacher, (int) $teacher->getId());
        });

        return ApiJsonResponse::ok();
    }

    private function fill(Teacher $teacher, TeacherRequest $request): void
    {
        $email = $request->normalizedEmail();
        $owner = $this->teachers->findByEmail($email);
        if (null !== $owner && $owner !== $teacher) {
            throw ApiException::conflict(sprintf('Педагог с email %s уже есть', $email));
        }

        $this->assertLinksExist($request->linkIds());

        $teacher->setName((string) Input::text($request->name))
            ->setEmail($email)
            ->setPhone(Input::text($request->phone))
            ->setDescription(Input::text($request->text()))
            ->setBirthday($request->birthday?->toDate())
            ->setEmploymentDate($request->employment_date?->toDate())
            ->setSex($request->sexOrNull());
        $this->passwords->apply($teacher, $request->password);
    }

    /** @param array<string, list<int>> $ids */
    private function assertLinksExist(array $ids): void
    {
        foreach (self::LINK_TABLES as $key => $table) {
            if ([] === $ids[$key]) {
                continue;
            }
            $found = (int) $this->db->fetchOne("SELECT COUNT(*) FROM $table WHERE id IN (?)", [$ids[$key]], [\Doctrine\DBAL\ArrayParameterType::INTEGER]);
            if ($found !== \count($ids[$key])) {
                throw ApiException::badRequest(self::LINK_LABELS[$key].' не найден(а)');
            }
        }
    }
}
