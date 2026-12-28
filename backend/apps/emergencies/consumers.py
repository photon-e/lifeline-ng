import json

from channels.generic.websocket import AsyncWebsocketConsumer


class EmergencyConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        user = self.scope.get('user')
        is_admin = bool(user and user.is_authenticated and (user.role == 'admin' or user.is_staff))
        is_verified_responder = bool(
            user and user.is_authenticated and user.role == 'responder' and user.is_verified_responder
        )
        if not (is_admin or is_verified_responder):
            await self.close()
            return
        await self.channel_layer.group_add('incidents', self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard('incidents', self.channel_name)

    async def incident_message(self, event):
        await self.send(text_data=json.dumps(event['payload']))
