"""
SMS sending service. Builds previews and dispatches through the configured provider.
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
        .replace('{SCHOOL_PHONE}', settings.SCHOOL_PHONE)
        .replace('{SCHOOL_EMAIL}', settings.SCHOOL_EMAIL)
    )


def build_sms_preview(assessment_id: int):
    """
    Return a list of preview dicts — one per student/guardian pair —
    WITHOUT sending anything.
    """
    from apps.academic.models import Assessment, Mark, StudentGuardian

    assessment = Assessment.objects.select_related('class_def').get(pk=assessment_id)
    template   = _get_active_template()
    marks      = (
        Mark.objects
        .filter(assessment=assessment, mark_value__isnull=False)
        .select_related('student')
    )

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
                mark=mark.mark_value,
                position=mark.position or 0,
            )
            previews.append({
                'student_id':   mark.student.id,
                'student_name': mark.student.full_name,
                'guardian_name': guardian.full_name,
                'phone':        guardian.phone[:7] + '****',   # masked
                'is_primary':   link.is_primary_contact,
                'message':      message,
            })
    return previews


def send_sms_batch(assessment_id: int, sent_by) -> dict:
    """
    Send SMS messages for all students with published marks in this assessment.
    Returns a summary dict.
    """
    from apps.academic.models import Assessment, Mark, StudentGuardian

    assessment = Assessment.objects.select_related('class_def').get(pk=assessment_id)
    template   = _get_active_template()
    batch_ref  = str(uuid.uuid4())
    marks      = (
        Mark.objects
        .filter(assessment=assessment, mark_value__isnull=False, approval_status='published')
        .select_related('student')
    )

    sent_count    = 0
    failed_count  = 0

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
                mark=mark.mark_value,
                position=mark.position or 0,
            )

            # Check for duplicate: don't re-send if already sent in a previous batch
            if SMSLog.objects.filter(
                assessment=assessment,
                student=mark.student,
                guardian=guardian,
                status__in=[SMSLog.STATUS_SENT, SMSLog.STATUS_DELIVERED],
            ).exists():
                continue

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

            try:
                response = requests.post(
                    settings.SMS_PROVIDER_URL,
                    json={
                        'to':         guardian.phone,
                        'message':    message,
                        'sender_id':  settings.SMS_SENDER_ID,
                    },
                    headers={'Authorization': f'Bearer {settings.SMS_PROVIDER_API_KEY}'},
                    timeout=10,
                )
                response.raise_for_status()
                provider_id = response.json().get('message_id', '')
                log.status          = SMSLog.STATUS_SENT
                log.provider_msg_id = provider_id
                log.sent_at         = timezone.now()
                sent_count += 1
            except Exception as exc:
                log.status = SMSLog.STATUS_FAILED
                failed_count += 1

            log.save()

    return {
        'batch_ref':   batch_ref,
        'sent':        sent_count,
        'failed':      failed_count,
        'total':       sent_count + failed_count,
    }
