<?php

namespace App\Controller;

use App\Dto\LangRequest;
use App\Entity\Lang;
use App\Http\ApiException;
use App\Http\ApiJsonResponse;
use App\Http\Input;
use App\Repository\LangRepository;
use App\Security\Permission;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Languages (docs/api-spec.md §6.10): anyone signed in reads, admins and managers edit.
 */
#[Route('/langs', name: 'langs_', requirements: ['id' => '\d+'])]
final class LangController
{
    public function __construct(
        private readonly LangRepository $langs,
        private readonly EntityManagerInterface $em,
    ) {
    }

    #[Route('', name: 'list', methods: ['GET'])]
    public function list(): ApiJsonResponse
    {
        return LookupController::list($this->langs->findBy([], ['id' => 'ASC']));
    }

    #[Route('', name: 'create', methods: ['POST'])]
    #[IsGranted(Permission::CATALOG_EDIT)]
    public function create(#[MapRequestPayload(validationFailedStatusCode: 400)] LangRequest $request): ApiJsonResponse
    {
        $lang = $this->fill(new Lang(), $request);
        $this->em->persist($lang);
        $this->em->flush();

        return ApiJsonResponse::created((int) $lang->getId());
    }

    #[Route('/{id}', name: 'update', methods: ['PATCH'])]
    #[IsGranted(Permission::CATALOG_EDIT)]
    public function update(Lang $lang, #[MapRequestPayload(validationFailedStatusCode: 400)] LangRequest $request): ApiJsonResponse
    {
        $this->fill($lang, $request);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    #[Route('/{id}', name: 'delete', methods: ['DELETE'])]
    #[IsGranted(Permission::CATALOG_EDIT)]
    public function delete(Lang $lang): ApiJsonResponse
    {
        $usage = $this->langs->usage($lang);
        if (array_sum($usage) > 0) {
            throw ApiException::conflict('Язык нельзя удалить, он используется: '.self::describeUsage($usage, [
                'groups' => 'групп', 'courses' => 'курсов', 'students' => 'учеников', 'teachers' => 'педагогов',
            ]));
        }

        $this->em->remove($lang);
        $this->em->flush();

        return ApiJsonResponse::ok();
    }

    /**
     * "групп: 2, курсов: 1" for the non-zero counts.
     *
     * @param array<string, int>    $usage
     * @param array<string, string> $labels
     */
    public static function describeUsage(array $usage, array $labels): string
    {
        $parts = [];
        foreach ($usage as $key => $count) {
            if ($count > 0) {
                $parts[] = $labels[$key].': '.$count;
            }
        }

        return implode(', ', $parts);
    }

    private function fill(Lang $lang, LangRequest $request): Lang
    {
        return $lang
            ->setName((string) Input::text($request->name))
            ->setNameDative(Input::text($request->name_dative))
            ->setColor(null === ($color = Input::text($request->color)) ? null : strtolower($color));
    }
}
