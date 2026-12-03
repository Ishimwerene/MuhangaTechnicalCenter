"""
Business logic layer — keeps views thin.
"""
from django.db import transaction
from django.utils import timezone
from .models import (
    AcademicYear, ClassDefinition, ClassCopyLog,
    Enrolment, PromotionLog, PromotionLogEntry, Mark,
)


# ─────────────────────────────────────────────────────────────
# ID GENERATION
# ─────────────────────────────────────────────────────────────

def generate_student_number() -> str:
    """
    Generate a unique student number in the format:  26MTC001
    - '26'  = last two digits of the current year
    - 'MTC' = school code
    - '001' = 3-digit sequential counter (resets each year)

    Examples: 26MTC001, 26MTC002 … 26MTC999, 27MTC001 …
    If the counter exceeds 999 it expands: 26MTC1000
    """
    from .models import Student

    year_prefix = timezone.now().strftime('%y')   # '26' for 2026
    prefix      = f'{year_prefix}MTC'

    # Find the highest existing number with this year prefix
    last = (
        Student.objects
        .filter(student_number__startswith=prefix)
        .order_by('-student_number')
        .first()
    )

    if last:
        try:
            seq = int(last.student_number[len(prefix):]) + 1
        except (ValueError, IndexError):
            seq = 1
    else:
        seq = 1

    candidate = f'{prefix}{seq:03d}'

    # Guarantee uniqueness (handle race conditions)
    while Student.objects.filter(student_number=candidate).exists():
        seq += 1
        candidate = f'{prefix}{seq:03d}'

    return candidate


def generate_employee_number() -> str:
    """
    Generate a unique employee number in the format:  MTC-EMP001
    - 'MTC-EMP' = fixed prefix
    - '001'     = 3-digit global sequential counter

    Examples: MTC-EMP001, MTC-EMP002 … MTC-EMP999, MTC-EMP1000
    """
    from .models import TeacherProfile

    prefix = 'MTC-EMP'

    last = (
        TeacherProfile.objects
        .filter(employee_number__startswith=prefix)
        .order_by('-employee_number')
        .first()
    )

    if last:
        try:
            seq = int(last.employee_number[len(prefix):]) + 1
        except (ValueError, IndexError):
            seq = 1
    else:
        seq = 1

    candidate = f'{prefix}{seq:03d}'

    while TeacherProfile.objects.filter(employee_number=candidate).exists():
        seq += 1
        candidate = f'{prefix}{seq:03d}'

    return candidate



def close_academic_year(year: AcademicYear, closed_by, closing_remarks: str = '') -> AcademicYear:
    """
    Mark an academic year as closed. Raises ValueError if it is already closed.
    """
    if year.status == AcademicYear.STATUS_CLOSED:
        raise ValueError(f'Academic year "{year.label}" is already closed.')
    year.status          = AcademicYear.STATUS_CLOSED
    year.close_date      = timezone.now()
    year.closed_by       = closed_by
    year.closing_remarks = closing_remarks
    year.save(update_fields=['status', 'close_date', 'closed_by', 'closing_remarks'])
    return year


def copy_classes_to_year(source_year: AcademicYear, destination_year: AcademicYear, copied_by) -> ClassCopyLog:
    """
    Copy all ClassDefinition records from source_year into destination_year.
    Does NOT copy teacher assignments or student enrolments.
    """
    source_classes = ClassDefinition.objects.filter(academic_year=source_year, is_active=True)
    copied_labels  = []

    with transaction.atomic():
        for cls in source_classes:
            new_cls, created = ClassDefinition.objects.get_or_create(
                academic_year=destination_year,
                programme=cls.programme,
                level=cls.level,
                stream=cls.stream,
                defaults={'is_active': True},
            )
            if created:
                copied_labels.append(str(new_cls))

        log = ClassCopyLog.objects.create(
            source_year=source_year,
            destination_year=destination_year,
            copied_by=copied_by,
            classes_copied=len(copied_labels),
            copy_summary=copied_labels,
        )
    return log


