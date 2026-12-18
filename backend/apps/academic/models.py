from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError
import uuid


# ─────────────────────────────────────────────────────────────
# ACADEMIC YEAR
# ─────────────────────────────────────────────────────────────
class AcademicYear(models.Model):
    STATUS_OPEN   = 'open'
    STATUS_CLOSED = 'closed'
    STATUS_CHOICES = [(STATUS_OPEN, 'Open'), (STATUS_CLOSED, 'Closed')]

    label            = models.CharField(max_length=20, unique=True)   # e.g. '2026/2027'
    start_date       = models.DateField()
    end_date         = models.DateField()
    status           = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_OPEN)
    close_date       = models.DateTimeField(null=True, blank=True)
    closed_by        = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='closed_years'
    )
    closing_remarks  = models.TextField(blank=True)
    created_by       = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='created_years'
    )
    created_at       = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'academic_year'
        ordering = ['-start_date']

    def __str__(self):
        return self.label

    def clean(self):
        # Only one open year allowed
        if self.status == self.STATUS_OPEN:
            qs = AcademicYear.objects.filter(status=self.STATUS_OPEN)
            if self.pk:
                qs = qs.exclude(pk=self.pk)
            if qs.exists():
                raise ValidationError('Another academic year is already open. Close it first.')

    @property
    def is_open(self):
        return self.status == self.STATUS_OPEN


# ─────────────────────────────────────────────────────────────
# PROGRAMME & LEVEL
# ─────────────────────────────────────────────────────────────
class Programme(models.Model):
    code      = models.CharField(max_length=20, unique=True)   # 'SOD', 'NIT', 'BCT'
    name      = models.CharField(max_length=100)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'programme'
        ordering = ['name']

    def __str__(self):
        return f'{self.code} – {self.name}'


class Level(models.Model):
    code       = models.CharField(max_length=10, unique=True)  # 'L1', 'L3', 'L5'
    sort_order = models.PositiveSmallIntegerField()

    class Meta:
        db_table = 'level'
        ordering = ['sort_order']

    def __str__(self):
        return self.code


class ProgrammeLevel(models.Model):
    """Which levels exist for each programme, and which is the final one."""
    programme    = models.ForeignKey(Programme, on_delete=models.CASCADE, related_name='levels')
    level        = models.ForeignKey(Level,     on_delete=models.CASCADE)
    is_final     = models.BooleanField(default=False)

    class Meta:
        db_table = 'programme_level'
        unique_together = ('programme', 'level')

    def __str__(self):
        return f'{self.programme.code} {self.level.code}'


# ─────────────────────────────────────────────────────────────
# CLASS DEFINITION  (programme + level + stream + year)
# ─────────────────────────────────────────────────────────────
class ClassDefinition(models.Model):
    academic_year = models.ForeignKey(AcademicYear, on_delete=models.PROTECT, related_name='classes')
    programme     = models.ForeignKey(Programme,    on_delete=models.PROTECT)
    level         = models.ForeignKey(Level,        on_delete=models.PROTECT)
    stream        = models.CharField(max_length=5)   # 'A', 'B', 'C'
    is_active     = models.BooleanField(default=True)
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'class_definition'
        unique_together = ('academic_year', 'programme', 'level', 'stream')

    def __str__(self):
        return f'{self.programme.code} {self.level.code} {self.stream}'

    @property
    def label(self):
        return str(self)


# ─────────────────────────────────────────────────────────────
# CLASS COPY LOG
# ─────────────────────────────────────────────────────────────
class ClassCopyLog(models.Model):
    source_year      = models.ForeignKey(AcademicYear, on_delete=models.PROTECT, related_name='copy_sources')
    destination_year = models.ForeignKey(AcademicYear, on_delete=models.PROTECT, related_name='copy_targets')
    copied_by        = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    copied_at        = models.DateTimeField(auto_now_add=True)
    classes_copied   = models.PositiveSmallIntegerField(default=0)
    copy_summary     = models.JSONField(default=list)   # list of class labels

    class Meta:
        db_table = 'class_copy_log'


