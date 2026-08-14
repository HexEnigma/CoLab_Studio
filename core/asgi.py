import os
from django.core.asgi import get_asgi_application

# 1. INITIALIZE DJANGO FIRST (This prevents the silent crash)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django_asgi_app = get_asgi_application()

# 2. IMPORT EVERYTHING ELSE AFTER
from channels.routing import ProtocolTypeRouter, URLRouter
from workspaces.routing import websocket_urlpatterns
from workspaces.middleware import TokenAuthMiddleware

# 3. BUILD THE APPLICATION
application = ProtocolTypeRouter({
    "http": django_asgi_app,
    "websocket": TokenAuthMiddleware(
        URLRouter(
            websocket_urlpatterns
        )
    ),
})