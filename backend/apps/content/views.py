from rest_framework import viewsets, serializers
from rest_framework.permissions import AllowAny
from apps.users.permissions import IsAdminOrDOS
from .models import ContentItem, GalleryImage


class ContentItemSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.full_name', read_only=True)

    class Meta:
        model  = ContentItem
        fields = [
            'id', 'type', 'title', 'body', 'category',
            'cover_image_url', 'author_name', 'is_urgent',
            'status', 'publish_date', 'expiry_date', 'created_at',
        ]
        read_only_fields = ['created_at']


class GalleryImageSerializer(serializers.ModelSerializer):
    added_by_name = serializers.CharField(source='added_by.full_name', read_only=True)

    class Meta:
        model  = GalleryImage
        fields = ['id', 'title', 'url', 'category', 'caption', 'added_by_name', 'created_at']
        read_only_fields = ['created_at']


# ── Public endpoints (no auth) ────────────────────────────────
class PublicContentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class   = ContentItemSerializer
    permission_classes = [AllowAny]
    filterset_fields   = ['type', 'is_urgent']

    def get_queryset(self):
        return ContentItem.objects.filter(status=ContentItem.STATUS_PUBLISHED)


class PublicGalleryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class   = GalleryImageSerializer
    permission_classes = [AllowAny]
    filterset_fields   = ['category']
    queryset           = GalleryImage.objects.all()


# ── Admin endpoints (authenticated) ──────────────────────────
class AdminContentViewSet(viewsets.ModelViewSet):
    serializer_class   = ContentItemSerializer
    permission_classes = [IsAdminOrDOS]
    filterset_fields   = ['type', 'status', 'is_urgent']

    def get_queryset(self):
        return ContentItem.objects.all()

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class AdminGalleryViewSet(viewsets.ModelViewSet):
    serializer_class   = GalleryImageSerializer
    permission_classes = [IsAdminOrDOS]
    filterset_fields   = ['category']
    queryset           = GalleryImage.objects.all()

    def perform_create(self, serializer):
        serializer.save(added_by=self.request.user)
