# CRM Lang School

Nx monorepo for the language-school CRM.

| Path | What | Managed by |
|---|---|---|
| `apps/api` | Backend REST API, PHP 8 / Symfony / PostgreSQL | Nx (`nx:run-commands`) |
| `apps/crm` | Frontend, Angular 6 (legacy) | **Not Nx**: own `package.json`, Node 10. See [apps/crm/README.md](apps/crm/README.md) |
| `docs/` | API spec and client improvement notes | — |

## Requirements

- Node.js 20+ for the workspace root (Nx). `.nvmrc` pins 24.
- PHP 8.4+, Composer and PostgreSQL 17 for `apps/api` (database setup: [apps/api/README.md](apps/api/README.md#database-postgresql)).
- Node.js 10 for `apps/crm` only.

## Getting started

```sh
npm install                 # installs Nx
npx nx run api:setup        # composer install + migrations
# restore the database dump: see apps/api/README.md#restoring-the-database-dump
npx nx serve api            # API on http://127.0.0.1:8000
```

Then start the client in another terminal (see `apps/crm/README.md`). Its dev server proxies `/api` to `http://127.0.0.1:8000`.

## API tasks

```sh
npx nx serve api            # PHP built-in server
npx nx test api             # PHPUnit
npx nx lint api             # PHP syntax check + Symfony container lint
npx nx show project api     # list all targets
```
