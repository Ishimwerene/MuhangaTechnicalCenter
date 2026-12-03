from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path('admin/', admin.site.urls),

    # Auth
    path('api/auth/login/',   TokenObtainPairView.as_view(),  name='token_obtain_pair'),
    path('api/auth/refresh/', TokenRefreshView.as_view(),     name='token_refresh'),

    # App routers
    path('api/users/',    include('apps.users.urls')),
    path('api/academic/', include('apps.academic.urls')),
    path('api/content/',  include('apps.content.urls')),
    path('api/sms/',      include('apps.sms.urls')),

    # API schema & docs
    path('api/schema/',        SpectacularAPIView.as_view(),        name='schema'),
    path('api/docs/',          SpectacularSwaggerView.as_view(),   name='swagger-ui'),
]
