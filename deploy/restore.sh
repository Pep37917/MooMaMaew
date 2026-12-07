#!/usr/bin/env bash
# Restore a backup made by backup.sh. REPLACES the current database and audio.
#   ./restore.sh /var/backups/moomamaew/db-20260101-031500.dump [/var/backups/moomamaew/media-20260101-031500.tar.gz]
set -euo pipefail

cd "$(dirname "$0")"
DB_DUMP="${1:?usage: restore.sh <db-*.dump> [media-*.tar.gz]}"
MEDIA_TAR="${2:-}"
set -a; . ./.env; set +a

read -r -p "This replaces the live database ($DB_NAME). Type RESTORE to continue: " answer
[ "$answer" = "RESTORE" ] || { echo "Cancelled."; exit 1; }

docker compose stop api
docker compose exec -T db pg_restore -U "$DB_USER" -d "$DB_NAME" --clean --if-exists --no-owner < "$DB_DUMP"
if [ -n "$MEDIA_TAR" ]; then
  docker compose run --rm --no-deps -T --entrypoint sh api -c "rm -rf /app/media/* && tar -xzf - -C /app" < "$MEDIA_TAR"
fi
docker compose start api
echo "Restored $DB_DUMP${MEDIA_TAR:+ and $MEDIA_TAR}."
