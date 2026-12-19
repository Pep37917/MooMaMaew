"""
Django settings for the MooMaMaew API.

Every value that differs between machines comes from the environment, so the
same file runs locally, on staging and in production. See .env.example.
"""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def env_bool(name, default=False):
    return os.environ.get(name, str(default)).lower() in {"1", "true", "yes", "on"}


def env_list(name, default=""):
    return [v.strip() for v in os.environ.get(name, default).split(",") if v.strip()]


DEBUG = env_bool("DJANGO_DEBUG", True)

# Local dev gets a throwaway key; anywhere with DEBUG off must set a real one.
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY") or (
    "dev-only-insecure-key-do-not-use-in-production" if DEBUG else None
)
if not SECRET_KEY:
    raise RuntimeError("DJANGO_SECRET_KEY must be set when DJANGO_DEBUG is off")

ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    # Project apps
    "accounts",
    "content",
    "learning",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# SQLite for local development; set DB_ENGINE=postgresql (plus the DB_* values)
# on staging/production. PostgreSQL needs `pip install "psycopg[binary]"`.
if os.environ.get("DB_ENGINE") == "postgresql":
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": os.environ["DB_NAME"],
            "USER": os.environ["DB_USER"],
            "PASSWORD": os.environ["DB_PASSWORD"],
            "HOST": os.environ.get("DB_HOST", "localhost"),
            "PORT": os.environ.get("DB_PORT", "5432"),
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "Asia/Bangkok"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = Path(os.environ.get("STATIC_ROOT", BASE_DIR / "staticfiles"))

# Uploaded audio. Saved on the server's disk and served by Nginx at /media/ in
# production (Django serves it itself only when DEBUG is on). MEDIA_PUBLIC_URL is
# the absolute address the frontend uses, since it lives on another origin.
MEDIA_URL = "/media/"
MEDIA_ROOT = Path(os.environ.get("MEDIA_ROOT", BASE_DIR / "media"))
MEDIA_PUBLIC_URL = os.environ.get("MEDIA_PUBLIC_URL", "http://localhost:8000/media/")
DATA_UPLOAD_MAX_MEMORY_SIZE = 6 * 1024 * 1024

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ── API ──────────────────────────────────────────────────────────────────────
# The frontend lives on a different origin; allow exactly that origin (doc 1.2).
CORS_ALLOWED_ORIGINS = env_list("CORS_ALLOWED_ORIGINS", "http://localhost:5173")

# Bearer JWTs (doc 2.2): short access token, long refresh token, rotated on use.
JWT_SIGNING_KEY = os.environ.get("JWT_SIGNING_KEY") or SECRET_KEY
JWT_ACCESS_MINUTES = int(os.environ.get("JWT_ACCESS_MINUTES", "15"))
JWT_REFRESH_DAYS = int(os.environ.get("JWT_REFRESH_DAYS", "30"))

# Learning pace — proposals, adjustable without code changes.
LESSON_BATCH_SIZE = int(os.environ.get("LESSON_BATCH_SIZE", "5"))
ALT_REVIEWS_PER_DAY = int(os.environ.get("ALT_REVIEWS_PER_DAY", "10"))

# ── Production hardening (behind Nginx with HTTPS) ───────────────────────────
CSRF_TRUSTED_ORIGINS = env_list("CSRF_TRUSTED_ORIGINS")  # e.g. https://api.moomamaew.com (admin login)
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = env_bool("SECURE_SSL_REDIRECT", True)
    SECURE_REDIRECT_EXEMPT = [r"^api/health$"]  # container health check talks plain HTTP
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = int(os.environ.get("SECURE_HSTS_SECONDS", "31536000"))
    SECURE_HSTS_INCLUDE_SUBDOMAINS = False
    SECURE_CONTENT_TYPE_NOSNIFF = True
    SECURE_REFERRER_POLICY = "same-origin"
    X_FRAME_OPTIONS = "DENY"
    # Shared cache so login rate limits hold across all gunicorn workers.
    CACHES = {"default": {"BACKEND": "django.core.cache.backends.db.DatabaseCache", "LOCATION": "django_cache"}}

NINJA_DEFAULT_THROTTLE_RATES = {"auth": "10/min", "anon": "20/min", "user": "600/min"}
# How many reverse proxies sit in front of gunicorn (1 = Nginx in deploy/). Rate
# limits then key on the address Nginx saw, not on an X-Forwarded-For header the
# client can fake. 0 = trust REMOTE_ADDR only (local dev, no proxy).
NINJA_NUM_PROXIES = int(os.environ.get("NUM_PROXIES", "0"))

# Per-account brute-force guard, on top of the per-IP limit: after this many wrong
# passwords for one email, logins for it are refused until the window passes.
LOGIN_FAILURE_LIMIT = int(os.environ.get("LOGIN_FAILURE_LIMIT", "10"))
LOGIN_FAILURE_WINDOW_SECONDS = int(os.environ.get("LOGIN_FAILURE_WINDOW_SECONDS", "900"))
# A refresh token used again after this many seconds past its rotation is treated
# as stolen: every session of that account is ended. (The grace covers two browser
# tabs refreshing at the same moment.)
REFRESH_REUSE_GRACE_SECONDS = 30

# ── Email (password reset) ───────────────────────────────────────────────────
# Any SMTP provider works; only these values change when the provider does.
# Without EMAIL_HOST, development prints emails to the console and production
# switches the "forgot password" feature off.
EMAIL_SMTP_HOST = os.environ.get("EMAIL_HOST", "")
_email_port = int(os.environ.get("EMAIL_PORT") or 465)
if EMAIL_SMTP_HOST:
    MAILERS = {
        "default": {
            "BACKEND": "django.core.mail.backends.smtp.EmailBackend",
            "OPTIONS": {
                "host": EMAIL_SMTP_HOST,
                "port": _email_port,
                "username": os.environ.get("EMAIL_HOST_USER", ""),
                "password": os.environ.get("EMAIL_HOST_PASSWORD", ""),
                "use_ssl": _email_port == 465,   # 465 = TLS from the start, 587 = STARTTLS
                "use_tls": _email_port == 587,
                "timeout": 15,
            },
        },
    }
else:
    MAILERS = {"default": {"BACKEND": "django.core.mail.backends.console.EmailBackend"}}
DEFAULT_FROM_EMAIL = os.environ.get("DEFAULT_FROM_EMAIL") or "MooMaMaew <no-reply@localhost>"
PASSWORD_RESET_ENABLED = DEBUG or bool(EMAIL_SMTP_HOST)
PASSWORD_RESET_TIMEOUT = 60 * 60  # links work for one hour, once
# Where the web app lives; reset links point there.
FRONTEND_URL = (os.environ.get("FRONTEND_URL") or "http://localhost:5173").rstrip("/")

# ── Google sign-in ───────────────────────────────────────────────────────────
# The OAuth *client ID* (public, no secret needed). Empty = the button is hidden.
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