# ─────────────────────────────────────────────────────────────
# TEACHER → CLASS ASSIGNMENT
# ─────────────────────────────────────────────────────────────
class TeacherClass(models.Model):
    teacher          = models.ForeignKey('TeacherProfile', on_delete=models.CASCADE, related_name='assignments')
    class_def        = models.ForeignKey(ClassDefinition,  on_delete=models.CASCADE, related_name='teacher_assignments')
    is_class_teacher = models.BooleanField(default=False)
    assigned_at      = models.DateTimeField(auto_now_add=True)
    assigned_by      = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)

    class Meta:
        db_table = 'teacher_class'
        unique_together = ('teacher', 'class_def')


class TeacherProfile(models.Model):
    user            = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='teacher_profile')
    employee_number = models.CharField(max_length=30, blank=True)
    phone           = models.CharField(max_length=20, blank=True)
    specialisation  = models.CharField(max_length=100, blank=True)
    is_active       = models.BooleanField(default=True)
    created_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'teacher_profile'

    def __str__(self):
        return self.user.full_name


# ─────────────────────────────────────────────────────────────
# STUDENTS
# ─────────────────────────────────────────────────────────────
class Student(models.Model):
    STATUS_ACTIVE      = 'active'
    STATUS_GRADUATED   = 'graduated'
    STATUS_TRANSFERRED = 'transferred'
    STATUS_WITHDRAWN   = 'withdrawn'
    STATUS_CHOICES = [
        (STATUS_ACTIVE,      'Active'),
        (STATUS_GRADUATED,   'Graduated'),
        (STATUS_TRANSFERRED, 'Transferred'),
        (STATUS_WITHDRAWN,   'Withdrawn'),
    ]

    student_number = models.CharField(max_length=30, unique=True)
    full_name      = models.CharField(max_length=150)
    gender         = models.CharField(max_length=10, blank=True)
    date_of_birth  = models.DateField(null=True, blank=True)
    status         = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_ACTIVE)
    created_at     = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'student'
        ordering = ['full_name']

    def __str__(self):
        return f'{self.student_number} – {self.full_name}'


class ParentGuardian(models.Model):
    full_name    = models.CharField(max_length=150)
    phone        = models.CharField(max_length=20)        # +2507XXXXXXXX
    phone_verified = models.BooleanField(default=False)
    email        = models.EmailField(blank=True)
    relationship = models.CharField(max_length=50, blank=True)  # Father, Mother, Guardian
    created_at   = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'parent_guardian'

    def __str__(self):
        return f'{self.full_name} ({self.phone})'


class StudentGuardian(models.Model):
    student            = models.ForeignKey(Student,        on_delete=models.CASCADE, related_name='guardians')
    guardian           = models.ForeignKey(ParentGuardian, on_delete=models.CASCADE, related_name='students')
    is_primary_contact = models.BooleanField(default=False)

    class Meta:
        db_table = 'student_guardian'
        unique_together = ('student', 'guardian')


