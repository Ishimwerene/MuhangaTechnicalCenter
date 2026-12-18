"""Terminal verification for the L3 SOD A report card.

Runs against a throwaway SQLite DB (mtc.settings_sqlite):
1. migrate a fresh scratch database
2. seed class 'SOD L3 A' with 3 subjects (incl. one added now), 3 students,
   marks for all 3 terms — including the reported case CAT 44 / Exam 44
3. call the REAL endpoints (staff report card, public SMS-token report,
   class totals) and print exactly what the report card will display
4. print the old normalised value next to the new raw average, to show
   what caused the wrong 'Average' column
"""
import os, sys, datetime

os.environ['DJANGO_SETTINGS_MODULE'] = 'mtc.settings_sqlite'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import django
django.setup()

# Safety guard: this harness must NEVER touch anything but the scratch SQLite DB.
from django.conf import settings as _dj_settings
_db = _dj_settings.DATABASES['default']
assert 'sqlite' in _db['ENGINE'], 'verify_report_seed.py must run on SQLite only'
assert str(_db['NAME']).endswith('_scratch.sqlite3'), 'verify_report_seed.py must use _scratch.sqlite3 only'

from django.core.management import call_command

SCRATCH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '_scratch.sqlite3')
if os.path.exists(SCRATCH):
    os.remove(SCRATCH)
call_command('migrate', verbosity=0, interactive=False)

# Models vs migrations drift check — the live DB was patched by hand before,
# so capture any missing columns as a real migration now (sqlite needs them too).
print('\n=== MIGRATION DRIFT CHECK (dry run, all apps) ===')
call_command('makemigrations', '--dry-run', '--verbosity', '2', interactive=False)
call_command('makemigrations', 'academic', interactive=False)
call_command('migrate', verbosity=0, interactive=False)   # apply the drift migration too
import glob
new_migs = sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                     'apps', 'academic', 'migrations', '0014_*.py')))
print('drift migration written:', [os.path.basename(m) for m in new_migs])

from apps.users.models import User
from apps.academic.models import (
    AcademicYear, Programme, Level, ClassDefinition, TeacherProfile, TeacherClass,
    Subject, SubjectAssignment, Student, Enrolment, Term, SubjectMarkRecord, ReportToken,
)

admin = User.objects.create_superuser('seedadmin', 'seed@mtc.test', 'x', full_name='Seed Admin')

today = datetime.date.today()

# ── Academic structure: year, 3 terms, SOD L3 A ──────────────────────────
year = AcademicYear.objects.create(
    label='2026/2027', start_date=datetime.date(2026, 9, 1),
    end_date=datetime.date(2027, 7, 31), status='open', created_by=admin,
)
terms = {}
for n in (1, 2, 3):
    terms[n], _ = Term.objects.get_or_create(
        academic_year=year, number=n,
        defaults={'status': 'closed' if n < 3 else 'open', 'opened_by': admin},
    )

prog, _ = Programme.objects.get_or_create(code='SOD', defaults={'name': 'Software Development'})
lvl, _ = Level.objects.get_or_create(code='L3', defaults={'sort_order': 3})
cls, _ = ClassDefinition.objects.get_or_create(
    academic_year=year, programme=prog, level=lvl, stream='A',
)

tu = User.objects.create_user('seedteacher', 't@mtc.test', 'x', full_name='Seed Teacher', role='teacher')
teacher = TeacherProfile.objects.create(user=tu, employee_number='T-001')
TeacherClass.objects.create(teacher=teacher, class_def=cls, is_class_teacher=True, assigned_by=admin)

# ── Subjects for SOD L3 A — three modules, maxes differ on purpose ──────
SUBJECTS = [
    # (name, code, cat_max, exam_max) — first one reproduces the 44 + 44 case
    ('Programming Fundamentals', 'SOD-L3-01', 60, 60),
    ('Web Development',          'SOD-L3-02', 40, 60),
    ('Database Systems',        'SOD-L3-03', 50, 50),   # extra subject added now
]
assignments = {}
for name, code, cmax, emax in SUBJECTS:
    subj, _ = Subject.objects.get_or_create(code=code, defaults={'name': name, 'max_marks': cmax + emax})
    assignments[code] = SubjectAssignment.objects.create(
        subject=subj, class_def=cls, teacher=teacher,
        cat_max=cmax, exam_max=emax, assigned_by=admin,
    )

# ── Students ─────────────────────────────────────────────────────────────
students = {}
for num, name in (('MT2601', 'UWASE Aline'), ('MT2602', 'MUGISHA Eric'), ('MT2603', 'INGABO Peace')):
    students[num] = Student.objects.create(student_number=num, full_name=name, gender='F' if 'UWASE' in name else 'M')
    Enrolment.objects.create(
        student=students[num], class_def=cls, enrolment_date=today, enrolled_by=admin,
    )

def mark(student_num, code, term, cat, exam, exam_att='present'):
    SubjectMarkRecord.objects.create(
        subject_assignment=assignments[code], student=students[student_num], term=terms[term],
        cat_mark=str(cat), cat_max=assignments[code].cat_max, cat_attendance='present',
        integrated_mark=None, integrated_max=None,
        exam_mark=str(exam), exam_max=assignments[code].exam_max, exam_attendance=exam_att,
        status='approved', entered_by=admin,
    )

# Reported case: CAT 44 + Exam 44 → Average must be 44 (was 73.3)
for t in (1, 2, 3):
    mark('MT2601', 'SOD-L3-01', t, 44, 44)

