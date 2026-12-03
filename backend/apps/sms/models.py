from django.db import models
from django.conf import settings


class SMSTemplate(models.Model):
    language   = models.CharField(max_length=20, default='rw')
    version    = models.CharField(max_length=10)
    body       = models.TextField()
    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sms_template'

    def __str__(self):
        return f'Template v{self.version} ({self.language})'


class SMSLog(models.Model):
    STATUS_PENDING   = 'pending'
    STATUS_SENT      = 'sent'
    STATUS_DELIVERED = 'delivered'
    STATUS_FAILED    = 'failed'
    STATUS_RETRIED   = 'retried'
    STATUS_CHOICES = [
        (STATUS_PENDING,   'Pending'),
        (STATUS_SENT,      'Sent'),
        (STATUS_DELIVERED, 'Delivered'),
        (STATUS_FAILED,    'Failed'),
        (STATUS_RETRIED,   'Retried'),
    ]

    assessment      = models.ForeignKey('academic.Assessment',    on_delete=models.PROTECT, related_name='sms_logs')
    student         = models.ForeignKey('academic.Student',       on_delete=models.PROTECT, related_name='sms_logs')
    guardian        = models.ForeignKey('academic.ParentGuardian', on_delete=models.PROTECT, related_name='sms_logs')
    template        = models.ForeignKey(SMSTemplate,              on_delete=models.PROTECT)
    message_text    = models.TextField()
    phone_number    = models.CharField(max_length=20)
    send_batch_ref  = models.CharField(max_length=64)      # unique per send batch
    provider_msg_id = models.CharField(max_length=128, blank=True)
    status          = models.CharField(max_length=15, choices=STATUS_CHOICES, default=STATUS_PENDING)
    sent_at         = models.DateTimeField(null=True, blank=True)
    delivered_at    = models.DateTimeField(null=True, blank=True)
    sent_by         = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    created_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sms_log'
        ordering = ['-created_at']

    def __str__(self):
        return f'SMS to {self.phone_number} ({self.status})'
