"""
SMS sending service — uses httpsms.com API.

API docs: https://docs.httpsms.com/
Endpoint: POST https://api.httpsms.com/v1/messages/send
Auth:     x-api-key header
Body:     { from, to, content }
"""
import uuid
import requests
from django.conf import settings
from django.utils import timezone
from .models import SMSTemplate, SMSLog


def _get_active_template() -> SMSTemplate:
    return SMSTemplate.objects.filter(is_active=True).order_by('-created_at').first()


def _get_report_link(student_id: int, class_id: int) -> str:
    """Generate a public report card link for a student."""
    from apps.academic.models import ReportToken
    site_url = getattr(settings, 'SITE_URL', 'https://mtc-site.com').rstrip('/')
    token_obj = ReportToken.get_or_create_for(student_id, class_id)
    return f'{site_url}/report/{token_obj.token}'


def build_message(template: SMSTemplate, student_name: str, class_name: str,
                  mark: float, position: int, report_link: str = '') -> str:
    # Format mark: show one decimal if not a whole number (e.g. 85.6%), else integer (e.g. 90%)
    mark_str = f'{mark:.1f}' if mark != int(mark) else str(int(mark))
    return (
        template.body
        .replace('{STUDENT_NAME}', student_name)
        .replace('{CLASS_NAME}',   class_name)
        .replace('{MARK}',         mark_str)
        .replace('{POSITION}',     str(position))
        .replace('{REPORT_LINK}',  report_link)
        .replace('{SCHOOL_PHONE}', getattr(settings, 'SCHOOL_PHONE', ''))
        .replace('{SCHOOL_EMAIL}', getattr(settings, 'SCHOOL_EMAIL', ''))
    )


def send_single_sms(to: str, content: str) -> dict:
    """
    Send one SMS via httpsms API.
    Returns dict with keys: success (bool), provider_msg_id, error
    """
    api_key    = getattr(settings, 'SMS_PROVIDER_API_KEY', '')
    sender     = getattr(settings, 'SMS_SENDER_ID', '')  # your phone number e.g. +250789609475
    url        = 'https://api.httpsms.com/v1/messages/send'

    if not api_key or not sender:
        return {'success': False, 'provider_msg_id': '', 'error': 'SMS_PROVIDER_API_KEY or SMS_SENDER_ID not configured.'}

    # Normalise recipient number to international format
    to_clean = to.strip().replace(' ', '')
    if not to_clean.startswith('+'):
        to_clean = '+' + to_clean

    try:
        response = requests.post(
            url,
            json={
                'from':    sender,
                'to':      to_clean,
                'content': content,
            },
            headers={
                'x-api-key':    api_key,
                'Accept':       'application/json',
                'Content-Type': 'application/json',
            },
            timeout=15,
        )
        response.raise_for_status()
        data        = response.json()
        msg_id      = data.get('data', {}).get('id', '')
        return {'success': True, 'provider_msg_id': msg_id, 'error': ''}

    except requests.exceptions.HTTPError as e:
        try:
            err_body = e.response.json()
            err_msg  = err_body.get('message', str(e))
        except Exception:
            err_msg = str(e)
        return {'success': False, 'provider_msg_id': '', 'error': err_msg}

    except Exception as e:
        return {'success': False, 'provider_msg_id': '', 'error': str(e)}


def build_sms_preview(assessment_id: int):
    """
    Return preview list (no actual sending).
    """
    from apps.academic.models import Assessment, Mark, StudentGuardian

    assessment = Assessment.objects.select_related('class_def').get(pk=assessment_id)
    template   = _get_active_template()
    if not template:
        return []

    marks    = Mark.objects.filter(assessment=assessment, mark_value__isnull=False).select_related('student')
    previews = []

    for mark in marks:
        guardian_links = StudentGuardian.objects.filter(
            student=mark.student
        ).select_related('guardian')

        for link in guardian_links:
            guardian = link.guardian
            if not guardian.phone:
                continue
            message = build_message(
                template,
                student_name=mark.student.full_name,
                class_name=str(assessment.class_def),
                mark=float(mark.mark_value),
                position=mark.position or 0,
            )
            phone = guardian.phone.strip().replace(' ', '')
            previews.append({
                'student_id':    mark.student.id,
                'student_name':  mark.student.full_name,
                'guardian_name': guardian.full_name,
                'phone':         phone[:7] + '****',   # masked for preview
                'is_primary':    link.is_primary_contact,
                'message':       message,
            })
    return previews


