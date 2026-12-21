<?php

namespace App\Tests\Security;

use App\Security\Permission;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Routing\RouterInterface;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Keeps permissions declarative: every API endpoint either has #[IsGranted] or is listed here
 * as open to any signed-in account (or public, see security.yaml access_control).
 */
final class PermissionDeclarationTest extends KernelTestCase
{
    private const OPEN_TO_ANY_ACCOUNT = [
        'auth_login', 'auth_demo', 'auth_me', 'auth_logout', 'health',
        'levels', 'sources', 'categories', 'attendance_statuses',
        'langs_list', 'courses_list', 'courses_show', 'teachers_list',
        'groups_list',
    ];

    public function testEveryEndpointDeclaresWhoMayCallIt(): void
    {
        $undeclared = [];
        foreach (self::getContainer()->get(RouterInterface::class)->getRouteCollection() as $name => $route) {
            $controller = $route->getDefault('_controller');
            if (!\is_string($controller) || !str_starts_with($controller, 'App\\') || \in_array($name, self::OPEN_TO_ANY_ACCOUNT, true)) {
                continue;
            }

            $method = \ReflectionMethod::createFromMethodName($controller);
            if (!$method->getAttributes(IsGranted::class) && !$method->getDeclaringClass()->getAttributes(IsGranted::class)) {
                $undeclared[] = $name;
            }
        }

        self::assertSame([], $undeclared, 'Add #[IsGranted] or list the route in OPEN_TO_ANY_ACCOUNT.');
    }

    public function testTheMatrixUsesKnownRoles(): void
    {
        foreach (Permission::MATRIX as $permission => $roles) {
            self::assertSame([], array_diff($roles, ['admin', 'manager', 'corporate', 'teacher', 'student']), $permission);
        }
    }
}
