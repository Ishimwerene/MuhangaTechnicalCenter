from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0005_subject_programmes'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # Add max_marks and mark_mode to Subject
        migrations.AddField(
            model_name='subject',
            name='max_marks',
            field=models.PositiveSmallIntegerField(
                default=100,
                help_text='Maximum total marks for this subject (e.g. 100, 120, 80)',
            ),
        ),
        migrations.AddField(
            model_name='subject',
            name='mark_mode',
            field=models.CharField(
                choices=[
                    ('direct',     'Direct Total — enter one final mark'),
                    ('components', 'Component Marks — enter parts, system calculates total'),
                ],
                default='direct',
                max_length=20,
            ),
        ),

        # Add submitted_to and submitted_at to Assessment
        migrations.AddField(
            model_name='assessment',
            name='submitted_to',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='assessments_to_review',
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name='assessment',
            name='submitted_at',
            field=models.DateTimeField(blank=True, null=True),
        ),

        # MarkComponent table
        migrations.CreateModel(
            name='MarkComponent',
            fields=[
                ('id',        models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ('component', models.CharField(max_length=100)),
                ('score',     models.DecimalField(decimal_places=2, max_digits=6)),
                ('out_of',    models.DecimalField(decimal_places=2, max_digits=6)),
                ('entered_at',models.DateTimeField(auto_now_add=True)),
                ('mark',      models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,
                                                related_name='components', to='academic.mark')),
                ('entered_by',models.ForeignKey(on_delete=django.db.models.deletion.PROTECT,
                                                to=settings.AUTH_USER_MODEL)),
            ],
            options={'db_table': 'mark_component'},
        ),
    ]
