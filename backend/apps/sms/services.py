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


def build_message(template: SMSTemplate, student_name: str, class_name: str,
                  mark: float, position: int) -> str:
    return (
        template.body
        .replace('{STUDENT_NAME}', student_name)
        .replace('{CLASS_NAME}',   class_name)
        .replace('{MARK}',         str(int(mark)))
        .replace('{POSITION}',     str(position))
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
