from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0007_seed_default_subjects'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='SubjectMarkRecord',
            fields=[
                ('id',               models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ('cat_mark',         models.DecimalField(decimal_places=2, max_digits=5, null=True, blank=True)),
                ('cat_max',          models.PositiveSmallIntegerField(default=40)),
                ('cat_submitted_at', models.DateTimeField(null=True, blank=True)),
                ('exam_mark',        models.DecimalField(decimal_places=2, max_digits=5, null=True, blank=True)),
                ('exam_max',         models.PositiveSmallIntegerField(default=60)),
                ('exam_submitted_at',models.DateTimeField(null=True, blank=True)),
                ('total_mark',       models.DecimalField(decimal_places=2, max_digits=6, null=True, blank=True)),
                ('position',         models.PositiveSmallIntegerField(null=True, blank=True)),
                ('status',           models.CharField(
                    choices=[
                        ('cat_draft',      'CAT Draft'),
                        ('cat_submitted',  'CAT Submitted'),
                        ('exam_draft',     'Exam Draft'),
                        ('exam_submitted', 'Exam Submitted'),
                        ('approved',       'Approved'),
                        ('published',      'Published'),
                        ('rejected',       'Rejected'),
                    ],
                    default='cat_draft', max_length=20,
                )),
                ('rejection_reason', models.TextField(blank=True)),
                ('created_at',       models.DateTimeField(auto_now_add=True)),
                ('updated_at',       models.DateTimeField(auto_now=True)),
                ('subject_assignment', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='mark_records', to='academic.subjectassignment',
                )),
                ('student', models.ForeignKey(
                    on_delete=django.db.models.deletion.PROTECT,
                    related_name='subject_records', to='academic.student',
                )),
                ('entered_by', models.ForeignKey(
                    on_delete=django.db.models.deletion.PROTECT,
                    related_name='entered_records', to=settings.AUTH_USER_MODEL,
                )),
                ('approved_by', models.ForeignKey(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='approved_records', to=settings.AUTH_USER_MODEL,
                )),
                ('rejected_by', models.ForeignKey(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='rejected_records', to=settings.AUTH_USER_MODEL,
                )),
            ],
            options={'db_table': 'subject_mark_record'},
        ),
        migrations.AddConstraint(
            model_name='subjectmarkrecord',
            constraint=models.UniqueConstraint(
                fields=['subject_assignment', 'student'],
                name='unique_subject_assignment_student',
            ),
        ),
    ]
