from django.db import models
from django.conf import settings


class ContentItem(models.Model):
    TYPE_ANNOUNCEMENT = 'announcement'
    TYPE_NEWS         = 'news'
    TYPE_EVENT        = 'event'
    TYPE_NOTICE       = 'notice'
    TYPE_CHOICES = [
        (TYPE_ANNOUNCEMENT, 'Announcement'),
        (TYPE_NEWS,         'News'),
        (TYPE_EVENT,        'Event'),
        (TYPE_NOTICE,       'Notice'),
    ]

    STATUS_DRAFT       = 'draft'
    STATUS_PUBLISHED   = 'published'
    STATUS_UNPUBLISHED = 'unpublished'
    STATUS_ARCHIVED    = 'archived'
    STATUS_CHOICES = [
        (STATUS_DRAFT,       'Draft'),
        (STATUS_PUBLISHED,   'Published'),
        (STATUS_UNPUBLISHED, 'Unpublished'),
        (STATUS_ARCHIVED,    'Archived'),
    ]

    type            = models.CharField(max_length=20, choices=TYPE_CHOICES)
    title           = models.CharField(max_length=255)
    body            = models.TextField()
    category        = models.CharField(max_length=100, blank=True)
    cover_image_url = models.URLField(blank=True)
    author          = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    is_urgent       = models.BooleanField(default=False)
    status          = models.CharField(max_length=15, choices=STATUS_CHOICES, default=STATUS_DRAFT)
    publish_date    = models.DateTimeField(null=True, blank=True)
    expiry_date     = models.DateTimeField(null=True, blank=True)
    created_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'content_item'
        ordering = ['-publish_date', '-created_at']

    def __str__(self):
        return f'[{self.type}] {self.title}'


class GalleryImage(models.Model):
    title      = models.CharField(max_length=255)
    url        = models.URLField()
    category   = models.CharField(max_length=50, default='Campus')
    caption    = models.CharField(max_length=500, blank=True)
    added_by   = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gallery_image'
        ordering = ['-created_at']

    def __str__(self):
        return self.title
