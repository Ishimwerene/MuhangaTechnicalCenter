from rest_framework.routers import DefaultRouter
from .views import PublicContentViewSet, AdminContentViewSet

router = DefaultRouter()
router.register('public',  PublicContentViewSet, basename='public-content')
router.register('manage',  AdminContentViewSet,  basename='admin-content')

urlpatterns = router.urls
