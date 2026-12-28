from django.urls import path
from .views import (
    HospitalListView,
    ResponderAdminListView,
    ResponderProfileView,
    ResponderVerifyView,
    VehicleListCreateView,
)
urlpatterns = [
    path('responder-profile/', ResponderProfileView.as_view()),
    path('responders/', ResponderAdminListView.as_view()),
    path('responders/<int:user_id>/', ResponderVerifyView.as_view()),
    path('vehicles/', VehicleListCreateView.as_view()),
    path('hospitals/', HospitalListView.as_view()),
]
