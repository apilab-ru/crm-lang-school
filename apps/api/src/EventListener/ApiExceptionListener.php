<?php

namespace App\EventListener;

use App\Http\ApiException;
use Doctrine\DBAL\Exception\ForeignKeyConstraintViolationException;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Psr\Log\LoggerInterface;
use Symfony\Component\Security\Core\Authorization\Voter\VoterInterface;
use Symfony\Component\Security\Core\Exception\AccessDeniedException;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use App\Http\ApiJsonResponse;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\Validator\Exception\ValidationFailedException;

/**
 * Turns every exception under /api into the error format of docs/api-spec.md §3:
 * a non-2xx status and {"error": "<user-facing Russian message>"}.
 * Raw SQL errors are never sent to the client.
 */
#[AsEventListener]
final class ApiExceptionListener
{
    private const DEFAULT_MESSAGES = [
        400 => 'Некорректный запрос',
        401 => 'Требуется авторизация',
        403 => 'Нет доступа',
        404 => 'Не найдено',
        405 => 'Метод не поддерживается',
        409 => 'Конфликт данных',
        415 => 'Ожидается JSON',
        422 => 'Некорректные данные',
        429 => 'Слишком много запросов, попробуйте позже',
    ];

    public function __construct(
        private readonly LoggerInterface $logger,
        #[Autowire('%kernel.debug%')] private readonly bool $debug,
    ) {
    }

    public function __invoke(ExceptionEvent $event): void
    {
        if (!str_starts_with($event->getRequest()->getPathInfo(), '/api')) {
            return;
        }

        $exception = $event->getThrowable();
        [$status, $message] = $this->describe($exception);

        if ($status >= 500) {
            $this->logger->error($exception->getMessage(), ['exception' => $exception]);
        }

        $body = ['error' => $message];
        if ($this->debug && $status >= 500) {
            $body['debug'] = $exception::class.': '.$exception->getMessage();
        }

        $headers = $exception instanceof HttpExceptionInterface ? $exception->getHeaders() : [];
        $event->setResponse(new ApiJsonResponse($body, $status, $headers));
    }

    /** @return array{int, string} */
    private function describe(\Throwable $exception): array
    {
        if ($exception instanceof ApiException) {
            return [$exception->getStatusCode(), $exception->getMessage()];
        }

        $validation = $this->findValidationFailure($exception);
        if (null !== $validation) {
            return [400, $this->validationMessage($validation)];
        }

        if ($exception instanceof UniqueConstraintViolationException) {
            return [409, 'Запись с такими данными уже существует'];
        }

        if ($exception instanceof ForeignKeyConstraintViolationException) {
            return [409, 'Запись используется в других данных'];
        }

        $reason = $this->denialReason($exception);
        if (null !== $reason) {
            return [403, $reason];
        }

        if ($exception instanceof HttpExceptionInterface) {
            $status = $exception->getStatusCode();

            return [$status, self::DEFAULT_MESSAGES[$status] ?? 'Ошибка запроса'];
        }

        return [500, 'Внутренняя ошибка сервера'];
    }

    /**
     * The Russian reasons voters gave for an #[IsGranted] denial (Vote::addReason()),
     * so the client can show why. Null when there are none.
     */
    private function denialReason(\Throwable $exception): ?string
    {
        for ($e = $exception; null !== $e; $e = $e->getPrevious()) {
            if ($e instanceof AccessDeniedException && null !== $decision = $e->getAccessDecision()) {
                $reasons = [];
                foreach ($decision->votes as $vote) {
                    if (VoterInterface::ACCESS_DENIED === $vote->result) {
                        array_push($reasons, ...$vote->reasons);
                    }
                }

                return $reasons ? implode(' ', array_unique($reasons)) : null;
            }
        }

        return null;
    }

    private function findValidationFailure(\Throwable $exception): ?ValidationFailedException
    {
        for ($e = $exception; null !== $e; $e = $e->getPrevious()) {
            if ($e instanceof ValidationFailedException) {
                return $e;
            }
        }

        return null;
    }

    private function validationMessage(ValidationFailedException $exception): string
    {
        $messages = [];
        foreach ($exception->getViolations() as $violation) {
            // Type mismatches come from the serializer with English messages.
            $messages[] = str_starts_with($violation->getMessageTemplate(), 'This value should be of type')
                || str_starts_with($violation->getMessageTemplate(), 'This value was of an unexpected type')
                ? sprintf('Поле «%s» имеет неверный тип', $violation->getPropertyPath())
                : (string) $violation->getMessage();
        }

        return implode(' ', array_unique($messages)) ?: self::DEFAULT_MESSAGES[400];
    }
}
