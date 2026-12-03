"""
Data migration: seed Level records L1 – L5 if they don't already exist.
Run with: python manage.py migrate academic 0003
"""
from django.db import migrations


LEVELS = [
    ('L1', 1),
    ('L2', 2),
    ('L3', 3),
    ('L4', 4),
    ('L5', 5),
]


def seed_levels(apps, schema_editor):
    Level = apps.get_model('academic', 'Level')
    for code, sort_order in LEVELS:
        Level.objects.get_or_create(code=code, defaults={'sort_order': sort_order})


def reverse_levels(apps, schema_editor):
    # Only remove levels that have no programme assignments
    Level = apps.get_model('academic', 'Level')
    ProgrammeLevel = apps.get_model('academic', 'ProgrammeLevel')
    for code, _ in LEVELS:
        level = Level.objects.filter(code=code).first()
        if level and not ProgrammeLevel.objects.filter(level=level).exists():
            level.delete()


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0002_initial'),
    ]

    operations = [
        migrations.RunPython(seed_levels, reverse_levels),
    ]
