import json
from channels.generic.websocket import AsyncWebsocketConsumer
from datetime import datetime, timedelta
from channels.db import database_sync_to_async
from django.utils import timezone
from .models import ActiveConnection, WorkspaceMember

@database_sync_to_async
def register_active_connection_sync(user, channel_name):
    try:
        ActiveConnection.objects.update_or_create(channel_name=channel_name, defaults={'user': user})
    except Exception:
        pass

@database_sync_to_async
def remove_active_connection_sync(channel_name):
    try:
        ActiveConnection.objects.filter(channel_name=channel_name).delete()
    except Exception:
        pass

@database_sync_to_async
def compute_active_user_count_sync():
    try:
        cutoff = timezone.now() - timedelta(minutes=5)
        return ActiveConnection.objects.filter(connected_at__gte=cutoff).values('user').distinct().count()
    except Exception:
        return 0

# ✅ PURE RBAC HELPER: No legacy checks.
@database_sync_to_async
def get_workspace_role_sync(user, slug):
    if not user or not user.is_authenticated:
        return None
    try:
        member = WorkspaceMember.objects.get(workspace__slug=slug, user=user)
        return member.role
    except WorkspaceMember.DoesNotExist:
        return None

async def broadcast_presence_update(channel_layer):
    try:
        active_count = await compute_active_user_count_sync()
        await channel_layer.group_send(
            'presence',
            {
                'type': 'presence_update',
                'message': {'type': 'presence.update', 'payload': {'active_count': active_count}}
            }
        )
    except Exception:
        pass

class WorkspaceConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.slug = self.scope['url_route']['kwargs']['slug']
        
        safe_slug = "".join([c for c in self.slug if c.isalnum() or c in "-_."])
        self.room_group_name = f'workspace_{safe_slug}'
        self.holds_editor_lock = False

        user = getattr(self.scope, 'user', None)
        self.role = await get_workspace_role_sync(user, self.slug)
        
        if not self.role:
            print(f"🚫 [WS CONNECT] Rejected: User not a member of {self.slug}")
            await self.close()
            return

        print(f"🟢 [WS CONNECT] Browser joined room: {self.room_group_name} as {self.role.upper()}")

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

        if user and user.is_authenticated:
            await register_active_connection_sync(user, self.channel_name)
            await broadcast_presence_update(self.channel_layer)

    async def disconnect(self, close_code):
        if getattr(self, 'holds_editor_lock', False):
            await self.channel_layer.group_send(
                self.room_group_name,
                {'type': 'workspace_update', 'message': {'type': 'unlock_editor'}}
            )

        print(f"🔴 [WS DISCONNECT] Browser left room: {self.room_group_name}")
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

        try:
            user = getattr(self.scope, 'user', None)
            if user and user.is_authenticated:
                await remove_active_connection_sync(self.channel_name)
                await broadcast_presence_update(self.channel_layer)
        except Exception:
            pass

    async def receive(self, text_data=None, bytes_data=None):
        if text_data:
            try:
                data = json.loads(text_data)
                message_type = data.get('type')

                editing_actions = ['schema_update', 'doc_update', 'node_move', 'layout_reset', 'lock_editor', 'unlock_editor']
                if message_type in editing_actions and getattr(self, 'role', 'viewer') == 'viewer':
                    return  # Drop the message silently

                if message_type == 'lock_editor':
                    self.holds_editor_lock = True
                elif message_type == 'unlock_editor':
                    self.holds_editor_lock = False

                if message_type == 'doc_update':
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        {
                            'type': 'broadcast_doc',
                            'documentation': data.get('documentation', ''),
                            'sender_channel_name': self.channel_name
                        }
                    )
                    return  

                if message_type in ('presence.join', 'presence.leave'):
                    try:
                        payload = data.get('payload', {})
                        payload['server_ts'] = datetime.utcnow().isoformat() + 'Z'
                        data['payload'] = payload
                    except Exception:
                        pass

                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'workspace_update',
                        'message': data,
                        'sender_channel_name': self.channel_name
                    }
                )
            except Exception as e:
                print(f"❌ [WS ERROR] Failed to broadcast: {e}")

    async def workspace_update(self, event):
        message = event['message']
        sender = event.get('sender_channel_name')
        if self.channel_name != sender:
            await self.send(text_data=json.dumps(message))

    async def broadcast_doc(self, event):
        if self.channel_name != event.get('sender_channel_name'):
            await self.send(text_data=json.dumps({
                'type': 'doc_update',
                'documentation': event['documentation']
            }))

    async def presence_update(self, event):
        message = event['message']
        await self.send(text_data=json.dumps(message))

class PresenceConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.accept()
        await self.channel_layer.group_add('presence', self.channel_name)

        user = getattr(self.scope, 'user', None)
        if user and user.is_authenticated:
            await register_active_connection_sync(user, self.channel_name)
            await broadcast_presence_update(self.channel_layer)

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard('presence', self.channel_name)
        user = getattr(self.scope, 'user', None)
        if user and user.is_authenticated:
            await remove_active_connection_sync(self.channel_name)
            await broadcast_presence_update(self.channel_layer)

    async def receive(self, text_data=None, bytes_data=None):
        pass

    async def presence_update(self, event):
        message = event['message']
        await self.send(text_data=json.dumps(message))