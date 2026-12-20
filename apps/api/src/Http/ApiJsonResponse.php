<?php

namespace App\Http;

use Symfony\Component\HttpFoundation\JsonResponse;

/**
 * JSON response that keeps Cyrillic and slashes readable (no \uXXXX escapes).
 */
class ApiJsonResponse extends JsonResponse
{
    public function __construct(mixed $data = null, int $status = 200, array $headers = [], bool $json = false)
    {
        $this->encodingOptions = self::DEFAULT_ENCODING_OPTIONS | \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES;

        parent::__construct($data, $status, $headers, $json);
    }

    /** Create endpoints return the new id (docs/api-spec.md §1.4); the client chains calls with it. */
    public static function created(int $id): self
    {
        return new self(['success' => true, 'id' => $id]);
    }

    /** Update and delete endpoints return BaseResponse. */
    public static function ok(): self
    {
        return new self(['success' => true]);
    }
}
