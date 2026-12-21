<?php

namespace App\Http;

use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * An error whose message is safe to show to the user (in Russian).
 * Rendered as {"error": message} by ApiExceptionListener.
 */
class ApiException extends HttpException
{
    public static function badRequest(string $message): self
    {
        return new self(400, $message);
    }

    public static function unauthorized(string $message): self
    {
        return new self(401, $message);
    }

    public static function forbidden(string $message = 'Нет доступа'): self
    {
        return new self(403, $message);
    }

    public static function notFound(string $message = 'Не найдено'): self
    {
        return new self(404, $message);
    }

    public static function conflict(string $message): self
    {
        return new self(409, $message);
    }
}
