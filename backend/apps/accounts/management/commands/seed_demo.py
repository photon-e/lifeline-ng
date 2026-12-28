import os

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from apps.operations.models import Hospital, ResponderProfile

User = get_user_model()

LAGOS_LAT = 6.5244
LAGOS_LNG = 3.3792


class Command(BaseCommand):
    help = 'Create demo users, hospital, and responder profile (SQLite-friendly).'

    def handle(self, *args, **options):
        if not settings.DEBUG and os.getenv('ALLOW_DEMO_SEED') != '1':
            raise CommandError('Demo seed is disabled. Set ALLOW_DEMO_SEED=1 only for a non-production environment.')

        admin, created = User.objects.get_or_create(
            username='admin',
            defaults={
                'role': 'admin',
                'email': 'admin@lifeline.ng',
                'is_staff': True,
                'is_superuser': True,
            },
        )
        if created or not admin.check_password('admin1234'):
            admin.set_password('admin1234')
            admin.save()

        citizen, created = User.objects.get_or_create(
            username='citizen1',
            defaults={'role': 'citizen', 'email': 'citizen@lifeline.ng'},
        )
        if created or not citizen.check_password('demo1234'):
            citizen.set_password('demo1234')
            citizen.save()

        responder, created = User.objects.get_or_create(
            username='responder1',
            defaults={'role': 'responder', 'email': 'responder@lifeline.ng', 'is_verified_responder': True},
        )
        if created or not responder.check_password('demo1234'):
            responder.set_password('demo1234')
            responder.save()

        Hospital.objects.get_or_create(
            name='Lagos University Teaching Hospital',
            defaults={'latitude': LAGOS_LAT, 'longitude': LAGOS_LNG, 'phone': '+234-1-462-0000'},
        )

        profile, _ = ResponderProfile.objects.get_or_create(user=responder)
        profile.current_latitude = LAGOS_LAT
        profile.current_longitude = LAGOS_LNG
        profile.is_online = False
        profile.certification_id = 'EMT-NG-001'
        profile.save()

        self.stdout.write(self.style.SUCCESS('Demo data ready:'))
        self.stdout.write('  admin / admin1234 (admin)')
        self.stdout.write('  citizen1 / demo1234 (citizen)')
        self.stdout.write('  responder1 / demo1234 (responder, Lagos coords)')