# ─────────────────────────────────────────────────────────────
# SUBJECTS / MODULES
# ─────────────────────────────────────────────────────────────
class Subject(models.Model):
    """A subject or module that can be taught in a class."""

    MODE_DIRECT     = 'direct'      # Teacher enters one final total mark
    MODE_COMPONENTS = 'components'  # Teacher enters multiple components, system totals
    MODE_CHOICES = [
        (MODE_DIRECT,     'Direct Total — enter one final mark'),
        (MODE_COMPONENTS, 'Component Marks — enter parts, system calculates total'),
    ]

    name        = models.CharField(max_length=150)
    code        = models.CharField(max_length=30, blank=True)
    description = models.TextField(blank=True)
    max_marks   = models.PositiveSmallIntegerField(default=100,
                    help_text='Maximum total marks for this subject (e.g. 100, 120, 80)')
    mark_mode   = models.CharField(max_length=20, choices=MODE_CHOICES, default=MODE_DIRECT)
    programmes  = models.ManyToManyField(
        'Programme', blank=True, related_name='subjects',
        help_text='Programmes that offer this subject.',
    )
    is_active   = models.BooleanField(default=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'subject'
        ordering = ['name']

    def __str__(self):
        return f'{self.code} – {self.name}' if self.code else self.name


class SubjectAssignment(models.Model):
    """
    Assigns a teacher to teach a specific subject in a specific class.
    Also stores the CAT and Exam maximum marks for this assignment.
    """
    subject     = models.ForeignKey(Subject,         on_delete=models.CASCADE,  related_name='assignments')
    class_def   = models.ForeignKey(ClassDefinition, on_delete=models.CASCADE,  related_name='subject_assignments')
    teacher     = models.ForeignKey(TeacherProfile,  on_delete=models.CASCADE,  related_name='subject_assignments')
    # Configurable CAT and Exam max marks (default: subject.max_marks for each)
    cat_max     = models.PositiveSmallIntegerField(default=100,
                    help_text='Maximum marks for CAT/Test (e.g. 40 or 100)')
    exam_max    = models.PositiveSmallIntegerField(default=100,
                    help_text='Maximum marks for Final Exam (e.g. 60 or 100)')
    assigned_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'subject_assignment'
        unique_together = ('subject', 'class_def', 'teacher')

    def __str__(self):
        return f'{self.subject.name} — {self.class_def} — {self.teacher.user.full_name}'



class Enrolment(models.Model):
    STATUS_ACTIVE    = 'active'
    STATUS_COMPLETED = 'completed'
    STATUS_WITHDRAWN = 'withdrawn'
    STATUS_PROMOTED  = 'promoted'
    STATUS_CHOICES = [
        (STATUS_ACTIVE,    'Active'),
        (STATUS_COMPLETED, 'Completed'),
        (STATUS_WITHDRAWN, 'Withdrawn'),
        (STATUS_PROMOTED,  'Promoted'),
    ]

    student           = models.ForeignKey(Student,         on_delete=models.PROTECT, related_name='enrolments')
    class_def         = models.ForeignKey(ClassDefinition, on_delete=models.PROTECT, related_name='enrolments')
    enrolment_date    = models.DateField()
    status            = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_ACTIVE)
    promoted_from     = models.ForeignKey(
        'self', null=True, blank=True, on_delete=models.SET_NULL, related_name='promoted_to'
    )
    promotion_batch   = models.ForeignKey(
        'PromotionLog', null=True, blank=True, on_delete=models.SET_NULL, related_name='enrolments'
    )
    enrolled_by       = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    created_at        = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'enrolment'
        unique_together = ('student', 'class_def')

    def __str__(self):
        return f'{self.student} → {self.class_def}'


# ─────────────────────────────────────────────────────────────
# TERM
# ─────────────────────────────────────────────────────────────
class Term(models.Model):
    """
    One of three terms in an academic year.
    Admin opens/closes each term. Only the active (open) term
    accepts new mark entries.
    """
    TERM_1 = 1
    TERM_2 = 2
    TERM_3 = 3
    TERM_CHOICES = [(1, '1st Term'), (2, '2nd Term'), (3, '3rd Term')]

    STATUS_OPEN   = 'open'
    STATUS_CLOSED = 'closed'
    STATUS_CHOICES = [(STATUS_OPEN, 'Open'), (STATUS_CLOSED, 'Closed')]

    academic_year = models.ForeignKey(
        AcademicYear, on_delete=models.CASCADE, related_name='terms'
    )
    number        = models.PositiveSmallIntegerField(choices=TERM_CHOICES)   # 1, 2, 3
    status        = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_OPEN)
    start_date    = models.DateField(null=True, blank=True)
    end_date      = models.DateField(null=True, blank=True)
    opened_by     = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='opened_terms'
    )
    closed_by     = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='closed_terms'
    )
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table     = 'term'
        unique_together = ('academic_year', 'number')
        ordering     = ['academic_year', 'number']

    def __str__(self):
        return f'{self.academic_year.label} — Term {self.number}'

    @property
    def label(self):
        return f'{self.number}{"st" if self.number == 1 else "nd" if self.number == 2 else "rd"} Term'

    @property
    def is_open(self):
        return self.status == self.STATUS_OPEN


