import hashlib
from datetime import datetime

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError as DjangoValidationError
from ninja import Router, Schema
from ninja.throttling import AnonRateThrottle, UserRateThrottle
from pydantic import EmailStr, Field

from config.errors import ApiError

from . import google, password_reset, tokens
from .auth import jwt_auth
from .models import User

router = Router(tags=["auth"])


# Each limit counts on its own, per IP: people sharing a connection shouldn't use
# up each other's sign-ins just by having the app open.
class SignInThrottle(AnonRateThrottle):
    scope = "sign_in"


class RefreshThrottle(AnonRateThrottle):
    scope = "refresh"


class ResetMailThrottle(AnonRateThrottle):
    scope = "reset_mail"


auth_throttle = [SignInThrottle("10/min")]


class SignUpIn(Schema):
    name: str = Field(min_length=1, max_length=150)
    email: EmailStr
    password: str


class SignInIn(Schema):
    email: EmailStr
    password: str


class RefreshIn(Schema):
    refresh: str


class UserOut(Schema):
    id: int
    name: str
    email: str
    role: str


class TokensOut(Schema):
    access: str
    refresh: str
    accessExpiresAt: datetime
    refreshExpiresAt: datetime
    user: UserOut


def _tokens(user):
    return {**tokens.issue_pair(user), "user": user}


def _check_password(password, user):
    try:
        validate_password(password, user)
    except DjangoValidationError as e:
        raise ApiError(422, "validation_error", "Password is too weak.",
                       [{"field": "password", "message": m} for m in e.messages])


@router.post("/signup", response={201: TokensOut}, auth=None, throttle=auth_throttle)
def signup(request, payload: SignUpIn):
    email = payload.email.lower()
    if User.objects.filter(email=email).exists():
        raise ApiError(409, "email_taken", "An account with this email already exists.")
    _check_password(payload.password, User(email=email, name=payload.name))
    user = User.objects.create_user(email, payload.password, name=payload.name.strip())
    return 201, _tokens(user)


def _failures_key(email):
    return "login-failures:" + hashlib.sha256(email.encode()).hexdigest()


@router.post("/login", response=TokensOut, auth=None, throttle=auth_throttle)
def login(request, payload: SignInIn):
    email = payload.email.lower()
    key = _failures_key(email)
    if cache.get(key, 0) >= settings.LOGIN_FAILURE_LIMIT:
        minutes = settings.LOGIN_FAILURE_WINDOW_SECONDS // 60
        raise ApiError(429, "rate_limited", f"Too many wrong passwords for this account. Try again in {minutes} minutes.")
    user = authenticate(request, username=email, password=payload.password)
    if not user:
        cache.add(key, 0, settings.LOGIN_FAILURE_WINDOW_SECONDS)
        try:
            cache.incr(key)
        except ValueError:  # expired between add and incr
            cache.set(key, 1, settings.LOGIN_FAILURE_WINDOW_SECONDS)
        raise ApiError(401, "invalid_credentials", "Invalid email or password.")
    cache.delete(key)
    return _tokens(user)


class AuthConfigOut(Schema):
    googleClientId: str | None = Field(description="Null while Google sign-in is not set up.")
    passwordReset: bool


@router.get("/config", response=AuthConfigOut, auth=None)
def auth_config(request):
    """What the sign-in form should offer."""
    return {"googleClientId": settings.GOOGLE_CLIENT_ID or None, "passwordReset": settings.PASSWORD_RESET_ENABLED}


class GoogleIn(Schema):
    credential: str = Field(max_length=4096, description="The ID token from Google's sign-in button.")


class GoogleOut(TokensOut):
    created: bool = Field(description="True when this sign-in created the account.")


@router.post("/google", response=GoogleOut, auth=None, throttle=auth_throttle)
def google_login(request, payload: GoogleIn):
    """Sign in (or up) with Google. Links to an existing learner account with the same email."""
    if not settings.GOOGLE_CLIENT_ID:
        raise ApiError(503, "not_configured", "Google sign-in is not available yet.")
    user, created = google.user_from_claims(google.verify(payload.credential))
    return {**_tokens(user), "created": created}


class ForgotIn(Schema):
    email: EmailStr


class ResetIn(Schema):
    uid: str = Field(max_length=64)
    token: str = Field(max_length=128)
    password: str = Field(max_length=128)


@router.post("/password/forgot", response={204: None}, auth=None, throttle=[ResetMailThrottle("5/min")])
def forgot_password(request, payload: ForgotIn):
    """Emails a reset link. Always 204, so it can't be used to find out who has an account."""
    if not settings.PASSWORD_RESET_ENABLED:
        raise ApiError(503, "not_configured", "Password reset is not available yet.")
    password_reset.request_reset(payload.email)
    return 204, None


@router.post("/password/reset", response=TokensOut, auth=None, throttle=auth_throttle)
def reset_password(request, payload: ResetIn):
    """Sets the new password, signs every other device out and returns a fresh session."""
    user = password_reset.user_for(payload.uid, payload.token)
    if not user:
        raise ApiError(400, "reset_link_invalid", "This link has expired or was already used. Ask for a new one.")
    _check_password(payload.password, user)
    user.set_password(payload.password)
    user.email_verified = True  # the link reached their inbox
    user.save()
    cache.delete(_failures_key(user.email))
    return _tokens(user)


@router.post("/refresh", response=TokensOut, auth=None, throttle=[RefreshThrottle("120/min")])
def refresh(request, payload: RefreshIn):
    pair = tokens.rotate(payload.refresh)
    user = tokens.user_from_access(pair["access"])
    return {**pair, "user": user}


@router.post("/logout", response={204: None}, auth=None)
def logout(request, payload: RefreshIn):
    tokens.revoke(payload.refresh)
    return 204, None


@router.get("/me", response=UserOut, auth=jwt_auth)
def me(request):
    return request.auth


class DeleteAccountIn(Schema):
    password: str = Field("", description="Required for accounts that have a password.")
    confirm: str = Field(description='Must be exactly "DELETE".')


@router.delete("/me", response={204: None}, auth=jwt_auth, throttle=[UserRateThrottle("5/min")])
def delete_account(request, payload: DeleteAccountIn):
    """
    Permanently deletes the signed-in account and everything tied to it —
    progress, answers, notes, synonyms, sessions. Cannot be undone.
    Admins must be demoted by another admin first, so the last admin can't
    lock everyone out by accident.
    """
    user = request.auth
    if payload.confirm != "DELETE":
        raise ApiError(422, "validation_error", 'Type "DELETE" to confirm.',
                       [{"field": "confirm", "message": 'Must be exactly "DELETE".'}])
    if user.has_usable_password() and not user.check_password(payload.password):
        raise ApiError(403, "wrong_password", "Password is incorrect.")
    if user.role == User.Role.ADMIN:
        raise ApiError(403, "admin_cannot_self_delete", "Admins can't delete their own account. Ask another admin.")
    user.delete()
    return 204, None
