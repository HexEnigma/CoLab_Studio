import json
from channels.generic.websocket import AsyncWebsocketConsumer

class WorkspaceConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.slug = self.scope['url_route']['kwargs']['slug']
        
        # Ensure the group name only contains valid characters
        safe_slug = "".join([c for c in self.slug if c.isalnum() or c in "-_."])
        self.room_group_name = f'workspace_{safe_slug}'

        # Track if this specific connection holds the editor lock
        self.holds_editor_lock = False

        print(f"🟢 [WS CONNECT] Browser joined room: {self.room_group_name}")

        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()

    async def disconnect(self, close_code):
        # If this user disconnects while holding the lock, force an unlock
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

    async def receive(self, text_data=None, bytes_data=None):
        if text_data:
            print(f"⚡ [WS RECEIVE] Received message from browser")
            try:
                data = json.loads(text_data)
                message_type = data.get('type')

                # Update the lock status for this connection
                if message_type == 'lock_editor':
                    self.holds_editor_lock = True
                elif message_type == 'unlock_editor':
                    self.holds_editor_lock = False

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

        # Only send the message to clients that are NOT the original sender
        if self.channel_name != sender:
            print(f"📡 [WS BROADCAST] Forwarding message type '{message.get('type')}' to this client")
            await self.send(text_data=json.dumps(message))