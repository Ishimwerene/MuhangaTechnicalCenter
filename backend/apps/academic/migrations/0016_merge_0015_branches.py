"""
Merge migration: resolves the two 0015 leaf nodes.

- 0015_merge_0014_branches  (created locally)
- 0015_merge_20261219_1302  (created on VPS, never committed to git)

Pure merge — no schema changes.
"""
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0015_merge_0014_branches'),
        ('academic', '0015_merge_20261219_1302'),
    ]

    operations = []
