import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'mtc.settings')
django.setup()

from apps.academic.models import SubjectMarkRecord, SubjectAssignment, Enrolment, ClassDefinition

# Check SOD L3 A
class_def = ClassDefinition.objects.select_related('programme','level','academic_year').get(
    programme__code='SOD', level__code='L3', stream='A'
)
print(f'Class: {class_def.label} | Year: {class_def.academic_year.label}')
print(f'Total enrolled: {Enrolment.objects.filter(class_def=class_def, status="active").count()}')
print()

# Check MANZI (student 1) records
records = SubjectMarkRecord.objects.filter(
    student_id=1,
    subject_assignment__class_def=class_def,
).select_related('subject_assignment__subject', 'term')
print('MANZI records:')
for r in records:
    print(f'  {r.subject_assignment.subject.name:25s} cat={r.cat_mark}/{r.cat_max} exam={r.exam_mark}/{r.exam_max} '
          f'total_on_100={r.total_on_100} term={r.term} status={r.status}')
print()

# Simulate class ranking
from django.db.models import Sum, Count
submitted = ['cat_submitted','exam_draft','exam_submitted','approved','published']
assignments = list(SubjectAssignment.objects.filter(class_def=class_def).select_related('subject'))
total_subjects = len(assignments)
class_max = total_subjects * 100
enrolments = Enrolment.objects.filter(class_def=class_def, status='active').select_related('student')

results = []
for e in enrolments:
    recs = SubjectMarkRecord.objects.filter(
        student=e.student,
        subject_assignment__class_def=class_def,
        status__in=submitted,
    )
    rec_map = {r.subject_assignment_id: r for r in recs}
    total = sum(float(rec_map[a.id].total_on_100) if a.id in rec_map and rec_map[a.id].total_on_100 else 0 for a in assignments)
    pct = round(total / class_max * 100, 2) if class_max > 0 else 0
    results.append({'name': e.student.full_name, 'total': round(total,2), 'pct': pct})

results.sort(key=lambda x: x['total'], reverse=True)
print(f'Class ranking ({len(results)} students, class_max={class_max}):')
for i, r in enumerate(results, 1):
    print(f'  {i:2}/{len(results)} | {r["name"]:30s} | {r["total"]}/{class_max} | {r["pct"]}%')
