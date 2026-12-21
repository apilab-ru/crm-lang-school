# Frontend Changes That Simplify the Backend API

Companion to [`api-spec.md`](./api-spec.md). That spec describes what the backend must do so the **current** client works unchanged. This document lists client changes that would remove most of the special cases in it.

The items are ordered by how much backend work each one saves for the client effort.

**If you only do a few, do 1, 2, 3 and 7.** They remove the dual URLs, the text/plain parsing, cookie-only auth and the per-role list filtering without changing any screens.

---

## Quick fixes (about an hour each, client only)

### 1. Send real JSON ✅ Done

`CrmHttpService` (`src/app/core/crm-http.service.ts`) turns every body into a string with `JSON.stringify(body)`. Angular then sends the request as `Content-Type: text/plain`.

Pass the object straight to `HttpClient` and the server's normal JSON parsing just works.

Removes: spec §1.3, raw-body JSON parsing.

### 2. Remove the `fullRest` switch ✅ Done

In production, the client sends `PATCH x` as `POST x/update` and `DELETE x` as `POST x/delete`. The server has to support both URL forms for every edit and delete.

Use real `PATCH`/`DELETE` everywhere. If the production host blocks those methods, send `POST` with an `X-HTTP-Method-Override` header instead of changing the URL.

Removes: spec §1.2, the duplicate routes.

### 3. Fix the auth handling ✅ Done

Now uses `Authorization: Bearer`, `auth/login` / `auth/me` / `auth/logout`, a token in localStorage or sessionStorage, and the contract loaded through `srcdoc`. See `api-spec.md` §2.

- Send one standard `Authorization: Bearer <token>` header instead of the custom `auth` and `type` headers.
- Keep the token even without "Remember me", in sessionStorage instead of a cookie. Today nothing is stored in that case, so the server must also keep its own session.
- On logout, call `cookieService.delete(...)` instead of setting the cookies to `null`, which stores the string `"null"`.
- Load the contract with `HttpClient` and put it in the iframe with `srcdoc`. Then the backend needs no cookie-auth special case.

Removes: spec §2.1, all four special cases.

### 4. Fix the type mismatches and dead code

| Issue | Where |
|---|---|
| The teacher form sends `description`; the model and teacher card use `info` | `teachers/edit/edit.component.ts`, `api/api-teacher.ts` |
| The model says `student_count`; the template uses `students_count` | `api/api-group.ts`, `teachers/browse/groups/groups.component.html` |
| The group-member calls are typed as returning `Student[]`, but nothing reads the response | `groups/groups.service.ts` |
| `loadAttendancesByDate` is never called | `groups/groups.service.ts` |
| `put` is never called | `core/crm-http.service.ts` |

Removes: spec §9 #1, #3, #6, #7, #8.

### 5. Don't send empty passwords on update

The edit forms send the whole form, including `password: null`.

Drop `password` from the request when it's empty, or move password changes to their own endpoint. Then the backend needs no "ignore null password" rule.

---

## Changes that simplify the backend's design (a day or two each)

### 6. Use ISO strings for dates and times

Send these instead of `{year, month, day}` and `{hour, minute}` objects:

- dates: `"2026-12-04"`
- times: `"18:30"`
- date-times: `"2026-12-04T18:30"`

The backend can then use its native date types with no custom conversion.

Convert to and from the objects in one mapper on the client, so components don't change.

Path dates become query parameters. For example, `leads/statistic/2026-1-5/2026-12-4/day` becomes `leads/statistic?from=2026-01-05&to=2026-12-04&mode=day`.

### 7. Stop requiring whole tables just to show names

Today the client downloads the full `groups`, `students` and `teachers` lists to look up names:

- A student must be able to read `GET groups` to see group names in their attendance history.
- A corporate user must be able to read `GET students` to see names on transactions.

That forces the backend into complicated per-role filtering (spec §9 #14). Two changes fix it:

- Have the server include display names in the responses that need them: `group_name` on attendance rows, `student_name` on transactions and statistics.
- Serve fixed lookup data (languages, levels, sources, categories, attendance statuses) from a single `GET lookups` call.

Then each list endpoint only needs one simple rule about who can see what.

### 8. Put URLs in one consistent nested pattern

| Now | Better |
|---|---|
| `transactions/student/{id}` | `students/{id}/transactions` |
| `transactions/corporate-user/{id}` | `users/{id}/transactions` |
| `transactions/corporate-user/{id}/balance` | `users/{id}/balance` |
| `lessons/group/{id}` | `groups/{id}/lessons` |
| `lessons/teacher/{id}` | `teachers/{id}/lessons` |
| `links/student/{id}` | `students/{id}/links` |
| `links/course/{id}` | `courses/{id}/links` |
| `PATCH groups/{id}/status/{status}` | `PATCH groups/{id}` with `{status}` |

Fewer special routes means a smaller router and fewer access-check cases.

### 9. Make multi-step actions a single call

- **Converting a lead** is currently `POST students` followed by `PATCH leads/{id}`. If the second call fails, the data is left half-done. Replace both with `POST leads/{id}/convert`.
- **Attendance** is identified by group + date + start time in the URL (`groups/{id}/attendances/2026/1/5/9/0`). It should be identified by `lesson_id` + date. That also fixes attendance disappearing when a lesson's start time is edited (spec §7.4).
- **Lessons** need the missing `DELETE lessons/{id}`. The lesson editor already has a delete handler but no call.

### 10. Agree on a structured error format

`shared/notice.service.ts` currently pattern-matches raw MySQL messages. Use instead:

```json
{ "code": "validation", "message": "...", "fields": { "email": "Уже существует" } }
```

The backend stops leaking SQL errors, and the client can highlight the exact form field.

---

## For long-term maintainability

### 11. Make an OpenAPI spec the single source of truth

Turn `docs/api-spec.md` into an `openapi.yaml`:

- Generate the TypeScript models and services from it, e.g. with `openapi-typescript` or `ng-openapi-gen`.
- Have the backend validate requests against the same file.

Mismatches like item 4 then can't happen again, because both sides are checked against one contract.

### 12. Move pagination, filtering and sorting to the server

Do this once the student, lead or transaction tables get large. The grid component already handles page, sort and filter, so only its data source changes.

### 13. Plan the Angular 6 upgrade

Angular 6 is long out of support, and the generated-client tools in item 11 need a newer Angular.

---

## Summary

| # | Change | Effort | Backend saving |
|---|---|---|---|
| 1 | Send real JSON | small | high |
| 2 | Remove `fullRest` | small | high |
| 3 | Bearer token auth, `srcdoc` contract | small | high |
| 4 | Fix type mismatches | small | medium |
| 5 | Don't send empty passwords | small | low |
| 6 | ISO date and time strings | medium | medium |
| 7 | Server-side names, `GET lookups` | medium | high |
| 8 | Consistent nested URLs | medium | medium |
| 9 | Single-call actions, `lesson_id` attendance | medium | medium |
| 10 | Structured errors | small | medium |
| 11 | OpenAPI as the source of truth | medium | high (long-term) |
| 12 | Server-side pagination | large | scaling |
| 13 | Angular upgrade | large | prerequisite for 11 |
