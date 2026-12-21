# CRM Lang School: Backend API Specification

This spec is reverse-engineered from the Angular client (branch `version-3`, last commit `d4e02e5`). It describes what the backend must do so the current client works unchanged. The backend lives in `apps/api` (PHP / Symfony / PostgreSQL; the actual schema is in `apps/api/src/Migrations`). In development the client (`apps/crm`) proxies `/api` to it at `http://127.0.0.1:8000`.

Each item is marked by how certain it is:

- **[client]**: read directly from the client code. The backend must do this.
- **[inferred]**: implied by how the client uses the data. Confirm before implementing.
- **[recommend]**: not required by the client, but needed for a sound implementation.

The issues that need a decision are collected in [§9 Discrepancies and open questions](#9-discrepancies-and-open-questions).

---

## Contents

1. [Transport and conventions](#1-transport-and-conventions)
2. [Authentication and session](#2-authentication-and-session)
3. [Errors](#3-errors)
4. [Enumerations](#4-enumerations)
5. [Data model](#5-data-model)
6. [Endpoints](#6-endpoints)
7. [Business rules](#7-business-rules)
8. [Authorization matrix](#8-authorization-matrix)
9. [Discrepancies and open questions](#9-discrepancies-and-open-questions)
10. [Suggested storage schema](#10-suggested-storage-schema)
11. [Endpoint index](#11-endpoint-index)

---

## 1. Transport and conventions

### 1.1 Base URL

All endpoints are relative to `/api/`. For example, `GET groups/5` is `GET /api/groups/5`. **[client]**

### 1.2 HTTP methods

The client uses standard REST methods: `GET`, `POST`, `PATCH` and `DELETE`. There are no `/update` or `/delete` URL aliases. **[client]**

### 1.3 Request bodies

- Bodies are JSON objects sent with **`Content-Type: application/json`**. **[client]**
- Some POST/PATCH calls have **no body**:
  - `POST groups/{id}/students/{studentId}`
  - `POST students/{id}/courses/{courseId}`
  - `PATCH groups/{id}/status/{status}`
  - `POST auth/logout`

  Treat a missing or empty body as `{}`.
- **Updates send the whole form, not a partial object.** Every control in the edit form is sent, and unfilled controls are sent as `null`, because the forms call `form.reset()` before filling. **[client]**
  - Treat `null` and `""` as "empty".
  - **`password` is always present on user, student and teacher updates, usually `null`. Never overwrite a stored password with an empty value.** **[recommend]**
- The server should ignore unknown fields instead of rejecting them. The client sometimes sends extra keys, such as `id`, `date_change` and `date_create` on a lead update. **[recommend]**

### 1.4 Response format

- Successful responses are JSON with HTTP 200.
- Lists are **bare JSON arrays**, with no envelope and no pagination. The client paginates, sorts and filters locally. **[client]**
- Write operations return `BaseResponse`:

  ```ts
  interface BaseResponse { success?: boolean; id?: number; error?: string }
  ```

  **Create endpoints must return `id`**. The client uses it to chain follow-up calls: a lead is converted into a student, and a newly added lesson is fetched with `GET lessons/{id}`. **[client]**

### 1.5 Dates and times are ISO 8601 strings

| Type | Format | Example |
|---|---|---|
| `Date` | `YYYY-MM-DD` | `"2026-01-05"` |
| `Time` | `HH:MM`, 24h | `"09:00"` |
| `Moment` | `YYYY-MM-DDTHH:MM:SS+00:00`, UTC | `"2026-12-20T09:00:00+00:00"` |

- Every date field on the wire (`birthday`, `date_start`, `date_create`, ...) is a `Date` or `null`. Every time field (`time_start`, `time`, ...) is a `Time`.
- `Transaction.date_create` and `dateTime` of `POST groups/{id}/attendances` are a `Moment`. A request may leave out the seconds and write `Z` for `+00:00`. Other offsets are refused.
- In a request, `""` means empty, like `null`.
- **Day of week**: `1` = Monday … `7` = Sunday (ISO-8601). **[client]**
- Path dates are zero-padded: `leads/statistic/2026-01-05/2026-12-04/day`.
- The attendance path takes separate integers: `groups/3/attendances/2026/1/5/9/0`.
- Dates and times are school-local wall-clock values and are not converted between time zones. PHP runs in UTC.
- The client keeps `{year, month, day}` and `{hour, minute}` objects internally and converts them in its HTTP layer.

### 1.6 IDs and query parameters

- All IDs are integers. **[client]**
- The only query parameter in use is `GET groups?corporate_manager={userId}`. **[client]**

---

## 2. Authentication and session

### 2.1 How the client sends credentials

Stateless Bearer-token authentication. **[client]**

- `POST auth/login` returns an opaque access token (or a JWT).
- The client stores it in `localStorage` when "Remember me" is checked, otherwise in `sessionStorage`. Nothing is stored in cookies.
- Every request carries it in the standard header:

  ```
  Authorization: Bearer <token>
  ```

  Requests made before login carry no `Authorization` header.
- The token identifies the account, including its auth type (`user`, `student` or `teacher`). No other auth header is sent.
- When any request returns **401**, the client deletes its token and shows the login form. Return 401 for a missing, invalid, expired or revoked token, and **403** for a valid token that lacks permission.
- No server session or cookie is needed. CORS is not involved: the API is same-origin behind `/api`. **[recommend]**

### 2.2 Endpoints

#### `POST auth/demo`: log in to a demo account

The portfolio login form uses this endpoint instead of `auth/login`. No password is needed.

- Request: `{ "role": "admin" }`, one of `admin`, `manager`, `corporate`, `teacher`, `student`.
- Response 200: same as `POST auth/login`.
- 400 for an unknown role, 404 when no demo account is configured for the role (`DEMO_ACCOUNTS`).

#### `POST auth/login`: log in

Request:

```json
{ "login": "admin@admin.ru", "password": "admin", "type": "user" }
```

- `login` is the account email.
- `type` is the **auth type** (`user`, `student` or `teacher`), not the role. `user` covers admins, managers and corporate users. It selects which account table to check.
- "Remember me" is handled on the client only and is not sent.

Response 200:

```json
{
  "token": "<opaque token or JWT>",
  "user": { "id": 1, "name": "Admin", "email": "admin@admin.ru", "role": "admin",
            "photo": null, "company": null }
}
```

- On bad credentials, return **401**. The client shows its own "wrong login or password" message.
- After login, the client sends the user to a page based on the auth type: `user` → `/`, `student` → `/students/{id}`, `teacher` → `/teachers/{id}`.
- A `user`-type login with role `corporate` is redirected to `/users/corporate/{id}` by the route guard.
- Choose a token lifetime that suits "Remember me", for example 30 days. **[recommend]**

#### `GET auth/me`: current user

- Response: `UserClient`, the same shape as `user` above.
- Without a valid token, return **401**. The client calls this on startup and shows the login screen if it fails.

#### `POST auth/logout`

- Revoke the token sent in the `Authorization` header.
- Response: `BaseResponse`, which the client ignores. The client deletes its token whatever the result.

---

## 3. Errors

Error responses use a **non-2xx status** and a JSON body. **[client]**

```json
{ "error": "human readable message" }
```

What the client shows for each kind of error:

| Condition | Client shows |
|---|---|
| Body has `error` matching `Column 'x' cannot be null` | "Поле x обязательно к заполнению!" |
| Body has `error` matching `Duplicate entry 'v' for key 'k'` | "Значение 'v' поля 'k' уже есть в базе данных" |
| Body has any other `error` | "Ошибка " + error |
| No `error`, status 404 | "Не найдено" |
| No `error`, status 401 or 403 | "Нет доступа" |
| Anything else | "Неизвестная ошибка" |

**[recommend]**

- Use 400 for validation errors, 401 when unauthenticated, 403 when the user is authenticated but not allowed, 404 for an unknown id, and 409 for duplicates or a delete that is blocked by dependent records.
- Put a **user-facing Russian message** in `error`. The client shows it verbatim, apart from the two MySQL patterns above.
- Don't leak raw SQL errors, except in the two message formats the client recognizes, if you choose to keep those.

---

## 4. Enumerations

All enum values travel as strings unless noted.

| Enum | Values | Labels in the UI |
|---|---|---|
| `UserRole` | `admin`, `manager`, `corporate`, `teacher`, `student` | Администратор, Менеджер, Корпоративный, Педагог, Ученик |
| `UserAuthType` (login `type`) | `user`, `student`, `teacher` | Пользователь, Ученик, Педагог |
| Staff roles (the `users` table) | `admin`, `manager`, `corporate` | |
| `StudentType` | `simple`, `corporate` | Обычный, Корпоративный |
| `Sex` | `male`, `female` | |
| `LeadStatus` | `new`, `work`, `cancel`, `complete` | Новый, В работе, Отменён, Завершён |
| `GroupStatus` | `other`, `work`, `recruiting`, `archive` | Другое, В работе, Набирается, В архиве |
| `Group.type_visit` | `daytime`, `evening` | Дневная, Вечерняя |
| `HomeworkStatus` | `complete`, `part`, `not_ready` | Готово, Частично, Не готово |
| `TransactionType` | `deposit` (+), `payment` (−), `withdrawal` (−) | Внесение средств / Пополнение, Оплата, Снятие |
| `TransactionEntity` | `student`, `user` | |
| Lead statistic `mode` | `day`, `week`, `month`, `year` | |

Lookup data comes from the server, not from enums: `levels`, `sources`, `categories` and `attendances/statuses`.

The UI reads these values from lookup data:

- **`Category.age`** controls which student form fields are shown: `7` = preschooler, `17` = schoolchild (shows `school` and the parent fields), `18` = adult. **[client]**
- **The first attendance status is the default.** The client assigns `statuses[0].id` when a teacher edits a row without choosing a status. Order the list so that "present" comes first. **[client]**
- `AttendanceStatus.charge = true` means the lesson is billed (see §7.3).
- Loyalty is an integer from `0` to `10`. The client has a color for each value. The default for a new student is `5`.
- Attendance rating is an integer from `0` to `100`. The client caps it at 100.

---

## 5. Data model

Each block shows the shape returned by `GET`. Fields marked *write-only* are accepted on create and update and are never returned.

### 5.1 User (staff: admin, manager, corporate)

```ts
UserClient {
  id: number
  name: string
  email: string            // also the login; unique
  role: 'admin' | 'manager' | 'corporate'
  photo?: string | null    // URL; the client uses it as a CSS background-image
  company?: string | null  // only meaningful for corporate users
  password                 // write-only
}
```

### 5.2 Student

`role` is always `student`.

```ts
Student {
  id, name, email, photo?, role: 'student'
  type: 'simple' | 'corporate'
  phone: string
  sex: 'male' | 'female' | null
  birthday: Date | null
  address: string
  sources: number[]          // Source ids; may be null or empty
  lang_id: number | null
  level_id: number | null
  category_id: number | null
  loyalty: number            // 0-10, default 5
  parent_name, parent_phone, school: string   // used when category.age == 17
  passport: string
  contract_number: string
  corporate_manager: number | null   // User.id of a corporate user; set when type == corporate
  password                   // write-only; the student logs in with type=student
}
```

`POST students` may also include `groups: number[]`, a list of group ids to enroll the new student in. The client only sends this when a lead is converted into a student. **[client]**

### 5.3 Teacher

```ts
TeacherDetail {
  id, name, email, photo?, role: 'teacher'
  phone: string
  sex: 'male' | 'female' | null
  birthday: Date | null
  employment_date: Date | null
  info: string               // ⚠ the form sends this as `description` (see §9)
  rate: number               // read-only; shown in the teacher list (see §9)
  courses: number[]          // Course ids the teacher can teach
  langs: number[]            // Lang ids
  categories: number[]       // Category ids
  password                   // write-only
}
```

`GET teachers` (the list) may omit `courses`, `langs` and `categories`.

### 5.4 Group

```ts
Group {
  id: number
  name: string
  status: 'other' | 'work' | 'recruiting' | 'archive'
  level_id, lang_id, teacher_id, course_id: number | null
  date_start, date_end: Date | null
  cost: number               // price per lesson (see §7.3)
  note: string
  address: string
  type_visit: 'daytime' | 'evening' | null
  email?, comment?           // in the client model, but no form uses them (legacy)
}
```

The client fills in `lang`, `level`, `teacher`, `course` and `statusDto` itself from the lookup lists, so the server returns only the ids. **[client]**

Variants returned by specific endpoints:

| Endpoint | Extra field |
|---|---|
| `GET teachers/{id}/groups` | `students_count: number` (see §9 about `student_count`) |
| `GET students/{id}/groups` | `attendee_count: number`, the lessons this student attended in the group. The client compares it with `course.lessons` to draw a progress bar. |

### 5.5 Lesson (schedule slot)

```ts
Lesson {
  id: number
  group_id: number
  is_regular: boolean
  day_week: number | null    // 1-7; required when is_regular
  date: Date | null       // required when !is_regular (one-off lesson)
  time_start: Time
  time_end: Time
}
```

### 5.6 Attendance

There are two levels of attendance record.

```ts
// One row per held lesson (group + date + start time)
LessonAttendance { id, group_id, date: Date, time: Time, home_work: string | null }

// One row per student per held lesson
AttendanceDetail {
  id: number | null
  student_id: number
  status_id: number | null   // AttendanceStatus.id
  rating: number | null      // 0-100
  comment: string | null
  homework_status: 'complete' | 'part' | 'not_ready' | null
}

AttendanceStatus { id: number, name: string, charge: boolean }
```

### 5.7 Lead

```ts
Lead {
  id: number
  name: string
  phone: string
  comment: string
  status: 'new' | 'work' | 'cancel' | 'complete'
  sources: number[]          // Source ids
  student_id: number | null  // set once the lead is converted into a student
  date_create: Date       // the client sends "today" on create
  date_change: Date       // the server should maintain this
}
```

### 5.8 Course, Lang, lookups, Link, Transaction

```ts
Course   { id, name, lang_id: number, lessons: number /* total lesson count */,
           description: string, total_price: number }
Lang     { id, name, name_dative: string /* "английскому" */, color: string /* "#rrggbb" */ }
Level    { id, name }
Source   { id, name }        // lead/student acquisition channel
Category { id, name, age: number }
Link     { id: number | null, name: string, link: string /* URL */ }

Transaction {
  id: number
  type: 'deposit' | 'payment' | 'withdrawal'
  entity_type: 'student' | 'user'
  entity_id: number          // Student.id or User.id
  value: number              // positive amount; the sign comes from `type`
  date_create: Moment   // set by the server
  description: string
}
```

---

## 6. Endpoints

Each endpoint lists who may call it, using the roles A = admin, M = manager, C = corporate, T = teacher, S = student. "self" means the caller's own record. §8 has the full matrix.

### 6.1 Auth and session

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `POST auth/login` | `{login, password, type}` | `{token, user: UserClient}` | public |
| `POST auth/demo` | `{role}` | `{token, user: UserClient}` | public |
| `GET auth/me` | — | `UserClient` | any authenticated |
| `POST auth/logout` | — | `BaseResponse` | any authenticated |

### 6.2 Staff users

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `GET users` | — | `UserClient[]` (staff only) | A, M |
| `GET users/{id}` | — | `UserClient` | A, M, C (self) |
| `POST users` | `{name, email, role, company, password}` | `{id}` | A, M |
| `PATCH users/{id}` | same, `password` may be null | `BaseResponse` | A, M |
| `DELETE users/{id}` | — | `BaseResponse` | A, M |

Notes:

- `GET users` is also called by the **student form** to fill the "corporate manager" dropdown. The client filters for `role == 'corporate'` itself.
- The role editor offers only `admin`, `manager` and `corporate`. Reject `student` and `teacher` here. **[recommend]**
- Don't let a manager create, promote to or delete an `admin`, and don't let users delete themselves. **[recommend]**

### 6.3 Students

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `GET students` | — | `Student[]` | A, M, T, C (scoped) |
| `GET students/{id}` | — | `Student` | A, M, T, C (own employees), S (self) |
| `POST students` | `Student` fields + optional `groups: number[]` | `{id}` | A, M |
| `PATCH students/{id}` | `Student` fields | `BaseResponse` | A, M |
| `DELETE students/{id}` | — | `BaseResponse` | A, M |
| `GET students/{id}/groups` | — | `(Group & {attendee_count})[]` | A, M, T, C, S (self) |
| `GET students/{id}/attendances` | — | `AttendanceStudent[]` (below) | A, M, T, C, S (self) |
| `GET students/{id}/balance` | — | `{balance: number}` | A, M, S (self) |
| `GET students/{id}/loyalty` | — | `{teacher_id, loyalty}[]` | A, M, T, C (own employees), S (self) |
| `POST students/{id}/loyalty` | `{teacher_id, loyalty}` | `BaseResponse` | S (self), A, M |
| `GET students/{id}/courses` | — | `{student_id, course_id}[]` | A, M, T, C (own employees), S (self) |
| `POST students/{id}/courses/{courseId}` | — | `BaseResponse` | A, M |
| `DELETE students/{id}/courses/{courseId}` | — | `BaseResponse` | A, M |
| `GET students/{id}/manuals` | — | `{links: Link[], linksStudent: Link[]}` | A, M, T, S (self) |

`GET students` is called from more places than the student list:

- the student list itself;
- the "add student to group" picker, used by teachers;
- the group statistics tab, which needs names;
- the corporate finance tab, which shows the student names on transactions.

**Scope it [recommend]**:

- A, M and T get all students. Teachers need the full list to enroll students into groups.
- C gets only students where `corporate_manager = me`.

`AttendanceStudent`, one item per lesson the student had attendance recorded for:

```ts
{
  id, group_id, date: Date, time: Time, home_work,   // from the LessonAttendance
  status_id, rating, comment, homework_status,             // from the student's AttendanceDetail
  cost: number                                             // amount charged for this lesson, 0 if not charged
}
```

The client looks up the group name in `GET groups`, so that call must return every group that appears here (see §6.5).

**`loyalty`** is the student's rating of their group's teacher, from 0 to 10. There is one row per (student, teacher). `POST` is an upsert. A student may rate only the teachers of its current and past groups. Corporate users can read the marks of their employees, because the client loads them together with the groups tab. **[client]**

**`manuals`** [inferred]:

- `links`: the course links (`links/course/{id}`) of every course the student is enrolled in, through `students/{id}/courses` and probably also through their groups' `course_id`. These are read-only for the student.
- `linksStudent`: personal links for this student. A, M and T can edit them.

### 6.4 Student links and course links

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `POST links/student/{studentId}` | `{links: Link[]}` | `BaseResponse` | A, M, T |
| `GET links/course/{courseId}` | — | `Link[]` | A, M, T, S |
| `POST links/course/{courseId}` | `{links: Link[]}` | `BaseResponse` | A, M |

`POST` **replaces the whole set**. New links arrive with `id: null`; links missing from the array are deleted. **[client]**

### 6.5 Groups

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `GET groups` | query: `corporate_manager?` | `Group[]` | all roles (scoped) |
| `GET groups/{id}` | — | `Group` | all roles (scoped) |
| `POST groups` | `{name, status, level_id, lang_id, date_start, date_end, teacher_id, course_id, cost, note, address, type_visit}` | `{id}` | A, M |
| `PATCH groups/{id}` | same | `BaseResponse` | A, M |
| `DELETE groups/{id}` | — | `BaseResponse` | A, M |
| `PATCH groups/{id}/status/{status}` | no body | `BaseResponse` | A, M |
| `GET groups/{id}/students` | — | `Student[]` | all roles (scoped) |
| `POST groups/{id}/students/{studentId}` | no body | `BaseResponse`* | A, M, T |
| `DELETE groups/{id}/students/{studentId}` | — | `BaseResponse`* | A, M, T |
| `GET groups/{id}/statistic` | — | `GroupStudentStatistic[]` | all roles (scoped) |

\* The client types these responses as `Student[]` but ignores them, so `BaseResponse` is fine.

How `GET groups` is used:

- **The client hides archived groups itself.** Return all statuses. **[client]**
- `?corporate_manager={userId}` must return groups that contain at least one student whose `corporate_manager = userId`. The corporate cabinet uses this. **[client]**
- Students and teachers also call `GET groups` without parameters, to look up group names for their attendance history. Scope it [recommend]:
  - A, M: all groups;
  - T: groups where `teacher_id = me`;
  - S: groups the student is in, or has been in;
  - C: same as `?corporate_manager=me`.

  A student's past groups must stay visible, or old attendance rows lose their group name.
- Archiving and restoring use the status endpoint: archive sets `archive`, restore sets `recruiting`.

`GroupStudentStatistic`, one per student in the group:

```ts
{ student_id: number,
  rating: number | null,   // average AttendanceDetail.rating in the last 30 days
  visited_lesson: number,  // marks with a `visited` status in the last 30 days
  total_lesson: number }   // lessons the group held in the last 30 days
```

The client looks up `student_id` in `GET students`.

### 6.6 Lessons (schedule)

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `GET lessons/group/{groupId}` | — | `Lesson[]` | all roles (scoped) |
| `POST lessons/group/{groupId}` | `{is_regular, day_week, date, time_start, time_end}` | `{id}` | A, M, T (own group) |
| `GET lessons/{id}` | — | `Lesson` | as above |
| `PATCH lessons/{id}` | same + `group_id` | `BaseResponse` | A, M, T (own group) |
| `GET lessons/teacher/{teacherId}` | — | `Lesson[]` across all of the teacher's groups | A, M, T (self) |
| **`DELETE lessons/{id}`** | — | `BaseResponse` | A, M, T. **Proposed**: the client has a delete handler but no call yet (see §9). |

Validation [recommend]:

- When `is_regular` is true: `day_week` must be 1-7, and `date` is ignored or stored as null.
- When `is_regular` is false: `date` is required.
- `time_end` must be later than `time_start`.

The group schedule screen and the attendance screen work out lesson occurrences themselves. A regular lesson repeats every week on `day_week`; a one-off lesson happens on `date`. The server only stores slots. **[client]**

### 6.7 Attendance

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `GET attendances/statuses` | — | `AttendanceStatus[]` (ordered) | any authenticated |
| `GET groups/{id}/attendances/{y}/{m}/{d}/{h}/{min}` | — | `LessonAttendanceResponse` | A, M, T, S, C (scoped) |
| `POST groups/{id}/attendances` | `{attendance: AttendanceDetail, dateTime: Moment}` | `BaseResponse` | A, M, T (own group) |
| `POST attendances` | `{id, group_id, date, time, home_work}` | `BaseResponse` | A, M, T (own group) |
| `GET groups/{id}/attendances/{y}/{m}/{d}` | — | `Attendance[]` | (defined in the client, **never called**; optional) |
| `GET teachers/{id}/attendances` | — | `LessonAttendance[]` | A, M, T (self) |

#### `GET groups/{id}/attendances/{y}/{m}/{d}/{h}/{min}`

This loads one held lesson and its per-student records. The key is group + date + `lesson.time_start`.

```ts
LessonAttendanceResponse { id: number | null, home_work: string | null, list: AttendanceDetail[] }
```

If nothing has been recorded yet, return `{ "id": null, "home_work": null, "list": [] }` with status 200, not 404. **`list` must always be an array**, because the client calls `.find` on it. **[client]**

#### `POST groups/{id}/attendances`

This upserts one student's attendance. The client calls it after a 1.5 s debounce whenever a teacher changes status, rating, comment or homework status. **[client]**

```json
{
  "attendance": { "id": null, "student_id": 12, "status_id": 1, "rating": 80,
                  "comment": "молодец", "homework_status": "part" },
  "dateTime":   { "year": 2026, "month": 12, "day": 4, "hour": 18, "minute": 30 }
}
```

The server must:

- find or create the `LessonAttendance` for (group, date, time);
- upsert the `AttendanceDetail` for (lesson attendance, `student_id`). `attendance.id` may be null even when a row already exists, because the client doesn't refresh ids after the first save. **Match on the natural key, not only on `id`.** **[client]**
- apply the billing rules in §7.3.

#### `POST attendances`

This upserts the lesson-level homework text: `{id|null, group_id, date: Date, time: Time, home_work}`. As above, match on (group_id, date, time) when `id` is null.

#### `GET teachers/{id}/attendances`

Lessons the teacher actually held: `LessonAttendance[]` for the teacher's groups. The client adds group names from `GET groups`.

### 6.8 Teachers

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `GET teachers` | — | `Teacher[]` | A, M, T, S, C |
| `GET teachers/{id}` | — | `TeacherDetail` | A, M, T (self) |
| `POST teachers` | `{name, email, password, phone, description, birthday, employment_date, sex, courses[], langs[], categories[]}` | `{id}` | A, M |
| `PATCH teachers/{id}` | same | `BaseResponse` | A, M |
| `DELETE teachers/{id}` | — | `BaseResponse` | A, M |
| `GET teachers/{id}/groups` | — | `(Group & {students_count})[]` | A, M, T (self) |

`GET teachers` is used by every group view to show the teacher's name, phone and email, so every role that can see a group must be able to read it. Return only public fields: id, name, email, phone, photo, rate. **[client]**

### 6.9 Leads and statistics

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `GET leads` | — | `Lead[]` | A, M |
| `POST leads` | `{name, phone, comment, sources, status, date_create, student_id}` | `{id}` | A, M |
| `PATCH leads/{id}` | `Lead` fields | `BaseResponse` | A, M |
| `DELETE leads/{id}` | — | `BaseResponse` | A, M |
| `GET leads/statistic/{from}/{to}/{mode}` | path: `Y-M-D`, `Y-M-D`, `day\|week\|month\|year` | `ResponseLeadStatistic` | A, M |
| `GET statistic` | — | `Statistic` | A, M |

`GET leads/statistic/{from}/{to}/{mode}` response:

```ts
ResponseLeadStatistic {
  list: {
    keys: Date[]                 // bucket start dates, ascending
    new: number[]; work: number[]; cancel: number[]; complete: number[]   // same length as keys
  }
  totalStatistic: { new?, work?, cancel?, complete?: number; total: number }
}
```

- Buckets:
  - `day`: one bucket per calendar day, inclusive of `from` and `to`.
  - `week`: the Monday of each week.
  - `month`: the 1st of the month. The client shows the month name.
  - `year`: Jan 1. The client shows the year.
- Each array holds the count of leads **created** in that bucket, grouped by their **current** status. Empty buckets are zero-filled.
- Only leads created from `from` to `to` are counted, also when the first bucket starts before `from`.
- `totalStatistic` covers the same range. `total` is the sum of the four counts.
- 400 for an unknown mode, an impossible date, `from` after `to`, or more than 3700 buckets.

`GET statistic` response:

```ts
Statistic { leads: number; leadsWeek: number; students: number; groups: number }
```

- `leads`: all leads (the dashboard card says "Лидов всего").
- `leadsWeek`: leads created in the last 7 days, today included.
- `students`: number of students, hidden ones excluded.
- `groups`: number of non-archived groups.

### 6.10 Courses, languages, lookups

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `GET courses` | — | `Course[]` | any authenticated |
| `GET courses/{id}` | — | `Course` | any authenticated |
| `POST courses` | `{name, lang_id, lessons, total_price, description}` | `{id}` | A, M |
| `PATCH courses/{id}` | same | `BaseResponse` | A, M |
| `DELETE courses/{id}` | — | `BaseResponse` | A, M |
| `GET langs` | — | `Lang[]` | any authenticated |
| `POST langs` | `{name, name_dative, color}` | `{id}` | A, M |
| `PATCH langs/{id}` | same | `BaseResponse` | A, M |
| `DELETE langs/{id}` | — | `BaseResponse` | A, M |
| `GET levels` | — | `Level[]` | any authenticated |
| `GET sources` | — | `Source[]` | any authenticated |
| `GET categories` | — | `Category[]` | any authenticated |

The UI has no CRUD for levels, sources or categories. Seed them in a migration.

### 6.11 Transactions and balances

| Method & path | Request | Response | Roles |
|---|---|---|---|
| `GET transactions/student/{studentId}` | — | `Transaction[]` | A, M, S (self) |
| `POST transactions/student/{studentId}` | `{type, value, description}` | `{id}` | A, M |
| `DELETE transactions/{id}` | — | `BaseResponse` | A, M |
| `GET transactions/corporate-user/{userId}` | — | `Transaction[]` | A, M, C (self) |
| `GET transactions/corporate-user/{userId}/balance` | — | `{balance: number}` | A, M, C (self) |
| `POST transactions/user/{userId}` | `{type, value, description}` | `{id}` | A, M |

Notes:

- The server sets `entity_type`, `entity_id` and `date_create`.
- `value` must be > 0. Reject a negative or zero value. **[recommend]** The client sends it as a string, `""` or `null`.
- Lists are ordered from the newest. `GET students/{id}/balance` is in §6.3.
- `GET transactions/corporate-user/{id}` must return **both** of these [client]:
  - transactions with `entity_type = user` and `entity_id = id`, such as deposits made by the company;
  - transactions with `entity_type = student` for students where `corporate_manager = id`, such as lesson charges. The client looks these students up by `entity_id` to show their names.

### 6.12 Documents

| Method & path | Response | Roles |
|---|---|---|
| `GET docs/student-contract/{studentId}/{groupId}` | `text/html` contract document | A, M |

- The client fetches the HTML with the normal `Authorization` header, then shows it in an iframe through `srcdoc` and converts `iframe.contentDocument` to `.docx` in the browser. **[client]**
- Return a complete, self-contained HTML document. Relative links and scripts won't resolve inside `srcdoc`. **[client]**
- The contract is only offered for `simple` students. **[client]**
- Fill the template from: the student's name, passport, address, birthday and `contract_number`; for minors, `parent_name` and `parent_phone`; the group's course, lang, cost, date_start, date_end and address; and the course's `total_price` and `lessons`. **[inferred]**
- Inline all CSS. The docx converter only keeps inline styles. **[recommend]**

---

## 7. Business rules

### 7.1 Lead → student conversion **[client]**

1. A manager clicks "create student" on a lead. The student form opens pre-filled with the lead's name and phone, and may let the manager pick groups.
2. `POST students` is sent with `groups?: number[]`. The server creates the student and enrolls them in those groups, inside one transaction. The response returns `id`.
3. The client then sends `PATCH leads/{leadId}` with the full lead and `student_id = id`.

   It would be more robust for the server to set `status = 'complete'` at the same time, if that is the business intent. **[recommend]**

The lead list shows "only actual" leads by default, meaning leads where `student_id` is null.

### 7.2 Group membership

- Group membership is many-to-many. Enrolling a student who is already in the group is a no-op and returns 200. **[recommend]**
- Removing a student does not delete their attendance or transactions. **[recommend]**

### 7.3 Billing (confirmed with the legacy data, 2026-12-21)

When `POST groups/{id}/attendances` saves a status:

- **If `status.charge = true`**, the student owes `group.cost` for that lesson. Record it as a `payment` transaction:
  - for a **`simple`** student: `entity_type = student`, `entity_id = student.id`, so it lowers the student's balance;
  - for a **`corporate`** student, the student has **no balance tab** in the UI; the company pays. Record it as `entity_type = student` and count it in the corporate user's balance through `corporate_manager`. This matches how `transactions/corporate-user/{id}` mixes both entity types.
- The charge is **idempotent per (student, lesson attendance)**:
  - Re-saving with another charged status, or changing the rating or comment, must not charge twice.
  - Only a mark that becomes billable is charged: a new mark, or one whose status had no `charge`. Editing an old unpaid mark doesn't charge it (decided 2026-12-21).
  - Changing to a non-charged status must void or delete the charge.
  - The amount is fixed when the charge is created. A later change of `group.cost` doesn't change it.
  - Store a reference to the attendance detail on the transaction (`attendee_id`, unique) so the charge can be matched later.
- `AttendanceStudent.cost` in `GET students/{id}/attendances` is the amount charged for that row.

Balances:

```
student balance   = Σ deposit − Σ payment − Σ withdrawal    (entity = this student)

corporate balance = Σ deposit − Σ payment − Σ withdrawal   (entity = user, this corporate user)
                  − Σ payment                              (entity = student, corporate_manager = user)
```

Students may also have `deposit`/`withdrawal`/`payment` rows entered by hand on the balance tab.

### 7.4 Attendance identity

A held lesson is identified by **(group_id, date, time)**, where `time` is the `time_start` of the schedule slot. It is not linked to `lessons.id`.

Consequence: if a manager edits a regular lesson's start time, the attendance already recorded stays under the old time. The client asks for the new time, so those records no longer appear on the attendance screen. Keep this behavior for compatibility. Consider adding a nullable `lesson_id` later. **[recommend]**

### 7.5 Deletes **[recommend]**

| Entity | On delete |
|---|---|
| Student | Soft-delete (keep transactions and attendance for accounting), or 409 if they have transactions. |
| Teacher | 409 if they are assigned to an active group. Otherwise soft-delete. |
| Group | Archive is the normal path. Hard delete only when there is no attendance. |
| Course, Lang | 409 if referenced by groups, students or teachers. |
| Transaction | Hard delete is allowed (the UI offers it). Recompute balances. |
| Lead | Hard delete. |

### 7.6 Passwords and accounts

- Store passwords hashed (bcrypt/argon2). **[recommend]**
- Emails must be unique within each auth table: users, students, teachers. **[recommend]**
- The client knows the duplicate-entry message format; see §3.

---

## 8. Authorization matrix

The client hides buttons by role (`appRole`, the route guard), but **all of these checks must also be enforced on the server**. In the matrix, "own" means the caller's own record, or a record linked to them: a teacher's own groups, a student's own record, a corporate user's employees.

| Area | admin | manager | corporate | teacher | student |
|---|---|---|---|---|---|
| Dashboard / `statistic`, `leads/statistic` | ✔ | ✔ | — | — | — |
| Staff users CRUD | ✔ | ✔ | read self | — | — |
| Leads CRUD | ✔ | ✔ | — | — | — |
| Students list | ✔ | ✔ | own employees | ✔ (read) | — |
| Student create/update/delete | ✔ | ✔ | — | — | — |
| Student card, groups, attendance, courses (read) | ✔ | ✔ | own employees | ✔ | self |
| Student balance and transactions (read) | ✔ | ✔ | — | — | self |
| Student transactions (write/delete) | ✔ | ✔ | — | — | — |
| Student courses (add/remove) | ✔ | ✔ | — | — | — |
| Student manuals: read / edit personal links | ✔ / ✔ | ✔ / ✔ | — | ✔ / ✔ | self / — |
| Rate teacher (`students/{id}/loyalty` POST) | ✔ | ✔ | — | — | self |
| Contract document | ✔ | ✔ | — | — | — |
| Groups list / view | ✔ | ✔ | groups with own employees | own | own |
| Group create/update/delete/archive | ✔ | ✔ | — | — | — |
| Group members (add/remove) | ✔ | ✔ | — | own groups | — |
| Group schedule (read / edit) | ✔ / ✔ | ✔ / ✔ | read / — | own / own | own / — |
| Group attendance (read / write) | ✔ / ✔ | ✔ / ✔ | read* / — | own / own | own (read) / — |
| Group statistic | ✔ | ✔ | ✔ (scoped) | own | own |
| Teachers list (read) | ✔ | ✔ | public fields | public fields | public fields |
| Teacher create/update/delete | ✔ | ✔ | — | — | — |
| Teacher card, schedule, groups, lessons held | ✔ | ✔ | — | self | — |
| Courses, langs (read) | ✔ | ✔ | ✔ | ✔ | ✔ |
| Courses, langs, course links (write) | ✔ | ✔ | — | — | — |
| Corporate cabinet (`users/{id}`, corporate transactions, balance) | ✔ | ✔ | self | — | — |
| Corporate deposit (`POST transactions/user/{id}`) | ✔ | ✔ | — | — | — |

\* The recent commit history ("corporate user access to schedule and attendee / student in group") shows that corporate users were given read access to the groups their employees are in.

---

## 9. Discrepancies and open questions

These are places where the client is inconsistent with itself or leaves something undefined. Decide each one before implementing, and fix the client where noted.

| # | Issue | Suggested resolution |
|---|---|---|
| 1 | The teacher form sends **`description`**, but the `Teacher` model and the teacher card use **`info`**. | Accept both on write, store as one column, and return both keys. Or rename the form control to `info`. |
| 2 | `Teacher.rate` is shown in the teacher list but is not in any form. | Make it read-only and computed, for example the average `loyalty` students gave the teacher (0-10). Confirm. |
| 3 | `GroupDetail.student_count` (the model) vs **`students_count`** (the template). | Return `students_count`. Optionally return both. |
| 4 | `Group.email` and `Group.comment` are in the model, but no form uses them. | Drop them or keep them nullable. They are not required. |
| 5 | The lesson editor has a delete event, but `GroupsService` has no delete call. | Implement `DELETE lessons/{id}` and add the client method. |
| 6 | `GET groups/{id}/attendances/{y}/{m}/{d}` is defined but never called. | Optional. If implemented, return `Attendance[]` for that day, including `students`. |
| 7 | ~~`AuthSend.type` is typed as `UserRole`.~~ | Fixed: it is now `UserAuthType`. |
| 8 | The add and remove group-member calls are typed as returning `Student[]`. | Return `BaseResponse`; nothing reads the body. |
| 9 | Only the client defines `Lead.date_create` (as today). | The server should default it when null and always maintain `date_change`. |
| 10 | The meanings of `GroupStudentStatistic` fields, the `Statistic` counters and the lead-statistic bucketing are not defined anywhere. | §6.5 and §6.9 describe what the API does. |
| 11 | The billing model (§7.3) is inferred. | Confirm: charge per attended lesson = `group.cost`? Is it skipped for groups linked to a pre-paid `course.total_price`? |
| 12 | Attendance is keyed by time, not by lesson id (§7.4). | Accept for now. Plan a `lesson_id` link later. |
| 13 | ~~`remember: false` gives the client no token.~~ | Fixed: the token is always returned; the client keeps it in `sessionStorage` (§2.1). |
| 14 | `GET students` is used by corporate users and teachers outside the student list. | Use the scoping in §6.3. Watch the payload size: the client loads the whole table. |
| 15 | No pagination anywhere. The client loads full tables (students, leads, groups). | Acceptable at a single school's scale. Make the list queries indexed and avoid N+1 queries. |

---

## 10. Suggested storage schema

This is a relational layout that maps directly onto the wire shapes above. Column types are indicative.

```
users            id, name, email UNIQUE, password_hash, role ENUM(admin,manager,corporate),
                 company NULL, photo NULL, created_at, deleted_at NULL
students         id, name, email UNIQUE NULL, password_hash NULL, photo NULL,
                 type ENUM(simple,corporate), phone, sex NULL, birthday DATE NULL, address,
                 lang_id FK NULL, level_id FK NULL, category_id FK NULL, loyalty TINYINT DEFAULT 5,
                 parent_name, parent_phone, school, passport, contract_number,
                 corporate_manager FK users NULL, deleted_at NULL
student_sources  student_id, source_id                          PK(student_id, source_id)
teachers         id, name, email UNIQUE, password_hash, photo NULL, phone, sex NULL,
                 birthday DATE NULL, employment_date DATE NULL, info TEXT, deleted_at NULL
teacher_courses / teacher_langs / teacher_categories            (teacher_id, x_id) PK
sessions         token PK, account_type ENUM(user,student,teacher), account_id, expires_at

langs            id, name, name_dative, color
levels           id, name
categories       id, name, age
sources          id, name
courses          id, name, lang_id FK, lessons INT, description TEXT, total_price DECIMAL
links            id, owner_type ENUM(course,student), owner_id, name, link, position

groups           id, name, status ENUM(other,work,recruiting,archive), level_id, lang_id,
                 teacher_id, course_id, date_start, date_end, cost DECIMAL, note, address,
                 type_visit ENUM(daytime,evening) NULL
group_students   group_id, student_id, joined_at                PK(group_id, student_id)
student_courses  student_id, course_id                          PK(student_id, course_id)
teacher_loyalty  student_id, teacher_id, loyalty TINYINT         PK(student_id, teacher_id)

lessons          id, group_id FK, is_regular BOOL, day_week TINYINT NULL, date DATE NULL,
                 time_start TIME, time_end TIME
attendance_statuses  id, name, charge BOOL, position             -- position 1 = default
lesson_attendances   id, group_id, date DATE, time TIME, home_work TEXT NULL
                     UNIQUE(group_id, date, time)
attendance_details   id, lesson_attendance_id FK, student_id FK, status_id FK NULL,
                     rating TINYINT NULL, comment TEXT NULL,
                     homework_status ENUM(complete,part,not_ready) NULL
                     UNIQUE(lesson_attendance_id, student_id)

transactions     id, type ENUM(deposit,payment,withdrawal), entity_type ENUM(student,user),
                 entity_id, value DECIMAL > 0, description, created_at DATETIME,
                 attendance_detail_id FK NULL UNIQUE               -- idempotent lesson charges
leads            id, name, phone, comment, status ENUM(new,work,cancel,complete),
                 student_id FK NULL, date_create DATE, date_change DATE
lead_sources     lead_id, source_id
```

Serialization helpers needed everywhere:

- `DATE` → `"YYYY-MM-DD"`
- `TIME` → `"HH:MM"`
- `DATETIME` → `"YYYY-MM-DDTHH:MM:SS+00:00"`
- the reverse of each, accepting `null`.

---

## 11. Endpoint index

77 endpoints are called by the client today, plus 1 proposed (`DELETE lessons/{id}`) and 1 optional.

```
POST   auth/login
POST   auth/demo
GET    auth/me
POST   auth/logout

GET    users                       POST   users
GET    users/{id}                  PATCH  users/{id}          DELETE users/{id}

GET    students                    POST   students
GET    students/{id}               PATCH  students/{id}       DELETE students/{id}
GET    students/{id}/groups
GET    students/{id}/attendances
GET    students/{id}/balance
GET    students/{id}/loyalty       POST   students/{id}/loyalty
GET    students/{id}/courses
POST   students/{id}/courses/{courseId}
DELETE students/{id}/courses/{courseId}
GET    students/{id}/manuals
POST   links/student/{studentId}
GET    links/course/{courseId}     POST   links/course/{courseId}

GET    teachers                    POST   teachers
GET    teachers/{id}               PATCH  teachers/{id}       DELETE teachers/{id}
GET    teachers/{id}/groups
GET    teachers/{id}/attendances

GET    groups[?corporate_manager]  POST   groups
GET    groups/{id}                 PATCH  groups/{id}         DELETE groups/{id}
PATCH  groups/{id}/status/{status}
GET    groups/{id}/students
POST   groups/{id}/students/{studentId}
DELETE groups/{id}/students/{studentId}
GET    groups/{id}/statistic
GET    groups/{id}/attendances/{y}/{m}/{d}/{h}/{min}
POST   groups/{id}/attendances
GET    groups/{id}/attendances/{y}/{m}/{d}          (optional, unused)

GET    lessons/group/{groupId}     POST   lessons/group/{groupId}
GET    lessons/{id}                PATCH  lessons/{id}        DELETE lessons/{id} (proposed)
GET    lessons/teacher/{teacherId}

GET    attendances/statuses
POST   attendances

GET    leads                       POST   leads
PATCH  leads/{id}                  DELETE leads/{id}
GET    leads/statistic/{from}/{to}/{mode}
GET    statistic

GET    courses                     POST   courses
GET    courses/{id}                PATCH  courses/{id}        DELETE courses/{id}
GET    langs                       POST   langs
PATCH  langs/{id}                  DELETE langs/{id}
GET    levels
GET    sources
GET    categories

GET    transactions/student/{studentId}
POST   transactions/student/{studentId}
DELETE transactions/{id}
GET    transactions/corporate-user/{userId}
GET    transactions/corporate-user/{userId}/balance
POST   transactions/user/{userId}

GET    docs/student-contract/{studentId}/{groupId}   (text/html, Bearer auth)
```