# The extra subjects, with varying marks, one absent exam (counts as 0)
mark('MT2601', 'SOD-L3-02', 1, 32, 45); mark('MT2601', 'SOD-L3-02', 2, 36, 50); mark('MT2601', 'SOD-L3-02', 3, 28, 48)
mark('MT2601', 'SOD-L3-03', 1, 20, 0, exam_att='absent')
mark('MT2601', 'SOD-L3-03', 2, 45, 45); mark('MT2601', 'SOD-L3-03', 3, 25, 25)

# Classmates — lower and higher mixes so POSITION rows are meaningful
for t in (1, 2, 3):
    mark('MT2602', 'SOD-L3-01', t, 30, 30)
    mark('MT2603', 'SOD-L3-01', t, 55, 58)
    mark('MT2602', 'SOD-L3-02', t, 20, 30)
    mark('MT2603', 'SOD-L3-02', t, 38, 55)
    mark('MT2602', 'SOD-L3-03', t, 15, 20)
    mark('MT2603', 'SOD-L3-03', t, 48, 47)

# Recompute stored totals exactly like the save endpoints do
for r in SubjectMarkRecord.objects.all():
    r.compute_total(); r.save()

# ── 1. Raw values per record: new average vs old normalised display ────
print('\n=== RAW RECORD VALUES (L3 SOD A) ===')
print(f"{'student':<12} {'subject':<24} {'term':<4} {'cat/max':<9} {'exam/max':<10} {'raw AVG (new)':<14} {'on_100 (old bug)'}")
for r in SubjectMarkRecord.objects.filter(student=students['MT2601']).select_related('subject_assignment__subject', 'term').order_by('term__number'):
    sa = r.subject_assignment
    print(f"{r.student.student_number:<12} {sa.subject.name:<24} T{r.term.number:<3} "
          f"{r.cat_mark}/{r.cat_max:<6} {r.exam_mark}/{r.exam_max:<7} "
          f"{r.total_mark and (float(r.cat_mark or 0)+float(r.exam_mark or 0))/2:<14} {r.total_on_100}")

# ── 2. Real staff report-card endpoint ───────────────────────────────────
from rest_framework.test import APIRequestFactory
from rest_framework.request import Request
from apps.academic.views import ReportCardViewSet, ClassResultsViewSet, public_report_by_token

factory = APIRequestFactory()

def api_get(path, params=None):
    return Request(factory.get(path, params or {}))

print('\n=== STAFF REPORT ENDPOINT (/academic/report-card/student/) — UWASE Aline ===')
resp = ReportCardViewSet().student_report(api_get('/report-card/student/', {
    'student_id': students['MT2601'].id, 'class_id': cls.id,
}))
d = resp.data
for s in d['subjects']:
    avgs = {t: (s['terms'][t]['average'] if s['terms'].get(t) else None) for t in (1, 2, 3)}
    print(f"{s['subject_name']:<24} max={s['subject_max']:<6} term averages={avgs} "
          f"annual_avg={s['annual_avg']} annual_pct={s['annual_pct']} decision={s['decision']}")
for n in (1, 2, 3):
    tt = d['term_totals'][n]
    print(f"Term {n}: TOTAL {tt['total_points']}/{tt['class_max']}  PERCENTAGE {tt['percentage']}%  POSITION {tt['position']}/{d['total_students']}")
print('ANNUAL:', d['annual_total_points'], '/', d['annual_class_max'],
      '=', d['annual_percentage'], '%   POSITION', d['position'], '/', d['total_students'])

# ── 3. Public SMS-token report must show identical numbers ─────────────
print('\n=== PUBLIC SMS-LINK REPORT (/academic/report-by-token/<token>/) ===')
rt = ReportToken.get_or_create_for(students['MT2601'].id, cls.id)
p = public_report_by_token(factory.get(f'/report-by-token/{rt.token}/'), rt.token).data
same = all(
    (s['annual_avg'], s['annual_pct'], s['subject_max']) ==
    (q['annual_avg'], q['annual_pct'], q['subject_max'])
    for s, q in zip(d['subjects'], p['subjects'])
) and p['term_totals'] == d['term_totals'] and p['annual_percentage'] == d['annual_percentage']
for s in p['subjects']:
    avgs = {t: (s['terms'][t]['average'] if s['terms'].get(t) else None) for t in (1, 2, 3)}
    print(f"{s['subject_name']:<24} term averages={avgs} annual_avg={s['annual_avg']}")
print('ANNUAL:', p['annual_total_points'], '/', p['annual_class_max'], '=', p['annual_percentage'], '%',
      ' POSITION', p['position'], '/', p['total_students'])
print('staff vs public identical:', same)

# ── 4. Class totals + ranking (results page / SMS totals) ───────────────
print('\n=== CLASS TOTALS ENDPOINT (/academic/class-results/class-totals/) ===')
ct = ClassResultsViewSet().class_totals(api_get('/class-totals/', {'class_id': cls.id})).data
print('class_max:', ct['class_max'])
for s in ct['students']:
    print(f"{s['student_number']} {s['full_name']:<14} total {s['grand_total']}/{s['class_max']} "
          f"= {s['percentage']}%   normalized(rank) {s['normalized_total']}   position {s['position']}/{ct['total_students']}")

print('\nDONE — scratch DB left at backend/_scratch.sqlite3 (safe to delete).')
