from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0008_subject_mark_record'),
    ]

    operations = [
        migrations.AddField(
            model_name='subjectassignment',
            name='cat_max',
            field=models.PositiveSmallIntegerField(
                default=100,
                help_text='Maximum marks for CAT/Test',
            ),
        ),
        migrations.AddField(
            model_name='subjectassignment',
            name='exam_max',
            field=models.PositiveSmallIntegerField(
                default=100,
                help_text='Maximum marks for Final Exam',
            ),
        ),
    ]
