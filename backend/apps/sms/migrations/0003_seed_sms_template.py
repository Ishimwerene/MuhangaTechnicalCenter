"""
Data migration: seed the default SMS template in Kinyarwanda.
This template is required before any SMS can be sent.
"""
from django.db import migrations


def seed_template(apps, schema_editor):
    SMSTemplate = apps.get_model('sms', 'SMSTemplate')
    if not SMSTemplate.objects.exists():
        SMSTemplate.objects.create(
            language  = 'rw',
            version   = '1.2',
            is_active = True,
            body=(
                "Muraho neza mubyeyi wa {STUDENT_NAME}."
                "Ku Ndangamanota y'igihebwe cya mbere umwana wanyu {STUDENT_NAME}, "
                "wiga mu {CLASS_NAME}, "
                "yagize {MARK}% aba ku mwanya wa {POSITION}. "
                "Ku bindi bisobanuro mwahamagara kuri {SCHOOL_PHONE} "
                "cyangwa mukatwandikira kuri {SCHOOL_EMAIL}. "
                "Murakoze cyane. - MTC\n\n"
                "Report card: {REPORT_LINK}\n\n"
                "BABYEYI: https://mtc-site.com/MTC-BABYEYI-2026-SECOND-TERM.pdf"
            ),
        )


def reverse_template(apps, schema_editor):
    SMSTemplate = apps.get_model('sms', 'SMSTemplate')
    SMSTemplate.objects.filter(version='1.0').delete()


class Migration(migrations.Migration):

    dependencies = [
        ('sms', '0002_initial'),
    ]

    operations = [
        migrations.RunPython(seed_template, reverse_template),
    ]
