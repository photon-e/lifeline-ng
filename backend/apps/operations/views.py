from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied
from apps.accounts.permissions import IsAdminRole, IsResponder
from .models import ResponderProfile, Vehicle, Hospital
from .serializers import (
    HospitalSerializer,
    ResponderAdminSerializer,
    ResponderProfileSerializer,
    VehicleSerializer,
)

class ResponderProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = ResponderProfileSerializer
    permission_classes = [IsResponder]

    def get_object(self):
        return ResponderProfile.objects.get_or_create(user=self.request.user)[0]

    def perform_update(self, serializer):
        going_online = serializer.validated_data.get('is_online')
        if going_online and not self.request.user.is_verified_responder:
            raise PermissionDenied('Responder verification is required before going online.')
        serializer.save()


class ResponderAdminListView(generics.ListAPIView):
    serializer_class = ResponderAdminSerializer
    permission_classes = [IsAdminRole]
    queryset = ResponderProfile.objects.select_related('user').order_by('user__username')


class ResponderVerifyView(generics.UpdateAPIView):
    serializer_class = ResponderAdminSerializer
    permission_classes = [IsAdminRole]
    queryset = ResponderProfile.objects.select_related('user')
    lookup_field = 'user_id'

class VehicleListCreateView(generics.ListCreateAPIView):
    serializer_class = VehicleSerializer
    permission_classes = [IsResponder]

    def get_queryset(self):
        return Vehicle.objects.filter(responder=self.request.user)

    def perform_create(self, serializer):
        serializer.save(responder=self.request.user)

class HospitalListView(generics.ListAPIView):
    queryset = Hospital.objects.all()
    serializer_class = HospitalSerializer
    permission_classes = [permissions.AllowAny]