def send_sms_batch(assessment_id: int, sent_by) -> dict:
    """
    Send SMS to ALL guardians with published marks for this assessment.
    Returns summary: { batch_ref, sent, failed, skipped, total }
    """
    from apps.academic.models import Assessment, Mark, StudentGuardian

    assessment = Assessment.objects.select_related('class_def').get(pk=assessment_id)
    template   = _get_active_template()

    if not template:
        return {'batch_ref': '', 'sent': 0, 'failed': 0, 'skipped': 0,
                'total': 0, 'error': 'No active SMS template found.'}

    batch_ref    = str(uuid.uuid4())
    sent_count   = 0
    failed_count = 0
    skipped      = 0

    marks = Mark.objects.filter(
        assessment=assessment,
        mark_value__isnull=False,
    ).select_related('student')

    for mark in marks:
        guardian_links = StudentGuardian.objects.filter(
            student=mark.student
        ).select_related('guardian')

        # Send to primary guardian only (or first if no primary)
        primary = guardian_links.filter(is_primary_contact=True).first() \
                  or guardian_links.first()

        if not primary or not primary.guardian.phone:
            skipped += 1
            continue

        guardian = primary.guardian

        # Skip duplicates
        if SMSLog.objects.filter(
            assessment=assessment,
            student=mark.student,
            guardian=guardian,
            status__in=[SMSLog.STATUS_SENT, SMSLog.STATUS_DELIVERED],
        ).exists():
            skipped += 1
            continue

        message = build_message(
            template,
            student_name=mark.student.full_name,
            class_name=str(assessment.class_def),
            mark=float(mark.mark_value),
            position=mark.position or 0,
        )

        log = SMSLog.objects.create(
            assessment=assessment,
            student=mark.student,
            guardian=guardian,
            template=template,
            message_text=message,
            phone_number=guardian.phone,
            send_batch_ref=batch_ref,
            sent_by=sent_by,
        )

        result = send_single_sms(guardian.phone, message)

        if result['success']:
            log.status          = SMSLog.STATUS_SENT
            log.provider_msg_id = result['provider_msg_id']
            log.sent_at         = timezone.now()
            sent_count += 1
        else:
            log.status = SMSLog.STATUS_FAILED
            failed_count += 1

        log.save()

    return {
        'batch_ref': batch_ref,
        'sent':      sent_count,
        'failed':    failed_count,
        'skipped':   skipped,
        'total':     sent_count + failed_count,
    }


def send_class_total_sms(class_id: int, student_ids: list, sent_by, force: bool = False) -> dict:
    """
    Send SMS to students based on their grand total from all subjects.
    Message includes total marks and position in class.
    """
    from apps.academic.models import Student, StudentGuardian, SubjectMarkRecord, SubjectAssignment
    from django.db.models import Sum

    template = _get_active_template()
    if not template:
        return {'batch_ref': '', 'sent': 0, 'failed': 0, 'skipped': 0,
                'error': 'No active SMS template found.'}

    # Build class totals and rankings
    all_enrolments = __import__('apps.academic.models', fromlist=['Enrolment']).Enrolment
    from apps.academic.models import Enrolment
    enrolments = Enrolment.objects.filter(
        class_def_id=class_id, status='active'
    ).select_related('student', 'class_def')

    class_label = str(enrolments.first().class_def) if enrolments.exists() else f'Class {class_id}'

    # class_max = sum of per-subject average maxes (mean of cat_max + exam_max per subject)
    # This is the same denominator used by the class-totals endpoint and report card.
    assignments = list(SubjectAssignment.objects.filter(class_def_id=class_id))
    class_max = sum(
        (float(a.cat_max or 0) + float(a.exam_max or 0)) / 2
        for a in assignments
    ) if assignments else 0

    # Calculate annual totals for ranking — same raw-average rule as the report card:
    # per subject, average the term averages of the entered marks, then sum over subjects.
    submitted_statuses = ['cat_submitted', 'exam_draft', 'exam_submitted', 'approved', 'published']
    per_student = {}   # student_id -> {assignment_id: {term_number: raw_avg}}
    for r in SubjectMarkRecord.objects.filter(
        subject_assignment__class_def_id=class_id,
        status__in=submitted_statuses,
    ).select_related('term'):
        comps = []
        if r.cat_attendance == 'absent':
            comps.append(0.0)
        elif r.cat_mark is not None:
            comps.append(float(r.cat_mark))
        if r.integrated_mark is not None and r.integrated_max:
            comps.append(float(r.integrated_mark))
        if r.exam_attendance == 'absent':
            comps.append(0.0)
        elif r.exam_mark is not None:
            comps.append(float(r.exam_mark))
        if not comps:
            continue
        avg = round(sum(comps) / len(comps), 2)
        tn = r.term.number if r.term else 1
        per_student.setdefault(r.student_id, {}).setdefault(r.subject_assignment_id, {})[tn] = avg

    all_totals = []
    for e in enrolments:
        subj_avgs = per_student.get(e.student_id, {})
        total = round(sum(
            sum(term_avgs.values()) / len(term_avgs)
            for term_avgs in subj_avgs.values()
        ), 2) if subj_avgs else 0.0
        pct = round(total / class_max * 100, 1) if class_max > 0 else 0.0
        all_totals.append((e.student, total, pct))

    # Sort and rank by total (raw sum)
    all_totals.sort(key=lambda x: x[1], reverse=True)
    rank_map = {}   # student_id -> (total, percentage, position)
    position = 1
    for i, (student, total, pct) in enumerate(all_totals):
        if i > 0 and total < all_totals[i-1][1]:
            position = i + 1
        rank_map[student.id] = (total, pct, position)

    batch_ref  = str(uuid.uuid4())
    sent_count = failed_count = skipped = 0

    for student_id in student_ids:
        student = Student.objects.filter(pk=student_id).first()
        if not student:
            skipped += 1
            continue

        total, pct, pos = rank_map.get(student_id, (0, 0.0, 0))
        if total == 0:
            skipped += 1
            continue

        guardian_link = StudentGuardian.objects.filter(
            student_id=student_id, is_primary_contact=True
        ).select_related('guardian').first() or \
            StudentGuardian.objects.filter(student_id=student_id).select_related('guardian').first()

        if not guardian_link or not guardian_link.guardian.phone:
            skipped += 1
            continue

        guardian = guardian_link.guardian

        # Duplicate check
        if not force and SMSLog.objects.filter(
            student_id=student_id,
            phone_number=guardian.phone,
            send_batch_ref__startswith='CLASS_TOTAL_',
            status__in=[SMSLog.STATUS_SENT, SMSLog.STATUS_DELIVERED],
        ).exists():
            skipped += 1
            continue

        message = build_message(
            template,
            student_name=student.full_name,
            class_name=class_label,
            mark=pct,       # percentage, e.g. 85.6 — not the raw sum
            position=pos,
            report_link=_get_report_link(student_id, class_id),
        )

        # Find or create a summary assessment for this class
        from apps.academic.models import Assessment, ClassDefinition
        class_def = ClassDefinition.objects.get(pk=class_id)
        summary_assessment, _ = Assessment.objects.get_or_create(
            class_def=class_def,
            name=f'{class_def} — Class Total Summary',
            defaults={'max_mark': 0, 'status': 'published', 'created_by': sent_by},
        )

        log = SMSLog.objects.create(
            assessment=summary_assessment,
            student_id=student_id,
            guardian=guardian,
            template=template,
            message_text=message,
            phone_number=guardian.phone,
            send_batch_ref=f'CLASS_TOTAL_{batch_ref[:8]}',
            sent_by=sent_by,
        )

        result = send_single_sms(guardian.phone, message)
        if result['success']:
            log.status = SMSLog.STATUS_SENT
            log.provider_msg_id = result['provider_msg_id']
            log.sent_at = timezone.now()
            sent_count += 1
        else:
            log.status       = SMSLog.STATUS_FAILED
            log.provider_err = result.get('error', '')   # keep error for log inspection
            failed_count += 1
        log.save()

    return {
        'batch_ref': batch_ref,
        'sent':      sent_count,
        'failed':    failed_count,
        'skipped':   skipped,
        'total':     sent_count + failed_count,
    }


