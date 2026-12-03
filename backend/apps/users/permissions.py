from rest_framework.permissions import BasePermission
from .models import User


class IsSystemAdmin(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == User.SYSTEM_ADMIN


class IsAdminOrDOS(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in (
            User.SYSTEM_ADMIN, User.SCHOOL_ADMIN, User.DOS
        )


class IsAdminUser(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in (
            User.SYSTEM_ADMIN, User.SCHOOL_ADMIN
        )


class IsTeacherOrAbove(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated
