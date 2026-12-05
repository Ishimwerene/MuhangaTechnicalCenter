from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0004_subject_subjectassignment'),
    ]

    operations = [
        migrations.AddField(
            model_name='subject',
            name='programmes',
            field=models.ManyToManyField(
                blank=True,
                related_name='subjects',
                to='academic.programme',
                help_text='Programmes that offer this subject.',
            ),
        ),
    ]
