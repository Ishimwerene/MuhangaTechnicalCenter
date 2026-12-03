from rest_framework.routers import DefaultRouter
from .views import SMSTemplateViewSet, SMSLogViewSet

router = DefaultRouter()
router.register('templates', SMSTemplateViewSet, basename='sms-template')
router.register('logs',      SMSLogViewSet,      basename='sms-log')

urlpatterns = router.urls
