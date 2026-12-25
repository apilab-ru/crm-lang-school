# CRM for a language school

A web app that runs a language school's daily work in one place: from a new enquiry, through groups, schedule and attendance, to payments.

This is a public copy of a CRM built for a real language school, with generated data and a rebuilt backend.

**[Open the live demo → crm-lang.apilab.ru](https://crm-lang.apilab.ru)**

No registration or password: choose a role and press «Войти» (Log in). The interface is in Russian. All names, contacts and payments in the demo are generated; there is no real personal data.

## What it does

| Area | What the school gets |
|---|---|
| **Leads** | A list of enquiries with statuses. A lead becomes a student without retyping the name and phone. |
| **Students** | One card with groups, courses, attendance, balance and study materials. |
| **Groups and schedule** | Regular and one-off lessons, group members, teacher, price per lesson. |
| **Attendance and homework** | Teachers mark who came, homework, results and recommendations. |
| **Payments** | Marking a billable lesson charges the student automatically, and only once. Correcting the mark cancels the charge. |
| **Corporate clients** | A company has its own account to follow its employees' groups and its shared balance. |
| **Statistics** | Totals for leads, students and groups, and a chart of leads by day, week, month or year. |

## What to look at in the demo

Each role sees only its own part of the system.

| Role in the demo | Try this |
|---|---|
| **Администратор** (Administrator) or **Менеджер** (Manager) | Start on the statistics page, then open «Лиды» (Leads), «Ученики» (Students) and «Группы» (Groups) |
| **Педагог** (Teacher) | See your schedule, open a group and look at its attendance |
| **Ученик** (Student) | See your attendance, groups and balance |
| **Корпоративный** (Corporate client) | See your employees' groups and the company's finances |

## About the project

The web client dates from 2018. In 2026 it got a new backend, without rewriting the screens people already knew:

- **Recovered the requirements.** The old server code was not available, so its behaviour was worked out from the client and the existing data, and written down as a [specification](docs/api-spec.md).
- **Built a new server and moved the data** from MySQL to PostgreSQL.
- **Made access rules part of the server.** Permissions for all five roles are checked there, not just hidden in the interface.
- **Protected the money logic with tests.** More than 200 automated test methods cover the server, including billing, balances and access by role.
- **Automated releases.** A change to either app on the main branch is built and deployed to the live site, with a database backup before each update.

**Status:** the main workflows are implemented. Still to do: generating the printable student contract, and a full click-through of every screen for every role. See the [implementation plan](docs/plans/api-implementation.md).

**Technology:** PHP 8.4+, Symfony 8, PostgreSQL 17, Angular 6, Nx, GitHub Actions, Nginx.

---

## For developers

| Path | What |
|---|---|
| [`apps/api`](apps/api/README.md) | REST API: Symfony, Doctrine, PostgreSQL. Run through Nx. |
| [`apps/crm`](apps/crm/README.md) | Angular 6 client. **Not managed by Nx**: own `package.json`, Node 10. |
| [`deploy`](deploy/README.md) | Production setup and releases |
| [`docs`](docs) | API specification, plans and client improvement notes |

### Requirements

- Node.js 20+ for the workspace root (`.nvmrc` pins 24), and Node.js 10 for `apps/crm` only
- PHP 8.4+, Composer and PostgreSQL 17 ([database setup](apps/api/README.md#database-postgresql))

### Getting started

```sh
npm install                 # installs Nx
npx nx run api:setup        # composer install + migrations
npx nx serve api            # API on http://127.0.0.1:8000
```

Then start the client in another terminal, as described in [apps/crm/README.md](apps/crm/README.md). Its dev server proxies `/api` to the API.

The demo login needs the accounts from the database dump, which is not in the repository. See [restoring the dump](apps/api/README.md#restoring-the-database-dump) and `DEMO_ACCOUNTS` in `apps/api/.env`.

### API tasks

```sh
npx nx test api             # PHPUnit
npm run lint                # PHP syntax check + Symfony container lint
npx nx show project api     # list all targets
```

### Formatting

[Prettier](https://prettier.io) formats the client and the config files. PHP and Markdown are excluded (see `.prettierignore`).

```sh
npm run prettify            # format files
npm run prettify:check      # only list files that need formatting
```
