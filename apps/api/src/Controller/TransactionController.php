<?php

namespace App\Controller;

use App\Dto\TransactionRequest;
use App\Entity\Student;
use App\Entity\Transaction;
use App\Entity\User;
use App\Enum\StaffRole;
use App\Enum\TransactionEntity;
use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Http\Input;
use App\Repository\TransactionRepository;
use App\Security\Permission;
use App\Security\Voter\StudentVoter;
use App\Security\Voter\UserVoter;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Payments and balances of students and corporate users (docs/api-spec.md §6.11, §7.3).
 *  - a student's: admins, managers and the student itself;
 *  - a corporate user's: admins, managers and that user (Voter\UserVoter, 404 otherwise);
 *  - adding and deleting: admins and managers.
 *
 * `transactions.entity_id` has no foreign key: the record in the path is loaded before every write.
 */
#[Route(requirements: ['id' => '\d+'])]
final class TransactionController
{
    public function __construct(
        private readonly TransactionRepository $transactions,
        private readonly EntityManagerInterface $em,
    ) {
    }

    #[Route('/transactions/student/{id}', name: 'transactions_student', methods: ['GET'])]
    #[IsGranted(Permission::STUDENT_BALANCE_VIEW)]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function student(Student $student): ApiJsonResponse
    {
        return LookupController::list($this->transactions->findByStudent($student));
    }

    #[Route('/students/{id}/balance', name: 'students_balance', methods: ['GET'])]
    #[IsGranted(Permission::STUDENT_BALANCE_VIEW)]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function studentBalance(Student $student): ApiJsonResponse
    {
        return new ApiJsonResponse(['balance' => $this->transactions->studentBalance($student)]);
    }

    #[Route('/transactions/student/{id}', name: 'transactions_student_add', methods: ['POST'])]
    #[IsGranted(Permission::TRANSACTIONS_MANAGE)]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function addToStudent(Student $student, #[MapRequestPayload(validationFailedStatusCode: 400)] TransactionRequest $request): ApiJsonResponse
    {
        return $this->add(TransactionEntity::Student, (int) $student->getId(), $request);
    }

    /** The company's own rows and those of its employees; the client adds the student names. */
    #[Route('/transactions/corporate-user/{id}', name: 'transactions_corporate', methods: ['GET'])]
    #[IsGranted(UserVoter::VIEW, subject: 'user', statusCode: 404)]
    public function corporate(User $user): ApiJsonResponse
    {
        $this->assertCorporate($user);

        return LookupController::list($this->transactions->findByCorporateUser($user));
    }

    #[Route('/transactions/corporate-user/{id}/balance', name: 'transactions_corporate_balance', methods: ['GET'])]
    #[IsGranted(UserVoter::VIEW, subject: 'user', statusCode: 404)]
    public function corporateBalance(User $user): ApiJsonResponse
    {
        $this->assertCorporate($user);

        return new ApiJsonResponse(['balance' => $this->transactions->corporateBalance($user)]);
    }

    #[Route('/transactions/user/{id}', name: 'transactions_user_add', methods: ['POST'])]
    #[IsGranted(Permission::TRANSACTIONS_MANAGE)]
    public function addToUser(User $user, #[MapRequestPayload(validationFailedStatusCode: 400)] TransactionRequest $request): ApiJsonResponse
    {
        $this->assertCorporate($user);

        return $this->add(TransactionEntity::User, (int) $user->getId(), $request);
    }

    #[Route('/transactions/{id}', name: 'transactions_delete', methods: ['DELETE'])]
    #[IsGranted(Permission::TRANSACTIONS_MANAGE)]
    public function delete(Transaction $transaction): ApiJsonResponse
    {
        $this->em->remove($transaction);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    private function add(TransactionEntity $entity, int $entityId, TransactionRequest $request): ApiJsonResponse
    {
        $transaction = (new Transaction($entity, $entityId, new \DateTimeImmutable()))
            ->setType($request->transactionType())
            ->setValue($request->amount())
            ->setDescription(Input::text($request->description));
        $this->em->persist($transaction);
        $this->em->flush();

        return ApiJsonResponse::created((int) $transaction->getId());
    }

    /** Only corporate users have a balance. */
    private function assertCorporate(User $user): void
    {
        if (StaffRole::Corporate !== $user->getRole()) {
            throw ApiException::notFound('Корпоративный пользователь не найден');
        }
    }
}
