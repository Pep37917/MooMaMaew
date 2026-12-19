# Security review — phase 1 API

Date: 2026-12-08 · Scope: `backend/` (Django + Ninja API, admin, importer,
uploads) and `deploy/` (Nginx, Compose, backups). Checked against the OWASP
API Security Top 10.

## Summary

No critical issues. Six problems were found and fixed in this review. The main
ones: the login rate limit could be bypassed, and stolen sessions could not be
cut off. Three items are left for launch and are listed at the end.

## Fixed in this review

| # | Problem | Risk | Fix |
|---|---|---|---|
| 1 | The login rate limit keyed on the whole `X-Forwarded-For` header, which the client controls. A fake header on each request removed the limit. | High: unlimited password guessing | `NUM_PROXIES` setting (Compose sets `1` for Nginx). The limit now uses the address Nginx saw. Test: `test_forged_x_forwarded_for_does_not_dodge_the_ip_limit` |
| 2 | The only limit was per IP. A botnet could try many passwords on one account. | Medium | Per-account lockout: 10 wrong passwords lock that email for 15 minutes (`LOGIN_FAILURE_*`). A successful login resets the count. |
| 3 | A stolen refresh token stayed usable for 30 days, and nothing noticed when it was used twice. | Medium | Reuse detection: a rotated token presented again more than 30 s later ends every session of the account. The 30 s grace covers two tabs refreshing together. |
| 4 | Changing or resetting a password (for example by an admin after a compromise) left old sessions signed in. | Medium | `User.save()` revokes all refresh tokens when the password changed. |
| 5 | `DELETE /auth/me` checks the password without a limit, so someone holding a stolen access token could guess the password. | Low | Limited to 5 per minute per user. |
| 6 | Uploaded `.xlsx` files were parsed without XML-bomb protection. | Low: only editors can upload | Added `defusedxml`; openpyxl uses it automatically. |
| + | Admin and API login had no limit before Django. | Defence in depth | Nginx `limit_req` on `/admin/login/` and `/api/auth/login|signup`: 10/min per IP, burst 5. |

## Checked and fine

- **Object-level access (BOLA):** every learner query filters by `request.auth`. Learners can't read or change another learner's progress, notes, synonyms or dictionaries. Draft words and prompts are hidden outside `/manage`.
- **Function-level access:** `/manage/*` requires `content.change_word`, read from the database on every request. The `role` claim in the token is never trusted. A demoted editor loses access at once.
- **Tokens:**
  - HS256 with the algorithm pinned.
  - The token type is checked, so a refresh token can't be used as an access token.
  - Expiry is enforced.
  - Disabled accounts are rejected.
  - Only token ids are stored, never the tokens themselves.
- **Passwords:** Django's validators and PBKDF2 hashing. Login answers the same way whether or not the email exists.
- **Injection:** the ORM only. No raw SQL, `extra()`, `mark_safe`, `eval` or shell calls.
- **Uploads:**
  - Checks for audio: extension, a 5 MB limit and the file's real content (magic bytes).
  - Django cleans file names.
  - Nginx serves `/media/` with `nosniff`, so an upload can't run as HTML or script.
- **Input sizes:** list endpoints cap `pageSize`/`limit` at 200, request bodies are capped at 6 MB in Django and 20 MB in Nginx, and every schema field has a length limit.
- **Transport and headers:** when `DEBUG` is off:
  - HTTPS redirect
  - HSTS
  - Secure cookies
  - `X-Frame-Options: DENY`
  - `nosniff`
  - A strict referrer policy
  - CORS allows only the frontend's origin.
- **Secrets:**
  - Nothing secret is committed.
  - `DJANGO_SECRET_KEY` is required when `DEBUG` is off.
  - The JWT key can be separate from it.
  - `deploy/.env` is git-ignored.
- **Account deletion:** needs the password and typing `DELETE`. It cascades to all learner data. An admin can't delete their own account.
- **Backups:**
  - The database and media are dumped every night.
  - Old copies are pruned.
  - Restoring needs typing `RESTORE`.
  - Off-site copy is optional.
- `manage.py check --deploy` passes apart from the items below.

## Open: before launch

1. **Email and Google values**: password reset and Google sign-in are built (2026-12-20) and stay off until `EMAIL_*` and `GOOGLE_CLIENT_ID` are set on the server; see `deploy/DEPLOY.md`. Neither has been tried against the real provider yet.
2. ~~HTTPS certificate~~ Done 2026-12-20: Let's Encrypt certificate for `api.moomamaew.io`, renewed by the `certbot` container; Nginx reloads every 6 hours to pick up the new one.
3. **Decide whether to expose `/api/docs` and `/admin/` publicly.** Both are open now. For the admin, the options are an IP allow-list in Nginx or a less obvious path.

## Accepted risks

- After logout, a password change or account deletion, the **access token** stays valid for up to 15 minutes. This is how stateless JWTs work, and refresh is blocked at once.
- The per-account lockout can be abused to lock a known learner out for 15 minutes. Login from other IPs is blocked too. That is safer than unlimited guessing; a CAPTCHA can be added if it happens in practice.
- **HSTS** without `includeSubDomains`/`preload`, because the client's other subdomains are not known yet (`security.W005`, `W021`).
- Tokens are stored in the browser's `localStorage`, as agreed in the architecture document. An XSS bug in the frontend could read them. The React frontend escapes all output and uses no `dangerouslySetInnerHTML`.
