"""
Merge migration: resolves the two 0014 leaf nodes.

- 0014_subjectmarkrecord_attendance_and_drift  (created locally, adds attendance fields)
- 0014_merge_0012_merge_20261215_0342_0013_report_token  (created on VPS, already applied there)

Both share the same parent (0013_report_token) so this merge is safe —
no schema operations are needed, just connecting the two branches.
"""
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0014_subjectmarkrecord_attendance_and_drift'),
        ('academic', '0014_merge_0012_merge_20261215_0342_0013_report_token'),
    ]

    operations = [
        # Pure merge — no schema changes.
    ]
