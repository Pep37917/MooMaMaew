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
| `content` | The word bank: `Word`, `Cluster`, `TypeTag`, `Example`, `ThaiAlternative`, `Syllable`, `WordComponent`, `SyllableAudio`, `Dictionary` | editors + admin |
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
| Auth | `POST /auth/signup`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me` |
| Words | `GET /words` (`?q=&cluster=&tone=&page=&pageSize=`), `GET /words/{id}` |
| Clusters | `GET /clusters`, `GET /clusters/{id}` |
| Lessons | `GET /lessons/next`, `POST /lessons/complete` |
| Reviews | `GET /reviews/next`, `POST /answers` |
| Alternative review | `GET /alt-reviews/next`, `POST /alt-reviews/{id}/check`, `POST /alt-reviews/{id}/complete` |
| Learner's own data | `POST/DELETE /words/{id}/synonyms`, `PUT/DELETE /words/{id}/note`, `GET/PUT /me/dictionaries`, `GET /dictionaries` |
| Dashboard | `GET /dashboard` |
| Account | `DELETE /auth/me` (`{"password", "confirm": "DELETE"}`) |
| **Back-office** (editor/admin) | `/manage/clusters`, `/manage/words` (CRUD, drafts included), `/manage/words/{id}/audio`, `/manage/syllable-audio`, `/manage/syllable-audio/plan`, `/manage/import` |

`/lessons/next` and `/reviews/next` take `?cluster=` to study one category; `/reviews/next?shuffle=true` randomizes.

**Audio** uploads (mp3/m4a/wav/ogg/webm, max 5 MB, content-checked) are stored under
`MEDIA_ROOT` and served by Nginx at `/media/`. `GET /manage/syllable-audio/plan`
answers "how many recordings do we need?" in distinct syllable + tone pairs
(`?includeDecoys=true` adds every other tone for the tone quiz).

**Auth**: `Authorization: Bearer <access>`. Access tokens last 15 min, refresh
tokens 30 days; each refresh rotates the refresh token, logout revokes it.
A refresh token used again more than 30 s after its rotation is treated as
stolen and ends every session of that account; so does a password change.
Login is limited per IP (10/min, in Nginx and in Django) and per account (10
wrong passwords → locked for 15 min). Security review:
[`docs/backend/security-review.md`](../docs/backend/security-review.md).

**Errors** always look like `{"error": {"status", "code", "message", "details"?}}`.
Codes: `not_authenticated`, `token_expired` (refresh and retry), `token_invalid`,
`refresh_expired` (sign in again), `invalid_credentials`, `email_taken`,
`duplicate_submission` (409), `validation_error` (422), `rate_limited` (429),
`not_found`.

**Grading** (`learning/grading.py`) copies the frontend's two rules exactly.
`learning/grading_cases.json` holds shared cases that the frontend's tests
should load too, so the two implementations cannot drift.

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
updated; for each word in the file its examples, alternatives, syllables and
components are replaced. Words not in the file are never touched. New words
start as Draft unless published at import. Rules live in `content/importer.py`.

## Roles

`User.role` is the only thing to set. On save it derives `is_staff`,
`is_superuser` and membership of the **Editors** group, which holds every
permission on the `content` app and nothing else (re-synced after each `migrate`).

## Mastery

`WordProgress` stores the SRS interval, ease and reps; the mastery `pct` is
computed from the interval in `learning/srs.py` and never stored. The curve is
calibrated to the frontend's tiers (1–49 / 50–74 / 75–99 / 100). Its constants
are a proposal awaiting client sign-off.

## Open decisions reflected in the model

- **Dictionaries**: built as "per learner, applied to every word"
  (`UserDictionary`), the option the client leaned toward. Not yet confirmed.
- **Audio**: `SyllableAudio` is keyed by (romanization without tone marks, tone).
  Whether tone-quiz decoys need their own recordings is still open.
- **"Sunset"** means both the top mastery tier and the "sunsetted words" page in
  the frontend. Nothing in the backend uses the word yet; rename before it does.
