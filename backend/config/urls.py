from django.contrib import admin
from django.urls import include, path

from .views import health

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', health),
    path('api/auth/', include('apps.accounts.urls')),
    path('api/emergencies/', include('apps.emergencies.urls')),
    path('api/donations/', include('apps.donations.urls')),
    path('api/operations/', include('apps.operations.urls')),
    path('api/analytics/', include('apps.analytics.urls')),
]
