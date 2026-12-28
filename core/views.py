from pathlib import Path

from django.conf import settings
from django.db import connection
from django.http import HttpResponse, JsonResponse
from django.views.decorators.http import require_GET


@require_GET
def healthz(request):
    """Render health check. Returns 200 only if the DB answers SELECT 1."""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return JsonResponse({"status": "ok", "database": "ok"}, status=200)
    except Exception as exc:
        return JsonResponse(
            {"status": "error", "database": "error", "detail": str(exc)},
            status=503,
        )


@require_GET
def serve_spa(request):
    """Return the built React SPA index.html for any unmatched path."""
    index_path = Path(settings.BASE_DIR) / "frontend_dist" / "index.html"
    if not index_path.exists():
        return HttpResponse(
            "Frontend bundle not built.",
            status=404,
            content_type="text/plain",
        )
    return HttpResponse(index_path.read_bytes(), content_type="text/html")