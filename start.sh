#!/usr/bin/env bash
set -euo pipefail

echo "[start] Running migrations..."
python manage.py migrate --noinput

echo "[start] Starting daphne on port ${PORT:-10000}..."
exec daphne -b 0.0.0.0 -p "${PORT:-10000}" core.asgi:application