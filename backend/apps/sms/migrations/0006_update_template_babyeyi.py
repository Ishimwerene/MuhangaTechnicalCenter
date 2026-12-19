"""
Data migration: update SMS template to v1.3 — adds BABYEYI document link
after the report card link.
"""
from django.db import migrations

NEW_BODY = (
    "Muraho neza mubyeyi wa {STUDENT_NAME}."
    "Ku Ndangamanota y'igihebwe cya mbere umwana wanyu {STUDENT_NAME}, "
    "wiga mu {CLASS_NAME}, "
    "yagize {MARK}% aba ku mwanya wa {POSITION}. "
    "Ku bindi bisobanuro mwahamagara kuri {SCHOOL_PHONE} "
    "cyangwa mukatwandikira kuri {SCHOOL_EMAIL}. "
    "Murakoze cyane. - MTC\n\n"
    "Report card: {REPORT_LINK}\n\n"
    "BABYEYI: https://mtc-site.com/MTC-BABYEYI-2026-SECOND-TERM.pdf"
)


def update_template(apps, schema_editor):
    SMSTemplate = apps.get_model('sms', 'SMSTemplate')
    templates = SMSTemplate.objects.filter(is_active=True)
    if templates.exists():
        templates.update(body=NEW_BODY, version='1.3')
    else:
        SMSTemplate.objects.create(
            language='rw',
            version='1.3',
            is_active=True,
            body=NEW_BODY,
        )


def reverse_update(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('sms', '0005_update_template_v1_2'),
    ]

    operations = [
        migrations.RunPython(update_template, reverse_update),
    ]
