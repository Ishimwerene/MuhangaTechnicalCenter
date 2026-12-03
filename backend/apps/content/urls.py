from rest_framework.routers import DefaultRouter
from .views import (
    PublicContentViewSet, AdminContentViewSet,
    PublicGalleryViewSet, AdminGalleryViewSet,
)

router = DefaultRouter()
router.register('public',   PublicContentViewSet, basename='public-content')
router.register('manage',   AdminContentViewSet,  basename='admin-content')
router.register('gallery',  AdminGalleryViewSet,  basename='gallery')
router.register('public-gallery', PublicGalleryViewSet, basename='public-gallery')

urlpatterns = router.urls
