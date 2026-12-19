"""Forgot / reset password: a one-time link, valid for PASSWORD_RESET_TIMEOUT."""
import hashlib
import logging
import threading

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.core.mail import EmailMessage
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode

from .models import User

log = logging.getLogger(__name__)

MAX_EMAILS_PER_HOUR = 3  # per address, so nobody's inbox can be flooded


def _under_limit(email):
    key = "reset-mails:" + hashlib.sha256(email.encode()).hexdigest()
    cache.add(key, 0, 3600)
    try:
        return cache.incr(key) <= MAX_EMAILS_PER_HOUR
    except ValueError:  # expired between add and incr
        return True


def reset_link(user):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    # After "#" so the token never reaches server logs or Referer headers.
    return f"{settings.FRONTEND_URL}/reset-password#uid={uid}&token={token}"


def _send(message):
    try:
        message.send()
    except Exception:
        log.exception("Password reset email could not be sent")


def in_background(fn, *args):
    threading.Thread(target=fn, args=args, daemon=True).start()


def request_reset(email):
    """Email a link if the account exists. Says nothing either way, and takes the same time."""
    email = email.lower()
    if not _under_limit(email):
        return
    user = User.objects.filter(email=email, is_active=True).first()
    if not user:
        return
    minutes = settings.PASSWORD_RESET_TIMEOUT // 60
    in_background(_send, EmailMessage(
        subject="Reset your MooMaMaew password",
        body=(f"Hi {user.name or 'there'},\n\n"
              f"Open this link to choose a new password. It works once, for {minutes} minutes:\n\n"
              f"{reset_link(user)}\n\n"
              "If you didn't ask for this, ignore this email and your password stays the same.\n\n"
              "MooMaMaew"),
        to=[user.email],
    ))


def user_for(uid, token):
    """The account a link belongs to, or None if it is wrong, used or expired."""
    try:
        user = User.objects.filter(pk=int(force_str(urlsafe_base64_decode(uid))), is_active=True).first()
    except (TypeError, ValueError, OverflowError):
        return None
    return user if user and default_token_generator.check_token(user, token) else None
