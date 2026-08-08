from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    # The URL React will connect to: ws://localhost:8000/ws/workspaces/<slug>/
    re_path(r'ws/workspaces/(?P<slug>[-\w]+)/$', consumers.WorkspaceConsumer.as_asgi()),
    # Presence WebSocket for dashboard and global presence updates
    re_path(r'ws/presence/$', consumers.PresenceConsumer.as_asgi()),
]