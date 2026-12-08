"""Issue, verify, rotate and revoke the Bearer JWTs (doc 2.2)."""
import uuid
from datetime import timedelta

import jwt
from django.conf import settings
from django.utils import timezone

from config.errors import ApiError

from .models import RefreshToken, User

ALGORITHM = "HS256"


def _encode(payload):
    return jwt.encode(payload, settings.JWT_SIGNING_KEY, algorithm=ALGORITHM)


def _decode(token, expected_type):
    try:
        payload = jwt.decode(token, settings.JWT_SIGNING_KEY, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        code = "token_expired" if expected_type == "access" else "refresh_expired"
        raise ApiError(401, code, "Your session has expired. Please sign in again." if code == "refresh_expired"
                       else "Access token expired. Refresh it and retry.")
    except jwt.InvalidTokenError:
        raise ApiError(401, "token_invalid", "Invalid token.")
    if payload.get("type") != expected_type:
        raise ApiError(401, "token_invalid", "Wrong token type.")
    return payload


def issue_pair(user):
    now = timezone.now()
    access_exp = now + timedelta(minutes=settings.JWT_ACCESS_MINUTES)
    refresh_exp = now + timedelta(days=settings.JWT_REFRESH_DAYS)
    jti = uuid.uuid4().hex
    RefreshToken.objects.create(user=user, jti=jti, expires_at=refresh_exp)
    return {
        "access": _encode({"sub": str(user.pk), "type": "access", "role": user.role, "iat": now, "exp": access_exp}),
        "refresh": _encode({"sub": str(user.pk), "type": "refresh", "jti": jti, "iat": now, "exp": refresh_exp}),
        "accessExpiresAt": access_exp,
        "refreshExpiresAt": refresh_exp,
    }


def user_from_access(token):
    payload = _decode(token, "access")
    user = User.objects.filter(pk=payload["sub"], is_active=True).first()
    if not user:
        raise ApiError(401, "token_invalid", "Account not found or disabled.")
    return user


def revoke_all(user):
    """End every session of this user (password change, suspected token theft)."""
    RefreshToken.objects.filter(user=user, revoked_at__isnull=True).update(revoked_at=timezone.now())


def _live_refresh(token):
    payload = _decode(token, "refresh")
    record = RefreshToken.objects.select_related("user").filter(jti=payload.get("jti")).first()
    if record and record.revoked_at:
        # A rotated token coming back means two parties hold it — one of them
        # stole it. We can't tell which, so end all of the account's sessions.
        grace = timedelta(seconds=settings.REFRESH_REUSE_GRACE_SECONDS)
        if timezone.now() - record.revoked_at > grace:
            revoke_all(record.user)
    if not record or record.revoked_at or not record.user.is_active:
        raise ApiError(401, "token_invalid", "This session has ended. Please sign in again.")
    return record


def rotate(refresh_token):
    """Revoke the presented refresh token and issue a fresh pair."""
    record = _live_refresh(refresh_token)
    record.revoked_at = timezone.now()
    record.save(update_fields=["revoked_at"])
    return issue_pair(record.user)


def revoke(refresh_token):
    record = _live_refresh(refresh_token)
    record.revoked_at = timezone.now()
    record.save(update_fields=["revoked_at"])
