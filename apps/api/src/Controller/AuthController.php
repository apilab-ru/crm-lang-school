<?php

namespace App\Controller;

use App\Dto\DemoLoginRequest;
use App\Dto\LoginRequest;
use App\Http\ApiException;
use App\Security\AccountRegistry;
use App\Security\AccountUser;
use App\Security\DemoAccounts;
use App\Security\TokenService;
use Doctrine\ORM\EntityManagerInterface;
use App\Http\ApiJsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

/**
 * Login, current user and logout (docs/api-spec.md §2.2).
 */
#[Route('/auth', name: 'auth_')]
final class AuthController
{
    public function __construct(
        private readonly AccountRegistry $accounts,
        private readonly UserPasswordHasherInterface $hasher,
        private readonly TokenService $tokens,
        private readonly EntityManagerInterface $em,
    ) {
    }

    #[Route('/login', name: 'login', methods: ['POST'])]
    public function login(
        #[MapRequestPayload(validationFailedStatusCode: 400)] LoginRequest $request,
    ): ApiJsonResponse {
        $account = $this->accounts->get($request->authType())?->findAccountByLogin($request->login);

        $user = null === $account ? null : new AccountUser($account);

        if (null === $user || null === $account->getPassword()
            || !$this->hasher->isPasswordValid($user, $request->password)) {
            throw ApiException::unauthorized('Логин или пароль не верны');
        }

        // Legacy MD5 (or outdated) hash: replace it now that we know the password.
        if ($this->hasher->needsRehash($user)) {
            $account->setPassword($this->hasher->hashPassword($user, $request->password));
            $this->em->flush();
        }

        return new ApiJsonResponse([
            'token' => $this->tokens->issue($account),
            'user' => $account->toClient(),
        ]);
    }

    /** Password-less login for the portfolio demo: opens the demo account of the role. */
    #[Route('/demo', name: 'demo', methods: ['POST'])]
    public function demo(
        #[MapRequestPayload(validationFailedStatusCode: 400)] DemoLoginRequest $request,
        DemoAccounts $demoAccounts,
    ): ApiJsonResponse {
        $account = $demoAccounts->find($request->role)
            ?? throw ApiException::notFound('Демо-аккаунт для этой роли недоступен');

        return new ApiJsonResponse([
            'token' => $this->tokens->issue($account),
            'user' => $account->toClient(),
        ]);
    }

    #[Route('/me', name: 'me', methods: ['GET'])]
    public function me(#[CurrentUser] AccountUser $user): ApiJsonResponse
    {
        return new ApiJsonResponse($user->getAccount()->toClient());
    }

    #[Route('/logout', name: 'logout', methods: ['POST'])]
    public function logout(Request $request): ApiJsonResponse
    {
        $header = (string) $request->headers->get('Authorization');
        if (str_starts_with($header, 'Bearer ')) {
            $this->tokens->revoke(substr($header, 7));
        }

        return new ApiJsonResponse(['success' => true]);
    }
}
