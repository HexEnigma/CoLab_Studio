import json
from channels.generic.websocket import AsyncWebsocketConsumer
from datetime import datetime, timedelta
from channels.db import database_sync_to_async
from django.utils import timezone
from .models import ActiveConnection, WorkspaceMember, Workspace  # ✅ Added Workspace
from django.contrib.auth.models import AnonymousUser


# Database-backed helpers (module-level so multiple consumers can reuse them)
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


# ✅ UPDATED HELPER: Check core ownership first, then RBAC
@database_sync_to_async
def get_workspace_role_sync(user, slug):
    if not user or not user.is_authenticated:
        return None
    
    # ✅ THE FIX: Check core ownership first for older workspaces
    try:
        workspace = Workspace.objects.get(slug=slug)
        if workspace.owner == user:
            return 'owner'
    except Workspace.DoesNotExist:
        pass

    # Fallback to the RBAC table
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

        # ✅ SECURITY GATE 1: Check Membership
        user = getattr(self.scope, 'user', None)
        self.role = await get_workspace_role_sync(user, self.slug)
        
        if not self.role:
            print(f"🚫 [WS CONNECT] Rejected: User not a member of {self.slug}")
            await self.close()
            return

        print(f"🟢 [WS CONNECT] Browser joined room: {self.room_group_name} as {self.role.upper()}")

        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()

        if user and user.is_authenticated:
            await register_active_connection_sync(user, self.channel_name)
            await broadcast_presence_update(self.channel_layer)

    async def disconnect(self, close_code):
        if getattr(self, 'holds_editor_lock', False):
            print(f"🔓 [WS DISCONNECT] Force-unlocking editor (user crashed or closed tab)")
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'workspace_update',
                    'message': {'type': 'unlock_editor'}
                }
            )

        print(f"🔴 [WS DISCONNECT] Browser left room: {self.room_group_name}")
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

        try:
            user = getattr(self.scope, 'user', None)
            if user and user.is_authenticated:
                await remove_active_connection_sync(self.channel_name)
                await broadcast_presence_update(self.channel_layer)
        except Exception:
            pass

    async def receive(self, text_data=None, bytes_data=None):
        if text_data:
            print(f"⚡ [WS RECEIVE] Received message from browser")
            try:
                data = json.loads(text_data)
                message_type = data.get('type')

                # ✅ SECURITY GATE 2: Prevent Viewers from editing the workspace
                editing_actions = ['schema_update', 'doc_update', 'node_move', 'layout_reset', 'lock_editor', 'unlock_editor']
                if message_type in editing_actions and getattr(self, 'role', 'viewer') == 'viewer':
                    print(f"🛑 [WS SECURITY] Blocked viewer from broadcasting: {message_type}")
                    return  # Drop the message silently, do not broadcast

                # Update the lock status for this connection
                if message_type == 'lock_editor':
                    self.holds_editor_lock = True
                elif message_type == 'unlock_editor':
                    self.holds_editor_lock = False

                # Documentation update handler – broadcast only
                elif message_type == 'doc_update':
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        {
                            'type': 'broadcast_doc',
                            'documentation': data.get('documentation', ''),
                            'sender_channel_name': self.channel_name
                        }
                    )
                    return  # Exit early so we don't double-broadcast

                # Annotate presence messages with a server timestamp
                if message_type in ('presence.join', 'presence.leave'):
                    try:
                        payload = data.get('payload', {})
                        payload['server_ts'] = datetime.utcnow().isoformat() + 'Z'
                        data['payload'] = payload
                    except Exception:
                        pass

                # Broadcast the message to everyone in the room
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

    # Handler for the broadcast event
    async def workspace_update(self, event):
        message = event['message']
        sender = event.get('sender_channel_name')

        if self.channel_name != sender:
            print(f"📡 [WS BROADCAST] Forwarding message type '{message.get('type')}' to this client")
            await self.send(text_data=json.dumps(message))

    # Handler for documentation updates
    async def broadcast_doc(self, event):
        if self.channel_name != event.get('sender_channel_name'):
            print(f"📡 [WS BROADCAST] Forwarding documentation update to this client")
            await self.send(text_data=json.dumps({
                'type': 'doc_update',
                'documentation': event['documentation']
            }))

    async def presence_update(self, event):
        message = event['message']
        await self.send(text_data=json.dumps(message))


# A dedicated consumer for app-wide presence (dashboard) subscriptions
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
        # Presence consumer doesn't expect payloads from clients right now
        pass

    async def presence_update(self, event):
        message = event['message']
        await self.send(text_data=json.dumps(message))