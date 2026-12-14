from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0009_subjectassignment_cat_exam_max'),
    ]

    operations = [
        migrations.AddField(
            model_name='subjectmarkrecord',
            name='total_on_100',
            field=models.DecimalField(
                decimal_places=2,
                max_digits=6,
                null=True,
                blank=True,
                help_text='Total normalised to /100 — used for ranking and class grand total',
            ),
        ),
    ]
