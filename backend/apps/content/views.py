from rest_framework import viewsets, serializers
from rest_framework.permissions import AllowAny
from apps.users.permissions import IsAdminOrDOS
from .models import ContentItem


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


class PublicContentViewSet(viewsets.ReadOnlyModelViewSet):
    """Public endpoint — no authentication required."""
    serializer_class   = ContentItemSerializer
    permission_classes = [AllowAny]
    filterset_fields   = ['type', 'is_urgent']

    def get_queryset(self):
        return ContentItem.objects.filter(status=ContentItem.STATUS_PUBLISHED)


class AdminContentViewSet(viewsets.ModelViewSet):
    """Staff endpoint — create, edit, publish."""
    serializer_class   = ContentItemSerializer
    permission_classes = [IsAdminOrDOS]
    filterset_fields   = ['type', 'status', 'is_urgent']

    def get_queryset(self):
        return ContentItem.objects.all()

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)
