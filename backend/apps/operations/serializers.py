from rest_framework import serializers
from .models import ResponderProfile, Vehicle, Hospital

class ResponderProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResponderProfile
        fields = '__all__'
        read_only_fields = ('user',)


class ResponderAdminSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    phone_number = serializers.CharField(source='user.phone_number', read_only=True)
    is_verified_responder = serializers.BooleanField(source='user.is_verified_responder')

    class Meta:
        model = ResponderProfile
        fields = (
            'id',
            'user',
            'username',
            'email',
            'phone_number',
            'is_verified_responder',
            'is_online',
            'certification_id',
            'current_latitude',
            'current_longitude',
        )
        read_only_fields = (
            'id',
            'user',
            'username',
            'email',
            'phone_number',
            'is_online',
            'certification_id',
            'current_latitude',
            'current_longitude',
        )

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        if 'is_verified_responder' in user_data:
            instance.user.is_verified_responder = user_data['is_verified_responder']
            instance.user.save(update_fields=['is_verified_responder'])
            if not instance.user.is_verified_responder and instance.is_online:
                instance.is_online = False
                instance.save(update_fields=['is_online'])
        return super().update(instance, validated_data)

class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = '__all__'
        read_only_fields = ('responder',)

class HospitalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hospital
        fields = '__all__'
