"""Throwaway SQLite settings — used only for local terminal verification.

Points the project at backend/_scratch.sqlite3 so we can migrate, seed demo
marks and call the report endpoints without touching the production MySQL DB.
"""
from .settings import *   # noqa: F401,F403

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME':   str(BASE_DIR / '_scratch.sqlite3'),
    }
}
