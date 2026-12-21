# CRM API (PHP / Symfony)

REST backend for the CRM client. The contract is [docs/api-spec.md](../../docs/api-spec.md).

- PHP 8.4+, Symfony 8.2, Doctrine ORM 3, PostgreSQL 17
- All routes under `/api`, JSON in and out
- Stateless Bearer-token auth (`Authorization: Bearer <token>`)
- Errors: non-2xx status + `{"error": "<message in Russian>"}`

## Run

From the repo root (Nx):

```sh
npx nx run api:setup     # composer install + migrations
npx nx serve api         # http://127.0.0.1:8000
npx nx test api          # PHPUnit (uses the crm_test database)
npx nx lint api          # container/yaml/composer lint + php -l
npx nx run api:migrate   # apply migrations only
npx nx run api:seed      # add demo staff accounts (append-only, skips existing e-mails)
```

## Database (PostgreSQL)

Local setup once (Homebrew PostgreSQL 17):

```sh
createuser -P crm                    # password: crm (matches .env)
createdb -O crm crm
createdb -O crm crm_test             # tests: the "_test" suffix is added automatically
```

- Connection: `DATABASE_URL` in `.env` (dev default). Production: put the real one in `.env.local`
  together with `APP_ENV=prod` and its own `APP_SECRET` (the one in `.env.dev` is a dev-only default).
- Schema: `src/Migrations`. The first migration creates the whole schema: the tables with entities
  (`users`, `api_tokens`, `students`, `teachers`, `langs`, `levels`, `categories`) and the legacy tables (students, groups, attendance, leads, transactions, ...).
- Doctrine only manages tables that have entities (`schema_filter` in `config/packages/doctrine.yaml`).
  **When you add an entity for a legacy table, add the table to `schema_filter`**, otherwise
  `doctrine:migrations:diff` won't see it (and without the filter it would propose dropping the others).
