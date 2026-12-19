# MooMaMaew API

Django 6.1 + Django Ninja backend for the MooMaMaew vocabulary app.

## Run locally

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py createsuperuser
.venv/bin/python manage.py runserver
```

To see the app with the prototype's sample words (dev only, refuses to run with DEBUG off):

```bash
.venv/bin/python manage.py seed_prototype
```

Then run the frontend from the repo root with `npm run dev` (it calls
`VITE_API_BASE_URL`, default `http://localhost:8000`).

- Admin: http://localhost:8000/admin/
- API docs: http://localhost:8000/api/docs
- Tests: `.venv/bin/python manage.py test`

Configuration comes from environment variables; see `.env.example`.

## Apps

| App | Holds | Who edits it |
|---|---|---|
| `accounts` | `User` (email login) with `role`: learner / editor / admin | admin |
| `content` | The word bank: `Word`, `Cluster`, `TypeTag`, `Example`, `ThaiAlternative`, `WordComponent`, `Dictionary` | editors + admin |
| `learning` | Per-learner state: `WordProgress` (SRS schedule), `ReviewAnswer` log, `UserSynonym`, `WordNote`, `UserDictionary` | the app; admin can view |

`content` mirrors the schema in the frontend's `src/data/words.js` and the Excel
template in `docs/import-template/`. The per-learner fields of that schema
(`pct`, `stats`, `note`, `userSyns`, `dictionaries`) live in `learning`.

## API

Full reference with try-it-out: `/api/docs`. Word payloads use the exact field
names of the frontend's `src/data/words.js`.

