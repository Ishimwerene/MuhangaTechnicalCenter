from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import serializers as drf_serializers

from apps.users.permissions import IsAdminOrDOS, IsTeacherOrAbove
from .models import SMSTemplate, SMSLog
from .services import build_sms_preview, send_sms_batch


class SMSTemplateSerializer(drf_serializers.ModelSerializer):
    class Meta:
        model  = SMSTemplate
        fields = ['id', 'language', 'version', 'body', 'is_active', 'created_at']


class SMSLogSerializer(drf_serializers.ModelSerializer):
    student_name  = drf_serializers.CharField(source='student.full_name',  read_only=True)
    guardian_name = drf_serializers.CharField(source='guardian.full_name', read_only=True)

    class Meta:
        model  = SMSLog
        fields = [
            'id', 'assessment', 'student_name', 'guardian_name',
            'phone_number', 'send_batch_ref', 'status',
            'sent_at', 'delivered_at', 'created_at',
        ]


class SMSTemplateViewSet(viewsets.ModelViewSet):
    queryset           = SMSTemplate.objects.all()
    serializer_class   = SMSTemplateSerializer
    permission_classes = [IsAdminOrDOS]


class SMSLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class   = SMSLogSerializer
    pagination_class   = None   # return all logs — frontend paginates
    permission_classes = [IsTeacherOrAbove]
    filterset_fields   = ['assessment', 'status', 'send_batch_ref']

    def get_queryset(self):
        qs   = SMSLog.objects.select_related('student', 'guardian').all()
        user = self.request.user
        # Teachers only see SMS they sent
        if user.is_teacher:
            qs = qs.filter(sent_by=user)
        return qs

    @action(detail=False, methods=['get'], url_path='preview')
    def preview(self, request):
        """Preview messages before sending — no SMS is dispatched."""
        assessment_id = request.query_params.get('assessment_id')
        if not assessment_id:
            return Response({'detail': 'assessment_id is required.'}, status=400)
        previews = build_sms_preview(assessment_id)
        return Response(previews)

    @action(detail=False, methods=['post'], url_path='send')
    def send(self, request):
        """Send SMS messages for a published assessment."""
        assessment_id = request.data.get('assessment_id')
        if not assessment_id:
            return Response({'detail': 'assessment_id is required.'}, status=400)
        summary = send_sms_batch(assessment_id, sent_by=request.user)
        return Response(summary, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='retry')
    def retry(self, request, pk=None):
        """Retry a single failed SMS."""
        from apps.sms.services import send_single_sms, build_message, _get_active_template

        log = self.get_object()
        if log.status not in (SMSLog.STATUS_FAILED,):
            return Response({'detail': 'Only failed messages can be retried.'}, status=400)

        template = _get_active_template()
        mark_obj = log.assessment.marks.filter(student=log.student).first()
        if not mark_obj:
            return Response({'detail': 'No mark found for this student.'}, status=400)

        message = build_message(
            template,
            student_name=log.student.full_name,
            class_name=str(log.assessment.class_def),
            mark=float(mark_obj.mark_value),
            position=mark_obj.position or 0,
        )

        result = send_single_sms(log.phone_number, message)

        if result['success']:
            log.status          = SMSLog.STATUS_RETRIED
            log.provider_msg_id = result['provider_msg_id']
            from django.utils import timezone
            log.sent_at         = timezone.now()
        else:
            log.status = SMSLog.STATUS_FAILED
        log.save()
        return Response(SMSLogSerializer(log).data)