# ─────────────────────────────────────────────────────────────
# PROMOTION LOG
# ─────────────────────────────────────────────────────────────
class PromotionLog(models.Model):
    source_year       = models.ForeignKey(AcademicYear, on_delete=models.PROTECT, related_name='promotions_from')
    destination_year  = models.ForeignKey(AcademicYear, on_delete=models.PROTECT, related_name='promotions_to')
    source_programme  = models.ForeignKey(Programme,    on_delete=models.PROTECT)
    source_level      = models.ForeignKey(Level,        on_delete=models.PROTECT, related_name='promotions_from')
    destination_level = models.ForeignKey(Level,        on_delete=models.PROTECT, related_name='promotions_to')
    promoted_by       = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    promoted_at       = models.DateTimeField(auto_now_add=True)
    notes             = models.TextField(blank=True)

    class Meta:
        db_table = 'promotion_log'
        ordering = ['-promoted_at']

    def __str__(self):
        return (
            f'{self.source_programme.code} {self.source_level.code} → '
            f'{self.destination_level.code} ({self.destination_year.label})'
        )


class PromotionLogEntry(models.Model):
    promotion_log           = models.ForeignKey(PromotionLog, on_delete=models.CASCADE, related_name='entries')
    student                 = models.ForeignKey(Student,      on_delete=models.PROTECT)
    source_enrolment        = models.ForeignKey(Enrolment,    on_delete=models.PROTECT, related_name='promotion_sources')
    destination_enrolment   = models.ForeignKey(Enrolment,    null=True, blank=True, on_delete=models.SET_NULL, related_name='promotion_destinations')
    destination_class       = models.ForeignKey(ClassDefinition, on_delete=models.PROTECT)
    included                = models.BooleanField(default=True)
    exclusion_reason        = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = 'promotion_log_entry'


