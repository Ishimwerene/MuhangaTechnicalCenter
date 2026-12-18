import uuid
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0012_subjectmarkrecord_unique_term'),
    ]

    operations = [
        migrations.CreateModel(
            name='ReportToken',
            fields=[
                ('id',         models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ('token',      models.UUIDField(default=uuid.uuid4, unique=True, editable=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('class_def',  models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    to='academic.classdefinition',
                )),
                ('student',    models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='report_tokens',
                    to='academic.student',
                )),
            ],
            options={'db_table': 'report_token'},
        ),
        migrations.AlterUniqueTogether(
            name='reporttoken',
            unique_together={('student', 'class_def')},
        ),
    ]
