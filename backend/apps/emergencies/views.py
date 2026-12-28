import math
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from rest_framework import generics, permissions
from rest_framework.throttling import UserRateThrottle
from apps.accounts.permissions import IsResponder, IsVerifiedResponder


class SosRateThrottle(UserRateThrottle):
    scope = 'sos'
from .models import EmergencyIncident, EmergencyResponse
from .serializers import EmergencyIncidentSerializer, EmergencyResponseSerializer
from apps.operations.models import ResponderProfile


def haversine(lat1, lon1, lat2, lon2):
    r = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2)**2
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))


def incidents_for_user(user):
    queryset = EmergencyIncident.objects.all().order_by('-created_at')
    if user.role == 'admin' or user.is_staff:
        return queryset
    if user.role == 'responder':
        return queryset
    return queryset.filter(reporter=user)


class IncidentListCreateView(generics.ListCreateAPIView):
    serializer_class = EmergencyIncidentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_throttles(self):
        if self.request.method == 'POST':
            return [SosRateThrottle()]
        return super().get_throttles()

    def get_queryset(self):
        return incidents_for_user(self.request.user)

    def perform_create(self, serializer):
        incident = serializer.save(reporter=self.request.user)
        nearby = []
        for profile in ResponderProfile.objects.filter(is_online=True):
            if profile.current_latitude and profile.current_longitude:
                km = haversine(incident.latitude, incident.longitude, profile.current_latitude, profile.current_longitude)
                if km <= 10:
                    nearby.append({'responder_id': profile.user_id, 'distance_km': round(km, 2)})

        channel_layer = get_channel_layer()
        if channel_layer is not None:
            async_to_sync(channel_layer.group_send)('incidents', {
                'type': 'incident_message',
                'payload': {
                    'incident_id': incident.id,
                    'type': incident.emergency_type,
                    'latitude': incident.latitude,
                    'longitude': incident.longitude,
                    'nearby_responders': nearby,
                }
            })

class IncidentDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = EmergencyIncidentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return incidents_for_user(self.request.user)

class ResponseListCreateView(generics.ListCreateAPIView):
    serializer_class = EmergencyResponseSerializer
    permission_classes = [IsVerifiedResponder]

    def get_queryset(self):
        return EmergencyResponse.objects.filter(responder=self.request.user).order_by('-created_at')

    def perform_create(self, serializer):
        response = serializer.save(responder=self.request.user)
        incident = response.incident
        if incident.status == EmergencyIncident.Status.NEW:
            incident.status = EmergencyIncident.Status.ACCEPTED
            incident.save(update_fields=['status'])

class ResponseUpdateView(generics.RetrieveUpdateAPIView):
    queryset = EmergencyResponse.objects.all()
    serializer_class = EmergencyResponseSerializer
    permission_classes = [IsVerifiedResponder]

    def get_queryset(self):
        return EmergencyResponse.objects.filter(responder=self.request.user)

    def perform_update(self, serializer):
        response = serializer.save()
        incident = response.incident
        if response.status and response.status != incident.status:
            incident.status = response.status
            incident.save(update_fields=['status'])
