<?php

namespace App\Controller;

use App\Dto\LeadRequest;
use App\Entity\Lead;
use App\Entity\Student;
use App\Enum\LeadStatus;
use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Http\Input;
use App\Repository\LeadRepository;
use App\Repository\LeadStatusRecordRepository;
use App\Repository\SourceRepository;
use App\Security\AccountUser;
use App\Security\Permission;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Leads (docs/api-spec.md §6.9), for admins and managers. Every change of the status is recorded
 * with the user who made it.
 */
#[Route('/leads', requirements: ['id' => '\d+'])]
#[IsGranted(Permission::LEADS_MANAGE)]
final class LeadController
{
    public function __construct(
        private readonly LeadRepository $leads,
        private readonly LeadStatusRecordRepository $statuses,
        private readonly SourceRepository $sources,
        private readonly EntityManagerInterface $em,
    ) {
    }

    #[Route('', name: 'leads_list', methods: ['GET'])]
    public function list(): ApiJsonResponse
    {
        return new ApiJsonResponse($this->leads->cards());
    }

    #[Route('', name: 'leads_create', methods: ['POST'])]
    public function create(
        #[MapRequestPayload(validationFailedStatusCode: 400)] LeadRequest $request,
        #[CurrentUser] AccountUser $me,
    ): ApiJsonResponse {
        $lead = new Lead();
        $this->em->wrapInTransaction(fn () => $this->save($lead, $request, $me));

        return ApiJsonResponse::created((int) $lead->getId());
    }

    #[Route('/{id}', name: 'leads_update', methods: ['PATCH'])]
    public function update(
        Lead $lead,
        #[MapRequestPayload(validationFailedStatusCode: 400)] LeadRequest $request,
        #[CurrentUser] AccountUser $me,
    ): ApiJsonResponse {
        $this->em->wrapInTransaction(fn () => $this->save($lead, $request, $me));

        return ApiJsonResponse::ok();
    }

    #[Route('/{id}', name: 'leads_delete', methods: ['DELETE'])]
    public function delete(Lead $lead): ApiJsonResponse
    {
        $this->em->remove($lead);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    /** Fills and stores the lead with its sources and status history; run it in a transaction. */
    private function save(Lead $lead, LeadRequest $request, AccountUser $me): void
    {
        $sourceIds = $request->sourceIds();
        if (\count($sourceIds) !== $this->sources->count(['id' => $sourceIds])) {
            throw ApiException::badRequest('Источник не найден');
        }

        $isNew = null === $lead->getId();
        $old = $isNew ? null : $lead->getStatus()->getKey();
        $status = $request->statusOrNull() ?? $old ?? LeadStatus::New;
        $today = new \DateTimeImmutable('today');

        $lead->setName((string) Input::text($request->name))
            ->setPhone(Input::text($request->phone))
            ->setComment(Input::text($request->comment))
            ->setStudent($this->student($request->studentId(), $lead))
            ->setDateCreate($request->date_create?->toDate() ?? ($isNew ? $today : $lead->getDateCreate()))
            ->setDateChange($today);
        if ($status !== $old) {
            $lead->setStatus($this->statuses->findOneBy(['key' => $status])
                ?? throw new \LogicException(sprintf('No lead status "%s".', $status->value)));
        }

        $this->em->persist($lead);
        $this->em->flush();
        $this->leads->replaceSources($lead, $sourceIds);
        if ($status !== $old) {
            $this->leads->recordStatus($lead, (int) $me->getAccount()->getId());
        }
    }

    /** A hidden student can't be linked, but a lead that already points to one can still be saved. */
    private function student(?int $id, Lead $lead): ?Student
    {
        if (null === $id) {
            return null;
        }
        $student = $this->em->find(Student::class, $id);
        if (null === $student || ($student->isDeleted() && $id !== $lead->getStudent()?->getId())) {
            throw ApiException::badRequest('Ученик не найден');
        }

        return $student;
    }
}
