import json
from channels.generic.websocket import AsyncWebsocketConsumer
from datetime import datetime, timedelta
from channels.db import database_sync_to_async
from django.utils import timezone
from .models import ActiveConnection, WorkspaceMember, Workspace, ChatMessage, ActivityLog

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

@database_sync_to_async
def get_workspace_role_sync(user, slug):
    if not user or not user.is_authenticated:
        return None
    try:
        member = WorkspaceMember.objects.get(workspace__slug=slug, user=user)
        return member.role
    except WorkspaceMember.DoesNotExist:
        return None

@database_sync_to_async
def get_chat_history_sync(slug):
    try:
        workspace = Workspace.objects.get(slug=slug)
        messages = ChatMessage.objects.filter(workspace=workspace).order_by('-timestamp')[:50]

        history = []
        for m in reversed(messages):
            if m.user:
                display_name = getattr(m.user, 'username', None) or getattr(m.user, 'name', None) or getattr(m.user, 'email', 'Architect')
                email = getattr(m.user, 'email', '')
            else:
                display_name = "Architect"
                email = ""

            history.append({
                "user": display_name,
                "email": email,
                "text": m.text,
                "timestamp": m.timestamp.isoformat() + "Z"
            })
        return history
    except Exception as e:
        return []

@database_sync_to_async
def save_chat_message_sync(slug, user, text):
    try:
        if user and user.is_authenticated:
            workspace = Workspace.objects.get(slug=slug)
            ChatMessage.objects.create(workspace=workspace, user=user, text=text)
            # ✅ Human readable chat log
            ActivityLog.objects.create(workspace=workspace, user=user, action="sent a message")
    except Exception as e:
        pass

@database_sync_to_async
def log_workspace_edit_sync(slug, user, action_text):
    try:
        if user and user.is_authenticated:
            workspace = Workspace.objects.get(slug=slug)
            ActivityLog.objects.create(workspace=workspace, user=user, action=action_text)
    except Exception as e:
        pass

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

        user = self.scope.get('user')
        self.role = await get_workspace_role_sync(user, self.slug)

        if not self.role:
            await self.close()
            return

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

        if user and user.is_authenticated:
            await register_active_connection_sync(user, self.channel_name)
            await broadcast_presence_update(self.channel_layer)

        history = await get_chat_history_sync(self.slug)
        if history:
            await self.send(text_data=json.dumps({'type': 'chat_history', 'payload': history}))

    async def disconnect(self, close_code):
        if getattr(self, 'holds_editor_lock', False):
            await self.channel_layer.group_send(self.room_group_name, {'type': 'workspace_update', 'message': {'type': 'unlock_editor'}})
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

        try:
            user = self.scope.get('user')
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
                user = self.scope.get('user')

                editing_actions = ['schema_update', 'doc_update', 'node_move', 'layout_reset', 'lock_editor', 'unlock_editor']
                if message_type in editing_actions and getattr(self, 'role', 'viewer') == 'viewer':
                    return

                if message_type == 'chat_message':
                    text = data.get('payload', {}).get('text', '')
                    if text:
                        await save_chat_message_sync(self.slug, user, text)

                # ✅ Human readable edit logs
                if message_type == 'schema_update':
                    await log_workspace_edit_sync(self.slug, user, "updated the database schema")

                if message_type == 'lock_editor':
                    self.holds_editor_lock = True
                elif message_type == 'unlock_editor':
                    self.holds_editor_lock = False

                if message_type == 'doc_update':
                    await log_workspace_edit_sync(self.slug, user, "updated the documentation")
                    
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        {'type': 'broadcast_doc', 'documentation': data.get('documentation', ''), 'sender_channel_name': self.channel_name}
                    )
                    return

                await self.channel_layer.group_send(
                    self.room_group_name,
                    {'type': 'workspace_update', 'message': data, 'sender_channel_name': self.channel_name}
                )
            except Exception as e:
                pass

    async def workspace_update(self, event):
        if self.channel_name != event.get('sender_channel_name'):
            await self.send(text_data=json.dumps(event['message']))

    async def broadcast_doc(self, event):
        if self.channel_name != event.get('sender_channel_name'):
            await self.send(text_data=json.dumps({'type': 'doc_update', 'documentation': event['documentation']}))

class PresenceConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.accept()
        await self.channel_layer.group_add('presence', self.channel_name)
        user = self.scope.get('user')
        if user and user.is_authenticated:
            await register_active_connection_sync(user, self.channel_name)
            await broadcast_presence_update(self.channel_layer)

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard('presence', self.channel_name)
        user = self.scope.get('user')
        if user and user.is_authenticated:
            await remove_active_connection_sync(self.channel_name)
            await broadcast_presence_update(self.channel_layer)

    async def receive(self, text_data=None, bytes_data=None):
        pass

    async def presence_update(self, event):
        await self.send(text_data=json.dumps(event['message']))