@transaction.atomic
def promote_students(data: dict, promoted_by) -> PromotionLog:
    """
    Execute a student promotion batch.
    data keys: source_year_id, destination_year_id, source_programme_id,
               source_level_id, destination_level_id, notes, entries[]
    Each entry: student_id, source_enrolment_id, destination_class_id,
                included, exclusion_reason
    """
    from .models import AcademicYear, Programme, Level, Student, ClassDefinition

    source_year       = AcademicYear.objects.get(pk=data['source_year_id'])
    destination_year  = AcademicYear.objects.get(pk=data['destination_year_id'])
    source_programme  = Programme.objects.get(pk=data['source_programme_id'])
    source_level      = Level.objects.get(pk=data['source_level_id'])
    destination_level = Level.objects.get(pk=data['destination_level_id'])

    if destination_year.status != AcademicYear.STATUS_OPEN:
        raise ValueError('Destination academic year must be open.')

    promotion_log = PromotionLog.objects.create(
        source_year=source_year,
        destination_year=destination_year,
        source_programme=source_programme,
        source_level=source_level,
        destination_level=destination_level,
        promoted_by=promoted_by,
        notes=data.get('notes', ''),
    )

    for entry_data in data['entries']:
        student           = Student.objects.get(pk=entry_data['student_id'])
        source_enrolment  = Enrolment.objects.get(pk=entry_data['source_enrolment_id'])
        destination_class = ClassDefinition.objects.get(pk=entry_data['destination_class_id'])
        included          = entry_data.get('included', True)

        dest_enrolment = None
        if included:
            # Mark old enrolment as promoted
            source_enrolment.status = Enrolment.STATUS_PROMOTED
            source_enrolment.save(update_fields=['status'])

            # Create new enrolment in the destination year
            dest_enrolment = Enrolment.objects.create(
                student=student,
                class_def=destination_class,
                enrolment_date=timezone.now().date(),
                status=Enrolment.STATUS_ACTIVE,
                promoted_from=source_enrolment,
                promotion_batch=promotion_log,
                enrolled_by=promoted_by,
            )

        PromotionLogEntry.objects.create(
            promotion_log=promotion_log,
            student=student,
            source_enrolment=source_enrolment,
            destination_enrolment=dest_enrolment,
            destination_class=destination_class,
            included=included,
            exclusion_reason=entry_data.get('exclusion_reason', ''),
        )

    return promotion_log


def calculate_positions(assessment_id: int):
    """
    Re-calculate and save class positions for all marks in an assessment.
    Uses competition ranking: tied marks get the same position.
    """
    marks = list(
        Mark.objects.filter(assessment_id=assessment_id, mark_value__isnull=False)
        .order_by('-mark_value')
    )
    position = 1
    for i, mark in enumerate(marks):
        if i > 0 and mark.mark_value < marks[i - 1].mark_value:
            position = i + 1
        mark.position = position

    Mark.objects.bulk_update(marks, ['position'])


def get_students_eligible_for_promotion(source_year_id, programme_id, level_id):
    """
    Return enrolments eligible for promotion: active enrolments in
    the given year / programme / level, with the student's latest mark totals.
    """
    enrolments = (
        Enrolment.objects
        .filter(
            class_def__academic_year_id=source_year_id,
            class_def__programme_id=programme_id,
            class_def__level_id=level_id,
            status=Enrolment.STATUS_ACTIVE,
        )
        .select_related('student', 'class_def', 'class_def__level', 'class_def__programme')
    )

    result = []
    for enrolment in enrolments:
        # Get the latest published mark for this student in this class
        latest_mark = (
            Mark.objects
            .filter(student=enrolment.student, assessment__class_def=enrolment.class_def)
            .order_by('-entered_at')
            .first()
        )
        result.append({
            'enrolment_id':  enrolment.id,
            'student_id':    enrolment.student.id,
            'student_number': enrolment.student.student_number,
            'student_name':  enrolment.student.full_name,
            'current_class': str(enrolment.class_def),
            'latest_mark':   float(latest_mark.mark_value) if latest_mark and latest_mark.mark_value else None,
            'position':      latest_mark.position if latest_mark else None,
        })

    result.sort(key=lambda x: (x['latest_mark'] or 0), reverse=True)
    return result
