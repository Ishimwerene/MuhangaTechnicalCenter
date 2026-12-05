from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0003_seed_levels'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # Subject table
        migrations.CreateModel(
            name='Subject',
            fields=[
                ('id',          models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ('name',        models.CharField(max_length=150)),
                ('code',        models.CharField(blank=True, max_length=30)),
                ('description', models.TextField(blank=True)),
                ('is_active',   models.BooleanField(default=True)),
                ('created_at',  models.DateTimeField(auto_now_add=True)),
            ],
            options={'db_table': 'subject', 'ordering': ['name']},
        ),

        # SubjectAssignment table
        migrations.CreateModel(
            name='SubjectAssignment',
            fields=[
                ('id',          models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ('assigned_at', models.DateTimeField(auto_now_add=True)),
                ('subject',     models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='assignments',         to='academic.subject')),
                ('class_def',   models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='subject_assignments', to='academic.classdefinition')),
                ('teacher',     models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='subject_assignments', to='academic.teacherprofile')),
                ('assigned_by', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to=settings.AUTH_USER_MODEL)),
            ],
            options={'db_table': 'subject_assignment'},
        ),
        migrations.AddConstraint(
            model_name='subjectassignment',
            constraint=models.UniqueConstraint(fields=['subject', 'class_def', 'teacher'], name='unique_subject_class_teacher'),
        ),

        # Add subject_ref FK to Assessment
        migrations.AddField(
            model_name='assessment',
            name='subject_ref',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='assessments',
                to='academic.subject',
            ),
        ),
    ]
