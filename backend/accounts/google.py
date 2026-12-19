"""
Sign in with Google. The browser gets an ID token from Google's own button and
sends it here; we check Google's signature and that it was issued for our app.
Only the public client ID is needed (settings.GOOGLE_CLIENT_ID).
"""
import jwt
from django.conf import settings
from django.db import IntegrityError, transaction

from config.errors import ApiError

from .models import User

ISSUERS = ["https://accounts.google.com", "accounts.google.com"]
_keys = jwt.PyJWKClient("https://www.googleapis.com/oauth2/v3/certs", cache_keys=True, lifespan=3600, timeout=8)


def signing_key(credential):
    return _keys.get_signing_key_from_jwt(credential).key


def verify(credential):
    try:
        claims = jwt.decode(
            credential, signing_key(credential), algorithms=["RS256"], audience=settings.GOOGLE_CLIENT_ID,
            issuer=ISSUERS, leeway=10, options={"require": ["exp", "iat", "sub", "aud", "iss"]},
        )
    except jwt.PyJWKClientConnectionError:
        raise ApiError(503, "google_unavailable", "Can't reach Google right now. Please try again.")
    except (jwt.InvalidTokenError, jwt.PyJWKClientError):
        raise ApiError(401, "google_invalid", "Google sign-in failed. Please try again.")
    if not claims.get("email") or claims.get("email_verified") is not True:
        raise ApiError(401, "google_invalid", "Your Google account has no verified email address.")
    return claims


def _owns_mailbox(claims):
    """Google vouches for the mailbox itself only for Gmail and Workspace addresses."""
    return claims["email"].lower().endswith("@gmail.com") or bool(claims.get("hd"))


def user_from_claims(claims):
    """Return (user, created): the linked account, an existing one by email, or a new one."""
    user = User.objects.filter(google_sub=claims["sub"]).first()
    if user:
        if not user.is_active:
            raise ApiError(401, "invalid_credentials", "This account is disabled.")
        return user, False

    email = claims["email"].lower()
    try:
        with transaction.atomic():
            user = User.objects.select_for_update().filter(email=email).first()
            if user is None:
                return User.objects.create_user(
                    email, None, name=(claims.get("name") or email.split("@")[0])[:150],
                    google_sub=claims["sub"], email_verified=_owns_mailbox(claims),
                ), True
            if not user.is_active:
                raise ApiError(401, "invalid_credentials", "This account is disabled.")
            if user.google_sub or not _owns_mailbox(claims) or user.role != User.Role.LEARNER:
                # Staff accounts are never linked by email alone.
                raise ApiError(409, "use_password", "This email already has an account. Sign in with your password.")
            if not user.email_verified:
                # Anyone could have signed up with this address. The real owner is
                # here now, so a password and sessions set before that stop working.
                user.set_unusable_password()
                user.refresh_tokens.all().delete()
            user.google_sub, user.email_verified = claims["sub"], True
            user.save()
            return user, False
    except IntegrityError:  # two sign-ins at the same moment
        raise ApiError(409, "conflict", "Please try signing in again.")
