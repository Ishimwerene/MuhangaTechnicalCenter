"""
Change SubjectMarkRecord unique_together to include term,
so a student can have separate records per subject per term.
"""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0011_term_subjectmarkrecord_term_integrated'),
    ]

    operations = [
        # Remove old constraint (subject_assignment, student)
        migrations.AlterUniqueTogether(
            name='subjectmarkrecord',
            unique_together=set(),
        ),
        # Add new constraint including term
        migrations.AlterUniqueTogether(
            name='subjectmarkrecord',
            unique_together={('subject_assignment', 'student', 'term')},
        ),
    ]
