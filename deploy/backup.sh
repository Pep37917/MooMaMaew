#!/usr/bin/env bash
# Nightly backup: PostgreSQL dump + uploaded audio, kept for $KEEP_DAYS days.
# Run from cron on the VPS (see DEPLOY.md):
#   15 3 * * * /opt/moomamaew/deploy/backup.sh >> /var/log/moomamaew-backup.log 2>&1
set -euo pipefail
umask 077  # backups hold learner data: readable by root only

cd "$(dirname "$0")"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/moomamaew}"
KEEP_DAYS="${KEEP_DAYS:-14}"
STAMP="$(date +%Y%m%d-%H%M%S)"

set -a; . ./.env; set +a
mkdir -p "$BACKUP_DIR"

# Database: custom format, restorable with pg_restore (see restore.sh).
docker compose exec -T db pg_dump -U "$DB_USER" -d "$DB_NAME" --format=custom \
  > "$BACKUP_DIR/db-$STAMP.dump.partial"
mv "$BACKUP_DIR/db-$STAMP.dump.partial" "$BACKUP_DIR/db-$STAMP.dump"

# Uploaded audio.
docker compose exec -T api tar -czf - -C /app media > "$BACKUP_DIR/media-$STAMP.tar.gz"

# A dump smaller than 1 KB means something went wrong — fail loudly.
if [ "$(wc -c < "$BACKUP_DIR/db-$STAMP.dump")" -lt 1024 ]; then
  echo "$(date) ERROR: database dump is suspiciously small" >&2
  exit 1
fi

find "$BACKUP_DIR" -name 'db-*.dump' -mtime +"$KEEP_DAYS" -delete
find "$BACKUP_DIR" -name 'media-*.tar.gz' -mtime +"$KEEP_DAYS" -delete

# Optional off-site copy (strongly recommended): set OFFSITE_RSYNC_TARGET in .env,
# e.g. backup@storagebox.example:moomamaew/
if [ -n "${OFFSITE_RSYNC_TARGET:-}" ]; then
  rsync -a --delete "$BACKUP_DIR/" "$OFFSITE_RSYNC_TARGET"
fi

echo "$(date) OK db-$STAMP.dump media-$STAMP.tar.gz"