# ─────────────────────────────────────────────────────────────
# SUBJECT MARK RECORD  (CAT + Exam per student per subject)
# ─────────────────────────────────────────────────────────────
class SubjectMarkRecord(models.Model):
    """
    Tracks CAT (continuous assessment test) and Final Exam marks
    for a student in a subject, with a full approval workflow.

    Workflow:
      1. Subject teacher enters CAT marks → status = 'cat_draft'
      2. Teacher submits CAT            → status = 'cat_submitted'  (locked for teacher)
      3. Class teacher rejects CAT      → status = 'cat_draft'      (unlocked for teacher)
      4. Teacher enters Exam marks      → status = 'exam_draft'
      5. Teacher submits Exam           → status = 'exam_submitted' (locked for teacher)
      6. Class teacher approves all     → status = 'approved'       (goes to DOS)
      7. DOS approves                   → status = 'published'      (admin can send SMS)
    """
    STATUS_CAT_DRAFT       = 'cat_draft'
    STATUS_CAT_SUBMITTED   = 'cat_submitted'
    STATUS_EXAM_DRAFT      = 'exam_draft'
    STATUS_EXAM_SUBMITTED  = 'exam_submitted'
    STATUS_APPROVED        = 'approved'
    STATUS_PUBLISHED       = 'published'
    STATUS_REJECTED        = 'rejected'
    STATUS_CHOICES = [
        (STATUS_CAT_DRAFT,      'CAT Draft'),
        (STATUS_CAT_SUBMITTED,  'CAT Submitted'),
        (STATUS_EXAM_DRAFT,     'Exam Draft'),
        (STATUS_EXAM_SUBMITTED, 'Exam Submitted'),
        (STATUS_APPROVED,       'Approved'),
        (STATUS_PUBLISHED,      'Published'),
        (STATUS_REJECTED,       'Rejected'),
    ]

    subject_assignment = models.ForeignKey(
        'SubjectAssignment', on_delete=models.CASCADE, related_name='mark_records'
    )
    student     = models.ForeignKey('Student', on_delete=models.PROTECT, related_name='subject_records')

    # Term — which term these marks belong to (null = legacy/unassigned → treated as Term 1)
    term        = models.ForeignKey(
        'Term', on_delete=models.PROTECT, related_name='mark_records',
        null=True, blank=True,
        help_text='Which term these marks belong to'
    )

    # CAT marks → Formative Assessment
    cat_mark        = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    cat_max         = models.PositiveSmallIntegerField(default=40)
    cat_attendance  = models.CharField(max_length=20, default='not_entered')
    cat_submitted_at= models.DateTimeField(null=True, blank=True)

    # Integrated Assessment (middle component — optional / N/A)
    integrated_mark     = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    integrated_max      = models.PositiveSmallIntegerField(null=True, blank=True)
    integrated_attendance = models.CharField(max_length=20, default='not_entered')

    # Exam marks → Comprehensive Assessment
    exam_mark       = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    exam_max        = models.PositiveSmallIntegerField(default=60)
    exam_attendance = models.CharField(max_length=20, default='not_entered')
    exam_submitted_at= models.DateTimeField(null=True, blank=True)

    # Total (CAT + Exam) raw — computed on save
    total_mark      = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    # Total normalised to /100 — used for ranking and grand total
    total_on_100    = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    position        = models.PositiveSmallIntegerField(null=True, blank=True)

    # Workflow
    status          = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_CAT_DRAFT)
    rejection_reason= models.TextField(blank=True)
    rejected_by     = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='rejected_records'
    )
    approved_by     = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='approved_records'
    )
    approved_at     = models.DateTimeField(null=True, blank=True)

    entered_by      = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='entered_records'
    )
    created_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'subject_mark_record'
        unique_together = ('subject_assignment', 'student', 'term')   # one record per student per subject per term

    def __str__(self):
        return f'{self.student} – {self.subject_assignment.subject.name}'

    def compute_total(self):
        """
        Compute raw total and normalised score on /100.

        Rules:
        - Absent attendance = 0 score for that component (not the entered mark)
        - Each component normalised independently then averaged
        """
        scores  = []
        raw_sum = 0.0

        cat_max  = float(self.cat_max  or 100)
        exam_max = float(self.exam_max or 100)

        # CAT component
        if self.cat_attendance == 'absent':
            # Absent = 0 — counts as a completed component with score 0
            scores.append(0.0)
            # raw_sum stays 0 for this component
        elif self.cat_mark is not None:
            cat = float(self.cat_mark)
            raw_sum += cat
            scores.append(round(cat / cat_max * 100, 2) if cat_max > 0 else 0)

        # Integrated component (optional)
        if self.integrated_mark is not None and self.integrated_max:
            integ = float(self.integrated_mark)
            imax  = float(self.integrated_max)
            raw_sum += integ
            scores.append(round(integ / imax * 100, 2) if imax > 0 else 0)

        # Exam component
        if self.exam_attendance == 'absent':
            scores.append(0.0)
        elif self.exam_mark is not None:
            exam = float(self.exam_mark)
            raw_sum += exam
            scores.append(round(exam / exam_max * 100, 2) if exam_max > 0 else 0)

        self.total_mark   = round(raw_sum, 2)
        self.total_on_100 = round(sum(scores) / len(scores), 2) if scores else None



