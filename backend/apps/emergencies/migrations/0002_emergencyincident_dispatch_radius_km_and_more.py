from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("emergencies", "0001_initial")]

    operations = [
        migrations.AddField(
            model_name="emergencyincident",
            name="dispatch_radius_km",
            field=models.PositiveSmallIntegerField(default=10),
        ),
        migrations.AddField(
            model_name="emergencyincident",
            name="dispatch_escalation_level",
            field=models.PositiveSmallIntegerField(default=0),
        ),
    ]
