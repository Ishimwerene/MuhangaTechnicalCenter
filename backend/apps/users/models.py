from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, username, email, password=None, **extra):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user  = self.model(username=username, email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, username, email, password=None, **extra):
        extra.setdefault('role', User.SYSTEM_ADMIN)
        extra.setdefault('is_staff', True)
        extra.setdefault('is_superuser', True)
        return self.create_user(username, email, password, **extra)


class User(AbstractBaseUser, PermissionsMixin):
    SYSTEM_ADMIN  = 'system_admin'
    SCHOOL_ADMIN  = 'school_admin'
    DOS           = 'dos'
    TEACHER       = 'teacher'

    ROLE_CHOICES = [
        (SYSTEM_ADMIN, 'System Administrator'),
        (SCHOOL_ADMIN, 'School Administrator'),
        (DOS,          'Director of Studies'),
        (TEACHER,      'Teacher'),
    ]

    username    = models.CharField(max_length=100, unique=True)
    email       = models.EmailField(unique=True)
    full_name   = models.CharField(max_length=150, blank=True)
    role        = models.CharField(max_length=20, choices=ROLE_CHOICES, default=TEACHER)
    is_active   = models.BooleanField(default=True)
    is_staff    = models.BooleanField(default=False)
    last_login  = models.DateTimeField(null=True, blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD  = 'username'
    REQUIRED_FIELDS = ['email']

    class Meta:
        db_table = 'user'

    def __str__(self):
        return f'{self.full_name} ({self.role})'

    # Convenience checks
    @property
    def is_admin(self):
        return self.role in (self.SYSTEM_ADMIN, self.SCHOOL_ADMIN)

    @property
    def is_dos(self):
        return self.role == self.DOS

    @property
    def is_teacher(self):
        return self.role == self.TEACHER
