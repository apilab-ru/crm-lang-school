<?php

namespace App\Controller;

use App\Dto\UserRequest;
use App\Entity\User;
use App\Enum\AuthType;
use App\Enum\StaffRole;
use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Http\Input;
use App\Repository\ApiTokenRepository;
use App\Repository\UserRepository;
use App\Security\AccountPasswords;
use App\Security\AccountUser;
use App\Security\Permission;
use App\Security\Voter\UserVoter;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Staff users (docs/api-spec.md §6.2). Who may do what is declared with #[IsGranted]:
 * Permission::USERS_MANAGE (admins and managers) and Voter\UserVoter (a corporate user sees
 * only itself; a manager can't create, edit, promote to or delete an admin).
 *
 * Data rules stay in the code and answer 409 (§6.2 [recommend]): nobody deletes themselves,
 * the last admin can't be demoted, a corporate user with employees or payments can't be deleted.
 */
#[Route('/users', name: 'users_', requirements: ['id' => '\d+'])]
final class UserController
{

    public function __construct(
        private readonly UserRepository $users,
        private readonly ApiTokenRepository $tokens,
        private readonly AccountPasswords $passwords,
        private readonly EntityManagerInterface $em,
    ) {
    }

    #[Route('', name: 'list', methods: ['GET'])]
    #[IsGranted(Permission::USERS_MANAGE)]
    public function list(): ApiJsonResponse
    {
        return LookupController::list($this->users->findBy([], ['id' => 'ASC']));
    }

    /** 404, not 403, for records the caller may not see: ids of other accounts don't leak. */
    #[Route('/{id}', name: 'show', methods: ['GET'])]
    #[IsGranted(UserVoter::VIEW, subject: 'user', statusCode: 404)]
    public function show(User $user): ApiJsonResponse
    {
        return new ApiJsonResponse($user->toClient());
    }

    /** The second check gets the role sent in the form, after the form is validated. */
    #[Route('', name: 'create', methods: ['POST'])]
    #[IsGranted(Permission::USERS_MANAGE)]
    #[IsGranted(UserVoter::MANAGE, subject: static function (array $args): StaffRole { return $args['request']->staffRole(); })]
    public function create(#[MapRequestPayload(validationFailedStatusCode: 400)] UserRequest $request): ApiJsonResponse
    {
        if (null === $request->password || '' === trim($request->password)) {
            throw ApiException::badRequest('Введите пароль');
        }

        $user = $this->fill(new User(), $request);
        $this->em->persist($user);
        $this->em->flush();

        return ApiJsonResponse::created((int) $user->getId());
    }

    #[Route('/{id}', name: 'update', methods: ['PATCH'])]
    #[IsGranted(Permission::USERS_MANAGE)]
    #[IsGranted(UserVoter::MANAGE, subject: 'user')]
    #[IsGranted(UserVoter::MANAGE, subject: static function (array $args): StaffRole { return $args['request']->staffRole(); })]
    public function update(User $user, #[MapRequestPayload(validationFailedStatusCode: 400)] UserRequest $request): ApiJsonResponse
    {
        if (StaffRole::Admin === $user->getRole() && StaffRole::Admin !== $request->staffRole()
            && $this->users->countAdmins() <= 1) {
            throw ApiException::conflict('Нельзя снять роль с последнего администратора');
        }

        $this->fill($user, $request);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    #[Route('/{id}', name: 'delete', methods: ['DELETE'])]
    #[IsGranted(Permission::USERS_MANAGE)]
    #[IsGranted(UserVoter::MANAGE, subject: 'user')]
    public function delete(User $user, #[CurrentUser] AccountUser $me): ApiJsonResponse
    {
        if (AuthType::User === $me->getAuthType() && $me->getAccount()->getId() === $user->getId()) {
            throw ApiException::conflict('Нельзя удалить самого себя');
        }
        $usage = $this->users->usage($user);
        if (array_sum($usage) > 0) {
            throw ApiException::conflict('Пользователя нельзя удалить, с ним связаны: '.LangController::describeUsage($usage, [
                'students' => 'учеников', 'transactions' => 'платежей',
            ]));
        }

        $this->em->wrapInTransaction(function () use ($user): void {
            $this->tokens->deleteForAccount(AuthType::User, (int) $user->getId());
            $this->em->remove($user);
        });

        return ApiJsonResponse::ok();
    }

    private function fill(User $user, UserRequest $request): User
    {
        $email = $request->normalizedEmail();
        $owner = $this->users->findOneBy(['email' => $email]);
        if (null !== $owner && $owner !== $user) {
            throw ApiException::conflict(sprintf('Пользователь с email %s уже есть', $email));
        }

        $user->setName((string) Input::text($request->name))
            ->setEmail($email)
            ->setRole($request->staffRole())
            ->setCompany(Input::text($request->company));
        $this->passwords->apply($user, $request->password);

        return $user;
    }
}
