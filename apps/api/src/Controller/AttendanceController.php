<?php

namespace App\Controller;

use App\Dto\AttendanceRequest;
use App\Dto\LessonHomeworkRequest;
use App\Entity\AttendanceStatus;
use App\Entity\Group;
use App\Entity\Student;
use App\Entity\Teacher;
use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Http\Input;
use App\Http\Wire\DateDto;
use App\Http\Wire\TimeDto;
use App\Repository\AttendanceRepository;
use App\Repository\TransactionRepository;
use App\Security\AccessScope;
use App\Security\AccountUser;
use App\Security\Permission;
use App\Security\Voter\GroupVoter;
use App\Security\Voter\StudentVoter;
use App\Security\Voter\TeacherVoter;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Attendance, lesson billing and group statistics (docs/api-spec.md §6.7, §7.3, §7.4).
 * Access follows the group (Voter\GroupVoter): read by whoever sees the group, where a student
 * sees only its own marks and a corporate user those of its employees; write by admins, managers
 * and the group's teacher.
 */
#[Route(requirements: ['id' => '\d+'])]
final class AttendanceController
{
    public function __construct(
        private readonly AttendanceRepository $attendance,
        private readonly TransactionRepository $transactions,
        private readonly AccessScope $scope,
        private readonly EntityManagerInterface $em,
        private readonly Security $security,
    ) {
    }

    /** Always 200: a lesson without marks has a null id and an empty list. */
    #[Route(
        '/groups/{id}/attendances/{year}/{month}/{day}/{hour}/{minute}', name: 'groups_attendance', methods: ['GET'],
        requirements: ['year' => '\d{4}', 'month' => '\d{1,2}', 'day' => '\d{1,2}', 'hour' => '\d{1,2}', 'minute' => '\d{1,2}'],
    )]
    #[IsGranted(GroupVoter::VIEW, subject: 'group', statusCode: 404)]
    public function lesson(Group $group, int $year, int $month, int $day, int $hour, int $minute, #[CurrentUser] AccountUser $me): ApiJsonResponse
    {
        if (!checkdate($month, $day, $year) || $hour > 23 || $minute > 59) {
            throw ApiException::badRequest('Некорректная дата');
        }

        return new ApiJsonResponse($this->attendance->lesson(
            $group, new DateDto($year, $month, $day), new TimeDto($hour, $minute), $this->scope->studentIds($me),
        ));
    }

    /**
     * Saves one student's mark and its charge. The client saves after every change, so saving
     * the same mark again must not charge again:
     *  - a mark that gets a status with `charge` (a new mark, or one without such a status before)
     *    creates a payment of the group's current price;
     *  - a mark that already had such a status stays as it is, charged or not: old unpaid marks
     *    and charges deleted by hand don't come back;
     *  - any other status, or none, removes the payment.
     */
    #[Route('/groups/{id}/attendances', name: 'groups_attendance_save', methods: ['POST'])]
    #[IsGranted(GroupVoter::VIEW, subject: 'group', statusCode: 404)]
    #[IsGranted(GroupVoter::MANAGE, subject: 'group')]
    public function save(Group $group, #[MapRequestPayload(validationFailedStatusCode: 400)] AttendanceRequest $request): ApiJsonResponse
    {
        $mark = $request->attendance;
        $studentId = $mark->studentId();
        $statusId = $mark->statusId();
        $status = null === $statusId ? null
            : ($this->em->find(AttendanceStatus::class, $statusId) ?? throw ApiException::badRequest('Статус не найден'));
        $rating = $mark->rating();
        $homework = $mark->homeworkStatusOrNull();

        $this->em->wrapInTransaction(function () use ($group, $request, $mark, $studentId, $status, $rating, $homework): void {
            $lessonId = $this->attendance->lockLesson($group, $request->dateTime->date(), $request->dateTime->time());
            if (!$this->attendance->canBeMarked($group, $lessonId, $studentId)) {
                throw ApiException::badRequest('Ученик не состоит в группе');
            }

            $wasBillable = $this->attendance->isBillable($lessonId, $studentId);
            $markId = $this->attendance->saveMark($lessonId, $studentId, $status?->getId(), $rating, Input::text($mark->comment), $homework);
            if (!$status?->isCharge()) {
                $this->transactions->removeLessonCharge($markId);
            } elseif (!$wasBillable) {
                $this->transactions->chargeLesson($markId, $studentId, $group);
            }
        });

        return ApiJsonResponse::ok();
    }

    /** The homework of a held lesson. The group comes in the body, so its rules are checked here. */
    #[Route('/attendances', name: 'attendance_homework_save', methods: ['POST'])]
    #[IsGranted(Permission::ATTENDANCE_EDIT)]
    public function saveHomework(#[MapRequestPayload(validationFailedStatusCode: 400)] LessonHomeworkRequest $request): ApiJsonResponse
    {
        $group = $this->em->find(Group::class, $request->groupId());
        if (null === $group || !$this->security->isGranted(GroupVoter::VIEW, $group)) {
            throw ApiException::notFound('Группа не найдена');
        }
        if (!$this->security->isGranted(GroupVoter::MANAGE, $group)) {
            throw ApiException::forbidden();
        }

        $this->attendance->saveHomework($group, $request->date, $request->time, Input::text($request->home_work));

        return ApiJsonResponse::ok();
    }

    #[Route('/teachers/{id}/attendances', name: 'teachers_attendances', methods: ['GET'])]
    #[IsGranted(TeacherVoter::VIEW, subject: 'teacher', statusCode: 404)]
    public function heldByTeacher(Teacher $teacher): ApiJsonResponse
    {
        return new ApiJsonResponse($this->attendance->heldBy($teacher));
    }

    /**
     * Only lessons of groups the caller sees: the client takes the group from GET groups
     * and fails on a row whose group is missing there.
     */
    #[Route('/students/{id}/attendances', name: 'students_attendances', methods: ['GET'])]
    #[IsGranted(StudentVoter::VIEW, subject: 'student', statusCode: 404)]
    public function ofStudent(Student $student, #[CurrentUser] AccountUser $me): ApiJsonResponse
    {
        return new ApiJsonResponse($this->attendance->ofStudent($student, $this->scope->groupIds($me)));
    }

    /** The last 30 days, up to today: the client's columns are "Посещения за месяц" and "Результат за месяц". */
    #[Route('/groups/{id}/statistic', name: 'groups_statistic', methods: ['GET'])]
    #[IsGranted(GroupVoter::VIEW, subject: 'group', statusCode: 404)]
    public function statistic(Group $group, #[CurrentUser] AccountUser $me): ApiJsonResponse
    {
        $today = new \DateTimeImmutable('today');

        return new ApiJsonResponse($this->attendance->statistic($group, $this->scope->studentIds($me), $today->modify('-30 days'), $today));
    }
}
