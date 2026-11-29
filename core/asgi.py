import os
from django.core.asgi import get_asgi_application

# Initialise Django BEFORE importing anything else.
# Importing Channels routing too early causes an AppRegistryNotReady crash.
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django_asgi_app = get_asgi_application()

from channels.routing import ProtocolTypeRouter, URLRouter
from workspaces.routing import websocket_urlpatterns
from workspaces.middleware import TokenAuthMiddleware

application = ProtocolTypeRouter({
    'http': django_asgi_app,
    'websocket': TokenAuthMiddleware(
        URLRouter(websocket_urlpatterns)
    ),
})
