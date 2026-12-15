from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0010_subject_mark_record_total_on_100'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # ── Create Term table ──
        migrations.CreateModel(
            name='Term',
            fields=[
                ('id',           models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ('number',       models.PositiveSmallIntegerField(choices=[(1,'1st Term'),(2,'2nd Term'),(3,'3rd Term')])),
                ('status',       models.CharField(max_length=10, choices=[('open','Open'),('closed','Closed')], default='open')),
                ('start_date',   models.DateField(null=True, blank=True)),
                ('end_date',     models.DateField(null=True, blank=True)),
                ('created_at',   models.DateTimeField(auto_now_add=True)),
                ('academic_year', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='terms', to='academic.academicyear',
                )),
                ('opened_by', models.ForeignKey(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='opened_terms', to=settings.AUTH_USER_MODEL,
                )),
                ('closed_by', models.ForeignKey(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='closed_terms', to=settings.AUTH_USER_MODEL,
                )),
            ],
            options={'db_table': 'term', 'ordering': ['academic_year', 'number']},
        ),
        migrations.AddConstraint(
            model_name='term',
            constraint=models.UniqueConstraint(
                fields=['academic_year', 'number'], name='unique_term_per_year'
            ),
        ),

        # ── Add term FK to SubjectMarkRecord ──
        migrations.AddField(
            model_name='subjectmarkrecord',
            name='term',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name='mark_records', to='academic.term',
                help_text='Which term these marks belong to',
            ),
        ),

        # ── Add integrated assessment fields ──
        migrations.AddField(
            model_name='subjectmarkrecord',
            name='integrated_mark',
            field=models.DecimalField(decimal_places=2, max_digits=5, null=True, blank=True),
        ),
        migrations.AddField(
            model_name='subjectmarkrecord',
            name='integrated_max',
            field=models.PositiveSmallIntegerField(null=True, blank=True),
        ),
        migrations.AddField(
            model_name='subjectmarkrecord',
            name='integrated_attendance',
            field=models.CharField(max_length=20, default='not_entered'),
        ),
    ]
