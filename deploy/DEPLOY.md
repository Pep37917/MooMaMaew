# Deploying the MooMaMaew API

One VPS runs everything with Docker Compose:

| Container | Role |
|---|---|
| `db` | PostgreSQL 17. Data in the `pgdata` volume. |
| `api` | Django + gunicorn. Runs migrations on start. Uploaded audio in the `media` volume. |
| `nginx` | HTTPS, serves `/static/` and `/media/`, proxies everything else to `api`. |
| `certbot` | Renews the Let's Encrypt certificate. |

The frontend is a static build hosted separately (Cloudflare Pages / Vercel / Netlify),
pointed at the API with `VITE_API_BASE_URL=https://<API_DOMAIN>`.

## What you need first

- A VPS — 2 vCPU / 4 GB RAM / 40 GB SSD, Ubuntu 24.04 is plenty for phase 1.
- A domain with an **A record** for the API (e.g. `api.example.com`) pointing at the VPS.
- Ports 22, 80 and 443 open.

All accounts (VPS, DNS, email, backups) belong to the client, with us as collaborators.

## First-time setup

```bash
# 1. Docker
curl -fsSL https://get.docker.com | sh

# 2. Code
sudo mkdir -p /opt/moomamaew && sudo chown "$USER" /opt/moomamaew
git clone https://github.com/Pep37917/MooMaMaew.git /opt/moomamaew
cd /opt/moomamaew/deploy

# 3. Settings — fill in every value
cp .env.example .env && nano .env && chmod 600 .env

# 4. First certificate (nginx isn't running yet, so certbot answers on port 80 itself)
set -a; . ./.env; set +a
docker compose run --rm -p 80:80 --entrypoint certbot certbot certonly --standalone \
  -d "$API_DOMAIN" --email "$LETSENCRYPT_EMAIL" --agree-tos --no-eff-email

# 5. Start
docker compose up -d --build
docker compose ps            # all "healthy" / "running"
curl https://$API_DOMAIN/api/health

# 6. First admin account
docker compose exec api python manage.py createsuperuser
```

Admin: `https://<API_DOMAIN>/admin/` · API docs: `https://<API_DOMAIN>/api/docs`

## Updating

The live server (Hostinger VPS) has no GitHub access; its `/opt/moomamaew` is a
git checkout on branch `production` that accepts pushes over SSH. From a
developer machine, with the commit to release checked out:

```bash
git push root@<VPS_IP>:/opt/moomamaew HEAD:production
ssh root@<VPS_IP> 'cd /opt/moomamaew/deploy && docker compose up -d --build'
```

Migrations run automatically when the `api` container starts.

## Turning on password reset and Google sign-in

Both are built and stay hidden until their values are set. Edit
`/opt/moomamaew/deploy/.env` on the VPS, then run `docker compose up -d` there
(no rebuild, and the web app needs no change).

- **Password reset:** `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`,
  `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL`, `FRONTEND_URL`. The sending
  address must belong to that mailbox. Add the provider's SPF and DKIM records
  to DNS, or the emails land in spam.
- **Google:** Google Cloud Console → APIs & Services → Credentials → Create
  OAuth client ID → Web application. Authorized JavaScript origins: the web
  app's addresses (e.g. `https://moomamaew.io`, `https://www.moomamaew.io`).
  No redirect URI. Copy the client ID to `GOOGLE_CLIENT_ID`. On the OAuth
  consent screen press *Publish app*, or only listed test users can sign in.

Changing provider or Google account later is the same edit. Note: if the
client ID moves to a different Google Cloud project, people stay linked, since
Google's user id is the same across projects.

## Backups

`backup.sh` dumps the database and archives uploaded audio into `BACKUP_DIR`,
keeping `KEEP_DAYS` days. Schedule it nightly:

```bash
sudo crontab -e
# add:
# 20:15 UTC = 03:15 in Bangkok (the server clock is UTC)
15 20 * * * /opt/moomamaew/deploy/backup.sh >> /var/log/moomamaew-backup.log 2>&1
```

A backup that only lives on the same VPS dies with the VPS: set
`OFFSITE_RSYNC_TARGET` in `.env` to copy every backup to another machine
(e.g. a storage box).

**Restore** (replaces the live data, asks for confirmation):

```bash
./restore.sh /var/backups/moomamaew/db-YYYYMMDD-HHMMSS.dump /var/backups/moomamaew/media-YYYYMMDD-HHMMSS.tar.gz
```

Test a restore at least once after go-live — an untested backup is a hope, not a backup.

## Smoke test without a domain (e.g. on a staging VPS)

```bash
cd deploy
cp .env.example .env.local   # set DJANGO_SECRET_KEY, DB_PASSWORD, DJANGO_ALLOWED_HOSTS=localhost
docker compose -f docker-compose.yml -f docker-compose.local.yml --env-file .env.local up --build
# http://localhost:8080/api/docs
```

## Logs

```bash
docker compose logs -f api      # Django / gunicorn
docker compose logs -f nginx
```
