from django.contrib import admin

from .models import Hospital, ResponderProfile, Vehicle


@admin.register(ResponderProfile)
class ResponderProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'is_online', 'certification_id', 'current_latitude', 'current_longitude')
    list_filter = ('is_online',)


@admin.register(Hospital)
class HospitalAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'latitude', 'longitude')


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ('plate_number', 'vehicle_type', 'responder')
