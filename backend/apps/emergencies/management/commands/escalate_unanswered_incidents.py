from datetime import timedelta

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.emergencies.models import EmergencyIncident
from apps.emergencies.views import haversine
from apps.operations.models import ResponderProfile


ESCALATION_STAGES = ((timedelta(minutes=2), 25), (timedelta(minutes=5), 50))


class Command(BaseCommand):
    help = "Expand responder search radius for new SOS incidents without an accepted response. Schedule once per minute."

    def handle(self, *args, **options):
        now = timezone.now()
        channel_layer = get_channel_layer()
        if channel_layer is None:
            self.stderr.write("Channel layer unavailable; no incidents escalated.")
            return

        incidents = EmergencyIncident.objects.filter(status=EmergencyIncident.Status.NEW).order_by("created_at")
        count = 0
        for incident in incidents:
            age = now - incident.created_at
            next_level = incident.dispatch_escalation_level
            for level, (minimum_age, _) in enumerate(ESCALATION_STAGES, start=1):
                if age >= minimum_age:
                    next_level = level
            if next_level <= incident.dispatch_escalation_level:
                continue

            radius_km = ESCALATION_STAGES[next_level - 1][1]
            nearby = []
            for profile in ResponderProfile.objects.filter(is_online=True, user__is_verified_responder=True).select_related("user"):
                if profile.current_latitude is None or profile.current_longitude is None:
                    continue
                distance = haversine(incident.latitude, incident.longitude, profile.current_latitude, profile.current_longitude)
                if distance <= radius_km:
                    nearby.append({"responder_id": profile.user_id, "distance_km": round(distance, 1)})

            incident.dispatch_escalation_level = next_level
            incident.dispatch_radius_km = radius_km
            incident.save(update_fields=("dispatch_escalation_level", "dispatch_radius_km"))
            async_to_sync(channel_layer.group_send)("incidents", {
                "type": "incident_message",
                "payload": {
                    "event": "dispatch_escalated", "incident_id": incident.id,
                    "type": incident.emergency_type, "latitude": incident.latitude,
                    "longitude": incident.longitude, "radius_km": radius_km,
                    "escalation_level": next_level, "nearby_responders": nearby,
                },
            })
            count += 1
            self.stdout.write(f"Escalated incident #{incident.id} to {radius_km} km; {len(nearby)} responders nearby.")
        self.stdout.write(f"Escalation pass complete: {count} incident(s) escalated.")
