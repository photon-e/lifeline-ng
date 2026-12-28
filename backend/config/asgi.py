import os

from channels.routing import ProtocolTypeRouter, URLRouter
from django.core.asgi import get_asgi_application
from django.urls import path

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

django_asgi_app = get_asgi_application()

from apps.accounts.ws_auth import JwtAuthMiddleware
from apps.emergencies.consumers import EmergencyConsumer

application = ProtocolTypeRouter({
    'http': django_asgi_app,
    'websocket': JwtAuthMiddleware(
        URLRouter([
            path('ws/incidents/', EmergencyConsumer.as_asgi()),
        ])
    ),
})
