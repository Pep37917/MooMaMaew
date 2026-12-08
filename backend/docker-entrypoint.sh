#!/bin/sh
# Runs before the server starts: apply migrations, collect static files.
set -e
python manage.py migrate --noinput
python manage.py createcachetable
python manage.py collectstatic --noinput --verbosity 0
exec "$@"
