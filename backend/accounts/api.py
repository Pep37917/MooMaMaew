from datetime import datetime

from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from ninja import Router, Schema
from ninja.throttling import AnonRateThrottle
from pydantic import EmailStr, Field

from config.errors import ApiError

from . import tokens
from .auth import jwt_auth
from .models import User

router = Router(tags=["auth"])
auth_throttle = [AnonRateThrottle("10/min")]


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


@router.post("/signup", response={201: TokensOut}, auth=None, throttle=auth_throttle)
def signup(request, payload: SignUpIn):
    email = payload.email.lower()
    if User.objects.filter(email=email).exists():
        raise ApiError(409, "email_taken", "An account with this email already exists.")
    try:
        validate_password(payload.password, User(email=email, name=payload.name))
    except DjangoValidationError as e:
        raise ApiError(422, "validation_error", "Password is too weak.",
                       [{"field": "password", "message": m} for m in e.messages])
    user = User.objects.create_user(email, payload.password, name=payload.name.strip())
    return 201, _tokens(user)


@router.post("/login", response=TokensOut, auth=None, throttle=auth_throttle)
def login(request, payload: SignInIn):
    user = authenticate(request, username=payload.email.lower(), password=payload.password)
    if not user:
        raise ApiError(401, "invalid_credentials", "Invalid email or password.")
    return _tokens(user)


@router.post("/refresh", response=TokensOut, auth=None, throttle=auth_throttle)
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
