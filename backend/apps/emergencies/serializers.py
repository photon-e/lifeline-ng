from rest_framework import serializers
from .models import EmergencyIncident, EmergencyResponse

class EmergencyIncidentSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmergencyIncident
        fields = '__all__'
        read_only_fields = ('reporter', 'status', 'created_at')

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
