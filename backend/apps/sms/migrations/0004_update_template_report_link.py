"""
Data migration: update the SMS template to include {REPORT_LINK} so parents
can open their child's report card directly from the SMS.
Also updates the message to include the actual mark percentage correctly.
"""
from django.db import migrations

NEW_BODY = (
    "Muraho neza mubyeyi wa {STUDENT_NAME}. "
    "Umwana wanyu {STUDENT_NAME}, wiga mu {CLASS_NAME}, "
    "yagize {MARK}% aba ku mwanya wa {POSITION} muri iri suzuma ry'igihebwe Cya Mbere. "
    "Reba raporo ye yuzuye hano: {REPORT_LINK} "
    "Ku bindi bisobanuro mwahamagara kuri {SCHOOL_PHONE} "
    "cyangwa mukatwandikira kuri {SCHOOL_EMAIL}. "
    "Murakoze. - MTC"
)


def update_template(apps, schema_editor):
    SMSTemplate = apps.get_model('sms', 'SMSTemplate')
    # Update ALL active templates to include the report link
    templates = SMSTemplate.objects.filter(is_active=True)
    if templates.exists():
        templates.update(body=NEW_BODY, version='1.1')
    else:
        # No template at all — create one
        SMSTemplate.objects.create(
            language='rw',
            version='1.1',
            is_active=True,
            body=NEW_BODY,
        )


def reverse_update(apps, schema_editor):
    pass  # intentionally irreversible — don't delete the template


class Migration(migrations.Migration):

    dependencies = [
        ('sms', '0003_seed_sms_template'),
    ]

    operations = [
        migrations.RunPython(update_template, reverse_update),
    ]