def send_sms_to_students(assessment_id: int, student_ids: list, sent_by, force: bool = False) -> dict:
    """
    Send SMS to specific students (selected by admin).
    force=True allows resending even if already sent.
    """
    from apps.academic.models import Assessment, Mark, StudentGuardian

    assessment = Assessment.objects.select_related('class_def').get(pk=assessment_id)
    template   = _get_active_template()

    if not template:
        return {'batch_ref': '', 'sent': 0, 'failed': 0, 'skipped': len(student_ids),
                'error': 'No active SMS template found.'}

    batch_ref    = str(uuid.uuid4())
    sent_count   = 0
    failed_count = 0
    skipped      = 0

    for student_id in student_ids:
        mark = Mark.objects.filter(
            assessment=assessment,
            student_id=student_id,
            mark_value__isnull=False,
        ).first()

        if not mark:
            skipped += 1
            continue

        guardian_links = StudentGuardian.objects.filter(
            student_id=student_id
        ).select_related('guardian')

        primary = guardian_links.filter(is_primary_contact=True).first() \
                  or guardian_links.first()

        if not primary or not primary.guardian.phone:
            skipped += 1
            continue

        guardian = primary.guardian

        # Skip duplicates unless force resend
        if not force and SMSLog.objects.filter(
            assessment=assessment,
            student_id=student_id,
            guardian=guardian,
            status__in=[SMSLog.STATUS_SENT, SMSLog.STATUS_DELIVERED],
        ).exists():
            skipped += 1
            continue

        message = build_message(
            template,
            student_name=mark.student.full_name,
            class_name=str(assessment.class_def),
            mark=float(mark.mark_value),
            position=mark.position or 0,
        )

        log = SMSLog.objects.create(
            assessment=assessment,
            student_id=student_id,
            guardian=guardian,
            template=template,
            message_text=message,
            phone_number=guardian.phone,
            send_batch_ref=batch_ref,
            sent_by=sent_by,
        )

        result = send_single_sms(guardian.phone, message)

        if result['success']:
            log.status          = SMSLog.STATUS_SENT
            log.provider_msg_id = result['provider_msg_id']
            log.sent_at         = timezone.now()
            sent_count += 1
        else:
            log.status = SMSLog.STATUS_FAILED
            failed_count += 1

        log.save()

    return {
        'batch_ref': batch_ref,
        'sent':      sent_count,
        'failed':    failed_count,
        'skipped':   skipped,
        'total':     sent_count + failed_count,
    }