class Assessment(models.Model):
    STATUS_DRAFT     = 'draft'
    STATUS_OPEN      = 'open'
    STATUS_CLOSED    = 'closed'
    STATUS_PUBLISHED = 'published'
    STATUS_CHOICES = [
        (STATUS_DRAFT,     'Draft'),
        (STATUS_OPEN,      'Open'),
        (STATUS_CLOSED,    'Closed'),
        (STATUS_PUBLISHED, 'Published'),
    ]

    class_def       = models.ForeignKey(ClassDefinition, on_delete=models.PROTECT, related_name='assessments')
    name            = models.CharField(max_length=100)
    subject         = models.CharField(max_length=100, blank=True)
    subject_ref     = models.ForeignKey('Subject', null=True, blank=True, on_delete=models.SET_NULL, related_name='assessments')
    assessment_date = models.DateField(null=True, blank=True)
    max_mark        = models.PositiveSmallIntegerField(default=100)
    status          = models.CharField(max_length=15, choices=STATUS_CHOICES, default=STATUS_DRAFT)
    # For subject assessments: subject teacher submits to class teacher for approval
    submitted_to    = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='assessments_to_review'
    )
    submitted_at    = models.DateTimeField(null=True, blank=True)
    created_by      = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    created_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'assessment'

    def __str__(self):
        return f'{self.class_def} – {self.name}'


class Mark(models.Model):
    APPROVAL_DRAFT     = 'draft'
    APPROVAL_SUBMITTED = 'submitted'
    APPROVAL_APPROVED  = 'approved'
    APPROVAL_PUBLISHED = 'published'
    APPROVAL_CHOICES = [
        (APPROVAL_DRAFT,     'Draft'),
        (APPROVAL_SUBMITTED, 'Submitted'),
        (APPROVAL_APPROVED,  'Approved'),
        (APPROVAL_PUBLISHED, 'Published'),
    ]

    assessment      = models.ForeignKey(Assessment, on_delete=models.PROTECT, related_name='marks')
    student         = models.ForeignKey(Student,    on_delete=models.PROTECT, related_name='marks')
    mark_value      = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    position        = models.PositiveSmallIntegerField(null=True, blank=True)
    entered_by      = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='marks_entered')
    entered_at      = models.DateTimeField(auto_now_add=True)
    last_updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='marks_updated')
    last_updated_at = models.DateTimeField(null=True, blank=True)
    approval_status = models.CharField(max_length=15, choices=APPROVAL_CHOICES, default=APPROVAL_DRAFT)

    class Meta:
        db_table = 'mark'
        unique_together = ('assessment', 'student')

    def __str__(self):
        return f'{self.student} – {self.assessment}: {self.mark_value}'


# ─────────────────────────────────────────────────────────────
# MARK COMPONENTS  (for Mode B — component marks)
# ─────────────────────────────────────────────────────────────
class MarkComponent(models.Model):
    """
    A single component of a student's mark in a subject.
    Example: CAT 28/40, Exam 55/80, Assignment 18/30
    The sum of all components = final mark_value on Mark.
    """
    mark        = models.ForeignKey(Mark, on_delete=models.CASCADE, related_name='components')
    component   = models.CharField(max_length=100)   # e.g. "CAT", "Exam", "Assignment"
    score       = models.DecimalField(max_digits=6, decimal_places=2)
    out_of      = models.DecimalField(max_digits=6, decimal_places=2)
    entered_by  = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    entered_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'mark_component'

    def __str__(self):
        return f'{self.mark.student} – {self.component}: {self.score}/{self.out_of}'

# -------------------------------------------------------------
# REPORT TOKEN  (public link for parent to view report card)
# -------------------------------------------------------------
class ReportToken(models.Model):
    """
    A secure token that lets a parent open a student's report card
    without logging in. Generated when SMS is sent.
    """
    token       = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    student     = models.ForeignKey('Student',         on_delete=models.CASCADE, related_name='report_tokens')
    class_def   = models.ForeignKey('ClassDefinition', on_delete=models.CASCADE)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'report_token'
        unique_together = ('student', 'class_def')

    def __str__(self):
        return f'Report token: {self.student} / {self.class_def}'

    @classmethod
    def get_or_create_for(cls, student_id, class_id):
        obj, _ = cls.objects.get_or_create(
            student_id=student_id,
            class_def_id=class_id,
        )
        return obj