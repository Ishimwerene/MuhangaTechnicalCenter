"""
Data migration: seed default subjects per programme and assign them
to teacher Ishimwe (first teacher whose full_name contains 'Ishimwe').

Subjects seeded:
  SOD  → Python Programming, Web Development, Database Management,
          Software Engineering, Mobile App Development, Networking Fundamentals
  NIT  → Networking Fundamentals, Cybersecurity, Cloud Computing,
          Network Administration, Routing & Switching, Database Management
  BCT  → Construction Technology, Architectural Drawing, Building Materials,
          Site Management, Structural Analysis, Quantity Surveying
  AUT  → Engine Technology, Automotive Electrical, Vehicle Diagnostics,
          Transmission Systems, Vehicle Maintenance, Workshop Practice
  FBO  → Food Preparation, Hospitality Management, Food Safety,
          Beverage Service, Restaurant Operations, Customer Service
  CA   → Cooking Techniques, Kitchen Operations, Food Presentation,
          Nutrition Basics, Hygiene & Safety
  MAS  → Bricklaying, Plastering, Tiling, Concrete Work, Safety at Work
  HD   → Hair Cutting & Styling, Hair Colouring, Salon Management,
          Customer Care, Health & Safety

Assignment rule:
  For each class that Ishimwe is assigned to as class teacher,
  assign ALL subjects linked to that class's programme to Ishimwe.
"""

from django.db import migrations


# ── Subject catalogue ─────────────────────────────────────────
# (name, code, max_marks, mark_mode, [programme_codes])
SUBJECTS = [
    # SOFTWARE DEVELOPMENT
    ('Python Programming',         'PY101',  100, 'direct',     ['SOD', 'NIT']),
    ('Web Development',            'WD201',  100, 'direct',     ['SOD']),
    ('Database Management',        'DB301',  100, 'direct',     ['SOD', 'NIT']),
    ('Software Engineering',       'SE401',  100, 'direct',     ['SOD']),
    ('Mobile App Development',     'MA501',  100, 'direct',     ['SOD']),
    ('Object Oriented Programming','OOP201', 100, 'direct',     ['SOD']),
    # NETWORKING
    ('Networking Fundamentals',    'NF101',  100, 'direct',     ['SOD', 'NIT']),
    ('Cybersecurity',              'CS201',  100, 'direct',     ['NIT']),
    ('Cloud Computing',            'CC301',  100, 'direct',     ['NIT']),
    ('Network Administration',     'NA401',  100, 'direct',     ['NIT']),
    ('Routing & Switching',        'RS201',  100, 'direct',     ['NIT']),
    # BUILDING CONSTRUCTION
    ('Construction Technology',    'CT101',  100, 'direct',     ['BCT']),
    ('Architectural Drawing',      'AD201',  100, 'direct',     ['BCT']),
    ('Building Materials',         'BM301',  100, 'direct',     ['BCT']),
    ('Site Management',            'SM401',  100, 'direct',     ['BCT']),
    ('Structural Analysis',        'SA501',  100, 'direct',     ['BCT']),
    ('Quantity Surveying',         'QS601',  100, 'direct',     ['BCT']),
    # AUTOMOBILE
    ('Engine Technology',          'ET101',  100, 'components', ['AUT']),
    ('Automotive Electrical',      'AE201',  100, 'components', ['AUT']),
    ('Vehicle Diagnostics',        'VD301',  100, 'direct',     ['AUT']),
    ('Transmission Systems',       'TS401',  100, 'direct',     ['AUT']),
    ('Vehicle Maintenance',        'VM501',  100, 'direct',     ['AUT']),
    ('Workshop Practice',          'WP101',  100, 'direct',     ['AUT', 'BCT']),
    # FOOD & BEVERAGE
    ('Food Preparation',           'FP101',  100, 'direct',     ['FBO', 'CA']),
    ('Hospitality Management',     'HM201',  100, 'direct',     ['FBO']),
    ('Food Safety & Hygiene',      'FS301',  100, 'direct',     ['FBO', 'CA']),
    ('Beverage Service',           'BS401',  100, 'direct',     ['FBO']),
    ('Restaurant Operations',      'RO501',  100, 'direct',     ['FBO']),
    ('Customer Service',           'CUS101', 100, 'direct',     ['FBO', 'HD']),
    # CULINARY ARTS
    ('Cooking Techniques',         'CKT101', 100, 'direct',     ['CA']),
    ('Kitchen Operations',         'KO201',  100, 'direct',     ['CA']),
    ('Food Presentation',          'FPR301', 100, 'direct',     ['CA']),
    ('Nutrition Basics',           'NB401',  100, 'direct',     ['CA', 'FBO']),
    # MASONRY
    ('Bricklaying',                'BL101',  100, 'direct',     ['MAS']),
    ('Plastering',                 'PL201',  100, 'direct',     ['MAS']),
    ('Tiling',                     'TL301',  100, 'direct',     ['MAS']),
    ('Concrete Work',              'CW401',  100, 'direct',     ['MAS', 'BCT']),
    # HAIRDRESSING
    ('Hair Cutting & Styling',     'HC101',  100, 'direct',     ['HD']),
    ('Hair Colouring',             'HCL201', 100, 'direct',     ['HD']),
    ('Salon Management',           'SLM301', 100, 'direct',     ['HD']),
    # SHARED / CROSS-PROGRAMME
    ('Health & Safety',            'HS001',  100, 'direct',     ['HD', 'CA', 'FBO', 'MAS', 'AUT']),
    ('Entrepreneurship',           'ENT001', 100, 'direct',     ['SOD', 'NIT', 'BCT', 'AUT', 'FBO']),
    ('Communication Skills',       'COM001', 100, 'direct',     ['SOD', 'NIT', 'BCT', 'AUT', 'FBO', 'CA', 'MAS', 'HD']),
    ('Mathematics',                'MTH001', 100, 'direct',     ['SOD', 'NIT', 'BCT', 'AUT']),
]


