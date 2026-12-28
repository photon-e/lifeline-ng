from django.urls import path
from .views import IncidentListCreateView, IncidentDetailView, ResponseListCreateView, ResponseUpdateView

urlpatterns = [
    path('incidents/', IncidentListCreateView.as_view()),
    path('incidents/<int:pk>/', IncidentDetailView.as_view()),
    path('responses/', ResponseListCreateView.as_view()),
    path('responses/<int:pk>/', ResponseUpdateView.as_view()),
]