**Postman**: import the three files in
[`docs/backend/postman/`](../docs/backend/postman/) (collection + local and
production environments), fill in `email` / `password` in the environment, run
**auth → Signup** or **Login** — the tokens are saved for every other request.
The **manage** folder (editor account) creates, edits and deletes its own test
cluster and word, so it can run top to bottom without touching real content.
The collection is generated from the code: after changing an endpoint, run
`python manage.py export_postman`; a test fails while the committed copy is
stale, and another runs every request in it against sample data.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/signup`, `/auth/login`, `/auth/google`, `/auth/password/forgot`, `/auth/password/reset`, `/auth/refresh`, `/auth/logout`, `GET /auth/me`, `/auth/config` |
| Words | `GET /words` (`?q=&cluster=&page=&pageSize=`), `GET /words/{id}` |
| Clusters | `GET /clusters`, `GET /clusters/{id}` |
| Lessons | `GET /lessons/next`, `POST /lessons/complete` |
| Reviews | `GET /reviews/next`, `POST /answers` |
| Alternative review | `GET /alt-reviews/next`, `POST /alt-reviews/{id}/check`, `POST /alt-reviews/{id}/complete` |
| Learner's own data | `POST/DELETE /words/{id}/synonyms`, `PUT/DELETE /words/{id}/note`, `GET/PUT /me/dictionaries`, `GET /dictionaries` |
| Dashboard | `GET /dashboard` |
| Account | `DELETE /auth/me` (`{"password", "confirm": "DELETE"}`) |
| **Back-office** (editor/admin) | `/manage/clusters`, `/manage/words` (CRUD, drafts included), `/manage/words/{id}/audio`, `/manage/import` |

`/lessons/next` and `/reviews/next` take `?cluster=` to study one category; `/reviews/next?shuffle=true` randomizes.

**Audio** uploads (mp3/m4a/wav/ogg/webm, max 5 MB, content-checked) are stored under
`MEDIA_ROOT` and served by Nginx at `/media/`. One recording per word.

**No tones, no romanization** (client decision, Dec 2026): answers are graded on
meaning only, and words carry no `roman`/`tone`. Word ids are usually running
numbers (`1`, `2`, …), so ไม่ and ไม้ never collide; lists are in import order.

**Auth**: `Authorization: Bearer <access>`. Access tokens last 15 min, refresh
tokens 30 days; each refresh rotates the refresh token, logout revokes it.
A refresh token used again more than 30 s after its rotation is treated as
stolen and ends every session of that account; so does a password change.
Login is limited per IP (10/min, in Nginx and in Django) and per account (10
wrong passwords → locked for 15 min). Security review:
[`docs/backend/security-review.md`](../docs/backend/security-review.md).

**Forgot password**: `/auth/password/forgot` always answers 204 and emails a
link (one use, one hour, 3 per address per hour). `/auth/password/reset` sets
the password, ends every other session and returns a new one. Needs the
`EMAIL_*` settings; locally the email is printed in the server's console.

**Google sign-in**: the browser sends the ID token from Google's button to
`/auth/google`; only `GOOGLE_CLIENT_ID` is needed, no secret. A learner account
with the same Gmail/Workspace address is linked; if that address was never
proven, its old password stops working, so nobody can register someone else's
address in advance. Staff accounts are never linked this way.

`GET /auth/config` tells the web app which of the two to show, so both stay
hidden until their settings are filled in on the server.

**Errors** always look like `{"error": {"status", "code", "message", "details"?}}`.
Codes: `not_authenticated`, `token_expired` (refresh and retry), `token_invalid`,
`refresh_expired` (sign in again), `invalid_credentials`, `email_taken`,
`use_password` (409), `reset_link_invalid` (400), `not_configured` (503),
`duplicate_submission` (409), `validation_error` (422), `rate_limited` (429),
`not_found`.

**Grading** (`learning/grading.py`, mirrored by `src/utils/grading.js`):
accepted answers are the word's meanings plus the learner's own synonyms.
Small typos count (client decision): words of 4–5 letters allow 1 edit, 6+
letters 2, 3 letters or fewer none; the answer then carries `typo: true` so the
app can show the right spelling. `learning/grading_cases.json` is run by both
sides (`manage.py test`, `npm run test:grading`), so they cannot drift.

Not served yet (no rules defined): `progressStats`, `milestones`,
`reviewsTotal.percentile`.

## Database diagram

[`docs/backend/er-diagram.md`](../docs/backend/er-diagram.md), regenerated with
`python manage.py er_diagram > ../docs/backend/er-diagram.md` after model changes.

## Deployment

Docker Compose (PostgreSQL + gunicorn + Nginx/HTTPS + nightly backups): see
[`deploy/DEPLOY.md`](../deploy/DEPLOY.md).

## Importing the word bank

Template: `docs/import-template/MooMaMaew-word-import-template.xlsx`.

- **Content team**: Admin → Words → *Import from Excel*. The file is checked
  first and every problem is listed by sheet, row and column; nothing is saved
  until *Import now* is pressed.
- **Developers**: `.venv/bin/python manage.py import_words <file.xlsx | folder-of-csvs> [--dry-run] [--publish]`

All or nothing: one bad row and nothing is written. Words are matched by id and
updated; for each word in the file its examples, alternatives and components
are replaced. Meanings are three columns, `meaning_1` (required, shown in the
app) to `meaning_3`; all are accepted answers. In Examples and
ThaiAlternatives, the optional `word_thai` column (a formula in the template)
shows the Thai word for the typed id and is checked against it. A file made
with the old template (roman/tone columns) is refused with a clear message. Words not in the file are never touched. New words
start as Draft unless published at import. Rules live in `content/importer.py`.

## Roles

`User.role` is the only thing to set. On save it derives `is_staff`,
`is_superuser` and membership of the **Editors** group, which holds every
permission on the `content` app and nothing else (re-synced after each `migrate`).

## Mastery

Client rule (`learning/srs.py`): each word a learner has met sits on a stage
0–5. A correct review moves it up one stage, a wrong one down one; the app
shows stage × 20 %. Stage 5 is **Sunset**: the word is learned and never comes
up for review again. Next review after a stage: 0–1 → 1 day, 2 → 3 days,
3 → 7 days, 4 → 14 days. Only the first answer while a word is due moves it.

## Open decisions reflected in the model

- **Dictionaries**: built as "per learner, applied to every word"
  (`UserDictionary`), the option the client leaned toward. Not yet confirmed.
- **"Sunset"** is now the backend's stage 5 and the top mastery tier. The
  frontend's "sunsetted words" page uses the same word; check they mean the
  same list before wiring that page.