def seed_subjects(apps, schema_editor):
    Subject    = apps.get_model('academic', 'Subject')
    Programme  = apps.get_model('academic', 'Programme')
    TeacherProfile   = apps.get_model('academic', 'TeacherProfile')
    TeacherClass     = apps.get_model('academic', 'TeacherClass')
    SubjectAssignment = apps.get_model('academic', 'SubjectAssignment')

    # Build programme code → instance map
    prog_map = {p.code: p for p in Programme.objects.all()}

    # Find Ishimwe teacher profile
    ishimwe_profile = None
    for tp in TeacherProfile.objects.select_related('user').all():
        if 'ishimwe' in tp.user.full_name.lower():
            ishimwe_profile = tp
            break

    # Also try to get the first admin user as the assigned_by fallback
    from django.contrib.auth import get_user_model
    User = get_user_model()
    admin_user = User.objects.filter(is_superuser=True).first() or User.objects.first()

    created_subjects = []
    for name, code, max_marks, mark_mode, prog_codes in SUBJECTS:
        subj, _ = Subject.objects.get_or_create(
            code=code,
            defaults={
                'name':      name,
                'max_marks': max_marks,
                'mark_mode': mark_mode,
                'is_active': True,
            }
        )
        # Update in case it existed with old data
        subj.name      = name
        subj.max_marks = max_marks
        subj.mark_mode = mark_mode
        subj.save()

        # Link to programmes
        for prog_code in prog_codes:
            prog = prog_map.get(prog_code)
            if prog:
                subj.programmes.add(prog)

        created_subjects.append((subj, prog_codes))

    # Assign subjects to Ishimwe for every class he is assigned to
    if not ishimwe_profile:
        return  # Ishimwe not found — subjects still seeded

    if not admin_user:
        return

    # Get all class assignments for Ishimwe
    class_assignments = TeacherClass.objects.filter(
        teacher=ishimwe_profile
    ).select_related('class_def__programme')

    for teacher_class in class_assignments:
        class_def = teacher_class.class_def
        prog_code = class_def.programme.code if class_def.programme else None

        # Find subjects for this programme
        for subj, prog_codes in created_subjects:
            if prog_code in prog_codes:
                SubjectAssignment.objects.get_or_create(
                    subject=subj,
                    class_def=class_def,
                    teacher=ishimwe_profile,
                    defaults={'assigned_by': admin_user},
                )


def reverse_seed(apps, schema_editor):
    Subject = apps.get_model('academic', 'Subject')
    # Only remove subjects that have no marks attached
    for code in [row[1] for row in SUBJECTS]:
        subj = Subject.objects.filter(code=code).first()
        if subj and not subj.assessments.exists():
            subj.delete()


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0006_subject_marks_mode_components'),
    ]

    operations = [
        migrations.RunPython(seed_subjects, reverse_seed),
    ]
