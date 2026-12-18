from rest_framework import generics, permissions
from apps.accounts.permissions import IsResponder
from .models import ResponderProfile, Vehicle, Hospital
from .serializers import ResponderProfileSerializer, VehicleSerializer, HospitalSerializer

class ResponderProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = ResponderProfileSerializer
    permission_classes = [IsResponder]

    def get_object(self):
        return ResponderProfile.objects.get_or_create(user=self.request.user)[0]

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
