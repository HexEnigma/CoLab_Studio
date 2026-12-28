# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# Stage 1 — build the React/Vite frontend bundle
# ---------------------------------------------------------------------------
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# ---------------------------------------------------------------------------
# Stage 2 — Python runtime (daphne: ASGI + WebSockets)
# ---------------------------------------------------------------------------
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

RUN useradd --create-home --shell /bin/bash appuser \
    && chown appuser:appuser /app

# Backend source
COPY --chown=appuser:appuser . .

# Built SPA bundle from stage 1
COPY --from=frontend-builder --chown=appuser:appuser /app/frontend/dist ./frontend_dist

RUN chmod +x start.sh

USER appuser

# Build-time static collection (does not touch the DB)
RUN python manage.py collectstatic --noinput

EXPOSE 10000

CMD ["./start.sh"]