- Foreign keys are `DEFERRABLE`: CASCADE for link rows (members, teacher_*, ...), SET NULL for optional
  references, RESTRICT for history and money (attendance, groups' teacher, ...). A blocked delete
  surfaces as 409 through `ApiExceptionListener`. `transactions.entity_id` is polymorphic
  (student or user by `entity_type`), so it has no FK: check it in code.

## Restoring the database dump

The data comes from the legacy MySQL database (`crm_lang`). All of it is generated: there are no real people
or contacts in it. It was converted once to this
PostgreSQL schema and saved as a PostgreSQL dump (schema + data, without `api_tokens` rows).
The dump is not in the repository. Restore it into an empty database:

```sh
dropdb crm && createdb -O crm crm      # start from an empty database
gunzip -c /path/to/YYYYMMDDTHHMMSSZ-local-crm-postgres.sql.gz | psql -U crm -h 127.0.0.1 -d crm
npx nx run api:migrate                  # applies only migrations newer than the dump
```

What the conversion did, in case the data looks unexpected:

- legacy table `user` became `users`; `cookie` columns, `log` and `words` were dropped;
- `0` in reference columns, `''` in nullable columns and `0000-00-00` dates became NULL;
  tinyint flags became booleans; MySQL `TIMESTAMP` values are `timestamptz` (UTC); e-mails are lower case;
- references to deleted records (the MyISAM tables had no foreign keys) were relinked to existing
  records, so that the foreign keys hold.

**Passwords:** the legacy backend stored unsalted MD5. Those hashes are still accepted at login and
replaced with a modern hash (`migrate_from` in `security.yaml`) on the first successful login.

## Auth

| Endpoint | |
|---|---|
| `POST /api/auth/login` | `{login, password, type}` → `{token, user}`; 401 on bad credentials |
| `POST /api/auth/demo` | `{role}` → `{token, user}`; no password, opens the account set for the role in `DEMO_ACCOUNTS` (`.env`); 404 when there is none |
| `GET /api/auth/me` | current account (`UserClient`) |
| `POST /api/auth/logout` | revokes the token |
| `GET /api/health` | public; `{status, database}` |

- Tokens are random 64-hex strings; only their SHA-256 hash is stored (`api_tokens`).
- Lifetime: `API_TOKEN_TTL` in `.env` (default `P30D`). Clean up with `php bin/console app:tokens:purge` (cron).
- Roles map to `ROLE_ADMIN`, `ROLE_MANAGER`, `ROLE_CORPORATE`, `ROLE_TEACHER`, `ROLE_STUDENT`;
  use `#[IsGranted('ROLE_ADMIN')]` etc. on controllers.
- Login `type` selects the account table through `App\Security\AuthAccountRepository`:
  `user` -> `users` (staff), `student` -> `students`, `teacher` -> `teachers`. Students and teachers
  can log in when they have an e-mail and a password. A new account type needs an entity implementing
  `App\Security\AuthAccount` and a repository implementing `AuthAccountRepository`, nothing else.

## Writing endpoints

Conventions for the endpoints of `docs/plans/api-implementation.md`:

- **Dates and times** travel as ISO 8601 strings (`docs/api-spec.md` §1.5). Use `App\Http\Wire\DateDto`,
  `TimeDto` and `DateTimeDto`: as typed properties in request DTOs (add `#[Assert\Valid]`) and in
  responses (`DateDto::fromNullable($entity->getBirthday())`, they serialize to the right format).
  `WireDenormalizer` reads them from requests. Path dates: `DateDto::fromPath('2026-01-05')`.
- **Requests**: a DTO with `#[MapRequestPayload(validationFailedStatusCode: 400)]`. Updates send the
  whole form (`null` means empty); unknown keys are ignored; a `null` password never replaces the
  stored one.
- **Responses**: lists are bare arrays; create returns `ApiJsonResponse::created($id)`
  (`{success, id}`), update and delete return `ApiJsonResponse::ok()`.
- **Access** (`docs/api-spec.md` §8) is declared on the controller method with `#[IsGranted]`:
  - role-only rules: `#[IsGranted(Permission::CATALOG_EDIT)]`. `App\Security\Permission::MATRIX`
    lists which roles have each permission; it is the §8 table in code.
  - record rules: a voter per area in `src/Security/Voter` (`UserVoter`), with the record as the
    subject: `#[IsGranted(UserVoter::MANAGE, subject: 'user')]`. A value from the request body can
    be the subject too: `subject: static function (array $args) { return $args['request']->...; }`
    (PHP allows only `static function` closures in attributes, no arrow functions).
  - records the caller may not see answer **404**, so ids don't leak: add `statusCode: 404`.
    Otherwise 403; a voter can explain it with `$vote?->addReason('…')`, which becomes `error`.
  - lists are filtered with `App\Security\AccessScope` (`groupIds()` / `studentIds()`,
    `AccessScope::restrict()` for SQL); voters use it for single records.
  - data rules that aren't about who calls (self-delete, last admin, record in use) stay in the
    code and answer 409.
  - `PermissionDeclarationTest` fails when an endpoint has no `#[IsGranted]` and isn't on its
    list of routes open to any signed-in account.
- **Hidden records**: students and teachers are never deleted. `markDeleted()` hides them; lists
  must filter `deletedAt IS NULL`; history (attendance, payments) still points to them.
- **Tests**: extend `App\Tests\DatabaseTestCase`. `$this->data` builds records (users, students,
  teachers, groups, members, attendance); `$this->tokenFor($account)` gives a Bearer token;
  `$this->json($method, $uri, $body, $token)` sends a request. Cover every role of §8 with
  `#[DataProvider('roles')]` and `$this->tokenAs($role)`.
- **Passwords** from forms go through `App\Security\AccountPasswords::apply()`: an empty value
  keeps the stored hash.
- **Form values**: `App\Http\Input` turns `""` into `null` and reads numbers sent as strings
  (`count()`, `money()`).

## Layout

```
src/
  Controller/      HTTP endpoints (routes get the /api prefix from config/routes.yaml)
  Dto/             request payloads, validated via #[MapRequestPayload]
  Entity/          Doctrine entities
  Enum/            AuthType, StaffRole, ...
  EventListener/   ApiExceptionListener: every error → {"error": ...}
  Http/            ApiException, ApiJsonResponse; Wire/: DateDto, TimeDto, DateTimeDto
  Repository/
  Security/        token handler, account registry, AccessScope (who sees what), JSON 401 responses
  Migrations/
  Command/         app:tokens:purge
tests/             PHPUnit functional tests. tests/bootstrap.php rebuilds crm_test from the
                   migrations once per run; DatabaseTestCase empties the tables before each test.
```
