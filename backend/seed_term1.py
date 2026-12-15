"""
Seed Term 1 for the current open academic year.
Link all existing SubjectMarkRecords to Term 1.
"""
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'mtc.settings')
django.setup()

from apps.academic.models import AcademicYear, Term, SubjectMarkRecord
from django.contrib.auth import get_user_model

User = get_user_model()
admin = User.objects.filter(role__in=['system_admin','school_admin']).first()

# Get the open academic year
year = AcademicYear.objects.filter(status='open').first()
if not year:
    print('No open academic year found!')
    exit()

print(f'Academic year: {year.label}')

# Create Term 1 (and Term 2, Term 3 as closed placeholders)
term1, c1 = Term.objects.get_or_create(
    academic_year=year, number=1,
    defaults={'status': 'open', 'opened_by': admin}
)
term2, c2 = Term.objects.get_or_create(
    academic_year=year, number=2,
    defaults={'status': 'closed'}
)
term3, c3 = Term.objects.get_or_create(
    academic_year=year, number=3,
    defaults={'status': 'closed'}
)
print(f'Term 1: {"created" if c1 else "exists"} — status={term1.status}')
print(f'Term 2: {"created" if c2 else "exists"} — status={term2.status}')
print(f'Term 3: {"created" if c3 else "exists"} — status={term3.status}')

# Link all existing records (term=null) to Term 1
updated = SubjectMarkRecord.objects.filter(term__isnull=True).update(term=term1)
print(f'\nLinked {updated} existing mark records to Term 1')

# Recompute totals with new formula
records = list(SubjectMarkRecord.objects.filter(term=term1))
for r in records:
    r.compute_total()
SubjectMarkRecord.objects.bulk_update(records, ['total_mark', 'total_on_100'])
print(f'Recomputed totals for {len(records)} records')

print('\nDone!')
