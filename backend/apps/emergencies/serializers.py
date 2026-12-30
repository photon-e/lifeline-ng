from rest_framework import serializers
from .models import EmergencyIncident, EmergencyResponse

class EmergencyIncidentSerializer(serializers.ModelSerializer):
    active_response = serializers.SerializerMethodField()

    class Meta:
        model = EmergencyIncident
        fields = ('id', 'reporter', 'emergency_type', 'description', 'latitude', 'longitude', 'status', 'created_at', 'active_response', 'dispatch_radius_km', 'dispatch_escalation_level')
        read_only_fields = ('reporter', 'status', 'created_at', 'dispatch_radius_km', 'dispatch_escalation_level')

    def get_active_response(self, incident):
        response = incident.responses.select_related('responder').exclude(status='completed').order_by('-created_at').first()
        if response is None:
            response = incident.responses.select_related('responder').order_by('-created_at').first()
        if response is None:
            return None
        return {
            'status': response.status,
            'eta_minutes': response.eta_minutes,
            'responder_name': response.responder.username,
            'responder_phone': response.responder.phone_number,
        }

    def validate_latitude(self, value):
        if value is None or not -90 <= value <= 90:
            raise serializers.ValidationError('Enter a latitude between -90 and 90.')
        return value

    def validate_longitude(self, value):
        if value is None or not -180 <= value <= 180:
            raise serializers.ValidationError('Enter a longitude between -180 and 180.')
        return value

class EmergencyResponseSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmergencyResponse
        fields = '__all__'
        read_only_fields = ('responder', 'created_at')
