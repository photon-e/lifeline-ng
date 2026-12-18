from django.contrib.auth import get_user_model
from rest_framework import serializers
from apps.operations.models import ResponderProfile

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(
        choices=[User.Roles.CITIZEN, User.Roles.RESPONDER],
        default=User.Roles.CITIZEN,
    )

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'role', 'phone_number')

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        if user.role == User.Roles.RESPONDER:
            ResponderProfile.objects.get_or_create(user=user)
        return user

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'role', 'phone_number', 'is_verified_responder')
        read_only_fields = ('role', 'is_verified_responder')
