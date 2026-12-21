# Plan: implement the whole CRM API

Status: planned · Estimate: 18.5-21.5 working days for one developer

The contract is [docs/api-spec.md](../api-spec.md): 77 endpoints the client calls, plus
`DELETE lessons/{id}` (proposed) and one optional endpoint. Done so far: auth (`auth/login`,
`auth/me`, `auth/logout`) for staff, students and teachers, and `health`
(see [student-teacher-login.md](student-teacher-login.md)).

The work is split into phases in dependency order. Each phase ends with working endpoints the
client screens can use, so the old backend can be compared screen by screen.

## Decisions needed first

Answers change the schema or the billing code, so they come before the phases that use them.

| # | Question | Needed by | Proposal |
|---|---|---|---|
| D1 | **Billing rule** (spec §7.3 is inferred): is every lesson with a charged status billed at `group.cost`? Are groups of a prepaid course (`course.total_price`) billed per lesson? | Phase 7 | **Decided (2026-12-21) from the legacy data:** every lesson with a charged status, prepaid courses too. See Phase 7. |
| D2 | **Deleting students and teachers** | Phases 3, 5 | **Decided (2026-12-20): hide (soft delete).** `deleted_at` on `students` and `teachers`; hidden accounts disappear from lists and can't log in; attendance and payments stay valid. |
| D3 | **Contract template** (`docs/student-contract`): the old backend source with the contract text is not available. | Phase 9 | Get the template text (a recent contract .docx or the old server's PHP code). Without it, Phase 9 can't start. |
| D4 | **School time zone**: timestamps are stored in UTC, the client shows wall-clock dates. | Phase 0 | **Decided (2026-12-21): UTC.** Nothing to configure while PHP runs in UTC. |
| D5 | **Statistics meaning** (spec §6.9, §6.5 `GroupStudentStatistic`): which leads count as "open", what counts as a visited lesson. | Phases 7, 8 | Use the [inferred] definitions in the spec; check them against the old screens with the same data. |
| D6 | **Teacher `rate`**: not in any form. | Phase 3 | Average `teachers_loyalty.loyalty` of the teacher, rounded to one decimal; 0 when nobody rated. |

Client fixes from spec §9 (small, in `apps/crm`, Node 10): teacher form `description` vs `info`,
template `students_count`, add the `DELETE lessons/{id}` call. The API accepts both teacher keys,
so these fixes don't block anything.

## Phase 0. Foundation (1.5 days) · done 2026-12-20

Shared pieces every endpoint uses. Doing them first keeps the endpoint code short and uniform.

- **Wire format** (spec §1.5): a serializer normalizer for `DateDto` / `TimeDto` / `DateTimeDto`
  in both directions, and a parser for the non-padded path dates (`2026-1-5`, `2026/1/5/9/0`).
- **Request DTOs** with `#[MapRequestPayload]`. Rules from spec §1.3: updates send the whole form
  (`null` = empty), unknown keys are ignored, a `null` password never overwrites the stored one.
- **Responses**: helpers for `{id}` on create and `{success: true}` on update/delete (spec §1.4).
- **Authorization** (spec §8): declared with `#[IsGranted]` on each controller method
  (2026-12-21): role-only rules in `Permission::MATRIX`, record rules in one voter per area
  (student, group, teacher, transaction, lead), and an `AccessScope` service that answers "which students/groups can this account see".
  List endpoints filter with it, single-record endpoints check with it (404 for invisible records,
  so ids don't leak).
- **Link tables**: a migration that drops the surrogate `id` column of `members`,
  `students_courses`, `teacher_langs`, `teacher_courses`, `teacher_categories`, `leads_sources` and
  makes the pair the primary key. Then Doctrine maps them as plain many-to-many relations.
- **Tests**: factories for each entity and `loginAs(role)` in `DatabaseTestCase`; a data provider
  that runs every endpoint against all five roles and checks the allowed/denied result from §8.
- **Time zone**: UTC (D4).
- *Also done*: `deleted_at` on `students` and `teachers` (D2); hidden accounts can't log in and
  their tokens stop working. Conventions for endpoint code are in `apps/api/README.md`
  ("Writing endpoints"). Voters come with each phase; `AccessScope` is their shared base.

Every phase after this follows the same checklist ("definition of done" below).

## Phase 1. Lookups, courses, links (1 day) · done 2026-12-20

| Endpoints | Notes |
|---|---|
| `GET levels`, `GET sources`, `GET categories`, `GET attendances/statuses` | Read only, any role. Statuses ordered: the first one is the client's default (§4). |
| `GET/POST langs`, `PATCH/DELETE langs/{id}` | Delete: 409 while groups, courses or students use the language (FK RESTRICT). |
| `GET/POST courses`, `GET/PATCH/DELETE courses/{id}` | |
| `GET/POST links/course/{courseId}` | POST replaces the whole set (§6.4). |

New entities: `Source`, `AttendanceStatus`, `Course`, `Link`.

*Done*: all endpoints above, with tests for every role.
- A migration fills statuses, levels, categories and sources on an empty database; a restored
  dump keeps its own rows.
- Delete answers 409 with what still uses the record ("групп: 1, курсов: 1"). Hidden students and
  teachers don't block a delete.
- Number fields accept numbers or strings (the client's number inputs send strings).
- `GET links/course/{id}`: corporate users get 403 (§6.4 roles).
- Tests: `tokenAs($role)` and the `roles()` data provider in `DatabaseTestCase` run a test for
  each of the five roles.

## Phase 2. Staff users (0.5 day) · done 2026-12-21

`GET/POST users`, `GET/PATCH/DELETE users/{id}`. A and M manage; a corporate user may read only
itself (`users/{id}` is the corporate cabinet). Roles limited to admin/manager/corporate (§6.2).
Unique e-mail returns 409 with a Russian message.

*Done*, with tests for every role. Also:
- A manager can't create, edit, promote to or delete an admin (403).
- Nobody deletes themselves; the last admin can't be demoted (409).
- A corporate user with active employees or own transactions can't be deleted (409). A deleted
  user's tokens are removed.
- E-mails are stored in lower case. `password` is required on create; `null` or `""` on update
  keeps the old one (`App\Security\AccountPasswords`, reused for teachers and students).
- `GET users/{id}` answers 404 to anyone who may not see the record, including a teacher or
  student whose id happens to match.

## Phase 3. Teachers (1 day) · done 2026-12-21

`GET/POST teachers`, `GET/PATCH/DELETE teachers/{id}`.

- `courses[]`, `langs[]`, `categories[]` through the link tables (Phase 0 migration).
- Write accepts `description` and `info`; read returns both (§9 #1). `rate` from D6.
- `GET teachers` returns only public fields (id, name, email, phone, photo, rate) to C, T, S (§6.8).
- Delete per D2 (409 while assigned to a non-archived group).

*Done*, with tests for every role; checked on the restored dump too.
- `GET teachers`: admins and managers get the cards without the id lists; everyone else gets the
  public fields only. Hidden teachers are never listed.
- `GET teachers/{id}`: admins, managers and the teacher itself (`TeacherVoter`); 404 for anyone else.
- `rate` (D6): average of `teachers_loyalty`, one decimal, 0 when nobody rated.
- Delete hides the teacher and removes their tokens. The e-mail stays taken, so creating a new
  teacher with it answers 409.
- `GET teachers/{id}/groups` comes with Phase 4 (groups), `teachers/{id}/attendances` with Phase 7.

## Phase 4. Groups and schedule (2 days) · done 2026-12-21

| Endpoints | Notes |
|---|---|
| `GET groups[?corporate_manager]`, `POST groups`, `GET/PATCH/DELETE groups/{id}` | Scoped list (§6.5): T own groups, S current and past groups, C groups with own employees. All statuses returned. |
| `PATCH groups/{id}/status/{status}` | Archive / restore. |
| `GET groups/{id}/students`, `POST/DELETE groups/{id}/students/{studentId}` | Enrolling twice is a no-op (§7.2). Removing keeps attendance and payments. |
| `GET teachers/{id}/groups` | With `students_count`. |
| `GET lessons/group/{groupId}`, `POST lessons/group/{groupId}`, `GET/PATCH lessons/{id}`, `DELETE lessons/{id}`, `GET lessons/teacher/{teacherId}` | Validation from §6.6 (regular: `day_week` 1-7; one-off: `date`; end after start). |

New entities: `Group` (table `groups`), `Lesson`.

*Done*, with tests for every role (`TestData::groupScope()` builds one account per role with
own, past and foreign groups).
- Access follows the group: `GroupVoter::VIEW` (AccessScope, 404) and `GroupVoter::MANAGE`
  (staff and the group's teacher, 403). Lessons use the voter of their group.
- `?corporate_manager=` only narrows the caller's scope; another corporate user gets `[]`.
- `GET groups/{id}/students` returns the full student card (`Student::toCard()`, reused in
  Phase 5) and is scoped like `GET students`: a corporate user sees own employees, a student
  only itself. Hidden students are not listed and can't be enrolled (404).
- Delete answers 409 while the group has attendance; members and lessons go with it.
- A regular lesson stores no date, a one-off lesson no weekday. `PATCH lessons/{id}` with
  another `group_id` moves the slot only if the caller manages the target group (400 if not
  visible, 403 if read-only).
- `teachers/{id}/groups` and `lessons/teacher/{id}`: staff and the teacher itself (404 otherwise);
  all statuses, `students_count` counts visible members.
- Migration: indexes on `groups.level_id` and `groups.lang_id`.

## Phase 5. Students (2 days) · done 2026-12-21

| Endpoints | Notes |
|---|---|
| `GET/POST students`, `GET/PATCH/DELETE students/{id}` | Scoped list (§6.3). `POST` with `groups[]` enrolls in one transaction (§7.1). Delete per D2. |
| `GET students/{id}/groups` | With `attendee_count` (needs attendance entities: add the read part here or move this endpoint to Phase 7). |
| `GET students/{id}/courses`, `POST/DELETE students/{id}/courses/{courseId}` | |
| `GET/POST students/{id}/loyalty` | POST is an upsert per (student, teacher); a student rates only own teachers. |
| `GET students/{id}/manuals`, `POST links/student/{studentId}` | Course links of the student's courses and groups + personal links (§6.3). |

- `sources: number[]`: the legacy text column holds source ids. Migrate it to a
  `student_sources` link table (spec §10) with a data migration, then drop the column.

*Done*, with tests for every role.
- Access: `StudentVoter::VIEW` (AccessScope, 404) for reading; role permissions for the list,
  writes, marks, manuals and personal links. A student gets 403 on the list.
- Corporate users also read `loyalty` and `courses` of their own employees: the client loads the
  marks together with the groups tab, and spec §8 gives them the courses. Manuals stay closed (403).
- Only the name is required. An empty e-mail is stored as `null`. The e-mail of a hidden student
  stays taken (409). `loyalty` defaults to 5 on create.
- `corporate_manager` must be a corporate user. It may be empty (the restored data has such
  students) and is cleared for type `simple`.
- `attendee_count` counts attendance rows whose status has `visited = true` (D5). The endpoint
  returns current memberships of every status.
- A student rates only teachers of its current and past groups; admins and managers any teacher.
- `manuals.links`: the student's own courses plus the courses of its current groups.
- Delete keeps the memberships, so restoring a student only needs `deleted_at` cleared.
- Migration `Version20261221120000`: source ids without a row in `sources` are dropped. In the
  restored data these are 35 students with `0` and 15 with the deleted source 2.
- Client fix: `updateLoyalty()` in `students/browse/groups/card` failed when the student had no mark
  for the teacher yet, so a first mark couldn't be given.

## Phase 6. Transactions and balances (1 day) · done 2026-12-21

`GET/POST transactions/student/{studentId}`, `DELETE transactions/{id}`,
`GET transactions/corporate-user/{userId}`, `GET transactions/corporate-user/{userId}/balance`,
`POST transactions/user/{userId}`, `GET students/{id}/balance`.

- Balance formulas from §7.3; computed in SQL, not by loading all rows.
- `value` > 0; the server sets `entity_type`, `entity_id`, `date_create` (school-local time).
- `transactions.entity_id` has no FK (student or user): check it in code on every write.
- The corporate list mixes `entity_type = user` rows and the charges of the user's employees.

*Done*, with tests for every role.
- A student's payments and balance: admins, managers and the student itself; corporate users and
  teachers get 403 (§8). Corporate endpoints: admins, managers and that user (404 otherwise); the
  user must have the role `corporate`.
- Corporate balance also subtracts `payment` rows entered on the corporate user: the client's form
  offers them and the list shows them. Deposits and withdrawals of an employee are listed, but
  they don't change the company's balance (§7.3).
- Charges of hidden employees stay in the company's list and balance.
- Amounts: strings with a comma or a point, more than 0, less than 100 000 000 (`NUMERIC(10, 2)`).
- `date_create` is in UTC (D4).
  Migration `Version20261221150000` drops the column default, which used the database's zone.
- Deleting is a hard delete, lesson charges included. Saving the attendance again
  doesn't recreate the charge (see Phase 7).
- For D1: a student switched from `simple` to `corporate` brings the earlier payments into the
  company's balance, because the formula has no start date.
- Entities `Transaction`, `Attendance` and `AttendanceStudent` are mapped (Phase 7 uses them too).

## Phase 7. Attendance and billing (2.5 days) · done 2026-12-21

| Endpoints | Notes |
|---|---|
| `GET groups/{id}/attendances/{y}/{m}/{d}/{h}/{min}` | Always 200; `{id: null, home_work: null, list: []}` when nothing is recorded (§6.7). |
| `POST groups/{id}/attendances` | Upsert by natural key (group, date, time, student), not by `id` (§6.7). Applies billing. |
| `POST attendances` | Lesson homework text, same natural key. |
| `GET teachers/{id}/attendances`, `GET students/{id}/attendances` | Student rows include `cost`. |
| `GET groups/{id}/statistic` | Per D5. |

- First: verify D1 against the legacy data (charges vs `group.cost`, statuses with `charge`).
- Billing is idempotent per attendance row: `transactions.attendee_id` points to the row; a
  charged status creates or keeps one payment, a non-charged status removes it (§7.3). One DB
  transaction per save; the client saves after every change (1.5 s debounce), so make it cheap.
- New entities: `Attendance`, `AttendanceStudent`, `Transaction` (if not done in Phase 6).

*Done*, with tests for every role.
- **D1, read from the legacy data** (2,130 marks, 1,114 lesson charges): the status decides
  (`charge`), groups with a course are charged per lesson too, and each charge belongs to one mark.
  The amount is the group's price when the mark was saved, and it stays when the price changes.
- The old system cut the decimals (17.50 was charged as 17). The API charges the exact price.
- A mark is charged when it becomes billable: a new mark, or one whose status had no `charge`
  before. Any other status, or none, removes the payment. A mark that was billable already stays as
  it is, so old unpaid marks (168 in the restored data), marks made before the group had a price,
  and charges deleted by hand stay uncharged. To charge such a mark, change its status and back.
- `transactions.attendee_id` is unique (migration `Version20261221180000`), and a save locks the
  held lesson, so parallel saves can't charge twice.
- A mark needs a current member, or a student who already has a mark for that lesson. Marks of
  hidden students can't be changed.
- A group's price must be below 100 000 000, so that a payment can hold it.
- Two old charges (transactions 281 and 298) belong to student 272, but their marks belong to
  student 275.
- When a lesson moves to another time, its old marks stay under the old time (§7.4). Marking the
  same day again under the new time charges the lesson a second time.
- Marks are scoped like `GET groups/{id}/students`: a student sees its own, a corporate user those
  of its employees. `GET students/{id}/attendances` returns only lessons of groups the caller can
  see, because the client fails on a row whose group is missing in `GET groups`.
- **D5**: the statistic covers the last 30 days, because the client's columns are "Посещения за месяц"
  and "Результат за месяц". Visited lessons are marks with a `visited` status, the total is the
  lessons held by the group.
- Client fixes:
  - `groups/browse/attendance/item`: "Не посещал" (value 0) was replaced with the first status, so an
    absent student was saved as "Посетил" and charged. A stored mark without a status is now shown
    as "Не посещал".
  - `students/browse/attendance`: the page failed on a mark without a status (117 in the restored
    data).

## Phase 8. Leads and statistics (1.5 days) · done 2026-12-21

`GET/POST leads`, `PATCH/DELETE leads/{id}`, `GET leads/statistic/{from}/{to}/{mode}`, `GET statistic`.

- The wire uses status keys (`new`, `work`, ...); the DB stores `lead_statuses.id`. Map by `key`.
- Every status change adds a `leads_to_status` row with the acting user; the server keeps
  `date_change` and defaults `date_create` (§9 #9).
- `sources[]` through `leads_sources`. `email` is in the client model but not in the DB: add the
  column or drop it from the contract.
- Statistic buckets day/week/month/year with zero-filled gaps (§6.9), one SQL query with
  `generate_series`.

*Done*, with tests for every role.
- Admins and managers only (`Permission::LEADS_MANAGE`, `STATISTICS_VIEW`).
- `email` is dropped from the contract: the form has no field for it.
- `date_create` and `date_change` are dates. Migration `Version20261221210000` converts
  `date_create`: the legacy values are local midnight stored in UTC, so 4 hours are added before
  the time is cut off. It also seeds the four statuses on an empty database.
- A new lead gets a history row. A later row is added only when the status changes.
- `date_change` is set on create and on every update.
- `student_id` must be a visible student; a lead already linked to a hidden student keeps it.
  Linking a student doesn't change the status.
- **D5**: `statistic.leads` counts all leads (the card says "Лидов всего"), `leadsWeek` the last
  7 days.
- Checked on the restored dump with the repository queries; the client screens were not clicked
  through (Phase 10).

## Phase 9. Contract document (1 day, blocked by D3)

`GET docs/student-contract/{studentId}/{groupId}`: a Twig template rendered to one self-contained
HTML page with inline CSS (§6.12). Only for `simple` students. Fields from §6.12.

## Phase 10. Hardening and cutover (2-3 days)

- **Permission matrix**: the role data provider covers every endpoint; no endpoint without it.
- **Performance**: no N+1 on the big lists (students, groups, leads, transactions); check with the
  profiler on the restored data; add indexes where the plans show sequential scans.
- **Client check**: run `apps/crm` against the API on the restored dump and click through every
  screen for all five roles. Compare with the old backend where it still runs.
- **OpenAPI** (optional): describe the endpoints with `nelmio/api-doc-bundle`, so the contract is
  checked by tooling instead of by reading `api-spec.md`.
- **Deploy** with `server-config` (check that PHP's `date.timezone` is UTC, D4): release layout under `/var/www/api` (the PHP container only
  mounts `/var/www`), `.env.local` with `DATABASE_URL`, `APP_SECRET`, `APP_ENV=prod`; run
  migrations; restore the PostgreSQL dump; install the cron job (`crm-lang-api-cron.yml`);
  switch nginx `/api/` from the old backend.
- **After cutover**: once most users have logged in, force a password reset for accounts still on
  MD5 and remove the `legacy_md5` hasher.

## Phase 11. ISO 8601 dates on the wire (1.5-2.5 days) · done 2026-12-21

Replace the date objects of spec §1.5 with ISO 8601 strings. The database already uses `DATE`,
`TIME` and `TIMESTAMP` columns, so this changes only the JSON and the URLs. Unix timestamps are
not an option: birthdays, lesson dates and start times are calendar values, not moments, and a
timestamp would shift them by a day in another time zone.

| Kind | Now | After |
|---|---|---|
| Date | `{year: 2026, month: 1, day: 5}` | `"2026-01-05"` |
| Time | `{hour: 9, minute: 0}` | `"09:00"` |
| Moment | flat `DateTimeDto` | `"2026-12-20T09:00:00+00:00"` (UTC, D4) |
| Path date | `leads/statistic/2026-1-5/...` | `leads/statistic/2026-01-05/...` |

- **API (0.5 day)**: change serialization and parsing in `App\Http\Wire\DateDto`, `TimeDto`,
  `DateTimeDto` only (endpoints use nothing else); `fromPath()` takes padded dates; update
  `WireFormatTest` and the functional tests' expected JSON; rewrite spec §1.5 and the examples.
- **Client (1-2 days)**: about 20 files use the date objects, and the ng-bootstrap date and time
  pickers bind to `{year, month, day}` / `{hour, minute}`. Keep the objects inside the app and
  convert in one place: the HTTP layer (`CrmHttpService`) plus `DateService.toPath()`. Then click
  through every screen with dates (schedule, attendance, statistics, students, transactions).
- **Release** the API and the client together: the formats are not compatible. Doing this after
  the cutover keeps the screen-by-screen comparison with the old backend possible until then.
  If the client is upgraded or rewritten, do this phase as part of that work instead.

*Done*, before the cutover.
- API: `App\Http\Wire\WireDenormalizer` reads the strings; the old objects are refused (400).
  A moment must be in UTC (`Z` or `+00:00`). The attendance path keeps its separate integers.
- Client: `core/wire-format.ts` converts in `CrmHttpService`. Responses are converted only in the
  listed date and time fields, so **add a new date field to `WIRE_FIELDS`**.
- Not clicked through yet: do it with the client check of Phase 10.
- The API and the client must be released together. The old backend can't be used with this client.

## Definition of done (each endpoint)

1. Route, request DTO with validation, response in the exact spec shape (field names, ISO 8601 dates).
2. Voter / scope check matching spec §8; invisible records return 404.
3. Functional tests: happy path, validation error (400), not found (404), conflict (409) where it
   applies, and the role matrix.
4. Entity mapped, table added to `schema_filter`, `doctrine:schema:validate` clean.
5. `nx lint api` and `nx test api` pass.
6. The client screen that uses the endpoint works against the restored dump.

## Estimate

| Phase | Days |
|---|---|
| 0. Foundation | 1.5 |
| 1. Lookups, courses, links | 1 |
| 2. Staff users | 0.5 |
| 3. Teachers | 1 |
| 4. Groups and schedule | 2 |
| 5. Students | 2 |
| 6. Transactions and balances | 1 |
| 7. Attendance and billing | 2.5 |
| 8. Leads and statistics | 1.5 |
| 9. Contract document | 1 |
| 10. Hardening and cutover | 2-3 |
| 11. ISO 8601 dates on the wire | 1.5-2.5 |
| Buffer for D1-D6 answers that change the design | 1-2 |
| **Total** | **18.5-21.5** |

Phases 1-3 are independent and can run in parallel if two people work on it. Phase 7 depends on
4, 5 and 6; Phase 8 depends only on Phase 0.
