from django.contrib import admin

from .models import EmergencyIncident, EmergencyResponse


@admin.register(EmergencyIncident)
class EmergencyIncidentAdmin(admin.ModelAdmin):
    list_display = ('id', 'emergency_type', 'status', 'reporter', 'created_at')
    list_filter = ('status', 'emergency_type')


@admin.register(EmergencyResponse)
class EmergencyResponseAdmin(admin.ModelAdmin):
    list_display = ('id', 'incident', 'responder', 'status', 'eta_minutes', 'created_at')
    list_filter = ('status',)
