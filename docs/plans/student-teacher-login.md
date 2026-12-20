# Plan: student and teacher logins

Status: done (2026-12-20)

Before this step only staff accounts (`users`, login `type: "user"`) could log in. Student and
teacher logins (`type: "student"` / `"teacher"`) returned 401. The auth layer already supports more
account types: each one only needs an entity implementing `App\Security\AuthAccount` and a
repository implementing `App\Security\AuthAccountRepository`. See `apps/api/README.md`.

## Steps

1. **Entities `Lang`, `Level`, `Category`** for the `langs`, `levels`, `categories` tables.
   Students reference them; without entities Doctrine treats those foreign keys as schema
   differences. They are small and needed for the lookup endpoints anyway.

2. **Entities `Student` and `Teacher`** for the existing `students` and `teachers` tables.
   - Map **every column**, with the index names used by the migration
     (`uniq_students_email`, `idx_students_corporate_manager`, `uniq_teachers_email`, ...).
     Unmapped columns would show up as "drop column" in `doctrine:migrations:diff`.
   - Map the references as relations: `Student.lang/level/category` and
     `Student.corporateManager` (-> `User`).

3. **Both implement `AuthAccount`.**
   - `authType()`: `AuthType::Student` / `AuthType::Teacher`
   - `getRoleName()`: `student` / `teacher`
   - `toClient()`: `{id, name, email, role, photo, company: null}`
   - `setPassword()` for the MD5 -> modern hash upgrade on login

4. **`StudentRepository` and `TeacherRepository` implement `AuthAccountRepository`.**
   Look up by lower-cased e-mail. Students without an e-mail or password can't log in.

5. **Add `students`, `teachers`, `langs`, `levels`, `categories` to `schema_filter`**
   in `config/packages/doctrine.yaml`. Done when `doctrine:schema:validate` and
   `doctrine:schema:update --dump-sql` both report no changes: that proves the mapping
   matches the migration exactly.

6. **Tests** (`tests/Controller/AuthControllerTest.php`):
   - student login and teacher login, then `GET /api/auth/me` returns the right role
   - login with the wrong `type` for an account fails (401)
   - id collision: a student and a staff user with the same id; the student's token must
     resolve to the student, never to the user
   - legacy MD5 password of a student is accepted and upgraded

7. **Fixtures** (optional, skipped): the restored dump already has student and teacher accounts.

8. **Check against the imported data**: all 498 students and 17 teachers load through Doctrine;
   89 students and 14 teachers have an e-mail and a password. A login with a real student e-mail
   and a wrong password returns 401 (real passwords are unknown).

Also done: the test database is now built from the migrations (`tests/bootstrap.php`) instead of
Doctrine's SchemaTool, so tests run against the real schema with its constraints.

## Client

No changes needed: `apps/crm` already sends `type`, navigates to `/students/{id}` or
`/teachers/{id}` after login, and `RoleGuard` handles both roles.

## Limits / follow-ups

- Of 498 imported students, 89 can log in today (have an e-mail and a password). The others
  need a password set by staff, which comes with the student/teacher edit endpoints
  (`PATCH students/{id}`, `PATCH teachers/{id}` in `docs/api-spec.md`).
- What each role may see (`docs/api-spec.md` §8, authorization matrix) is built with the
  student, teacher and group endpoints, not in this step.
