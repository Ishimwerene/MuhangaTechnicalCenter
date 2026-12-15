import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'mtc.settings')
django.setup()

from apps.academic.models import Subject, SubjectAssignment

total    = Subject.objects.count()
active   = Subject.objects.filter(is_active=True).count()
assigned = SubjectAssignment.objects.values_list('subject_id', flat=True).distinct().count()
assigned_ids = set(SubjectAssignment.objects.values_list('subject_id', flat=True).distinct())

print(f'Total subjects: {total}')
print(f'Active subjects: {active}')
print(f'Subjects already assigned: {assigned}')
print()
print('All subjects:')
for s in Subject.objects.all().order_by('name'):
    is_assigned = s.id in assigned_ids
    print(f'  id={s.id:3d} | code={s.code or "(no code)":15s} | active={s.is_active} | assigned={is_assigned} | {s.name}')
