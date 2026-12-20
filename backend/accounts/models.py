from django.contrib.auth.models import AbstractBaseUser, Group, PermissionsMixin, UserManager as BaseManager
from django.db import models
from django.utils import timezone

EDITORS_GROUP = "Editors"


class UserManager(BaseManager):
    """Email is the login; there is no username."""

    use_in_migrations = True

    def _create_user(self, email, password, **extra):
        if not email:
            raise ValueError("Email is required")
        user = self.model(email=self.normalize_email(email).lower(), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra):
        extra.setdefault("role", User.Role.LEARNER)
        return self._create_user(email, password, **extra)

    def create_superuser(self, email, password=None, **extra):
        extra["role"] = User.Role.ADMIN
        return self._create_user(email, password, **extra)


class User(AbstractBaseUser, PermissionsMixin):
    """
    One account per person. `role` is the single source of truth for access:
      learner — uses the app only
      editor  — content team: can add/edit words, clusters, examples in the admin,
                but cannot touch users, roles or learner data (architecture doc 2.2)
      admin   — everything
    is_staff / is_superuser / Editors-group membership are derived from `role`
    on every save, so they can never drift out of sync with it.
    """

    class Role(models.TextChoices):
        LEARNER = "learner", "Learner"
        EDITOR = "editor", "Editor"
        ADMIN = "admin", "Admin"

    email = models.EmailField(unique=True)
    name = models.CharField(max_length=150, blank=True)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.LEARNER)

    # Set once the person has proven they own the address (Google sign-in or a reset link).
    email_verified = models.BooleanField(default=False, editable=False)
    # Google's permanent id for the linked account; the email there can change, this can't.
    google_sub = models.CharField(max_length=64, unique=True, null=True, blank=True, editable=False)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False, editable=False)
    date_joined = models.DateTimeField(default=timezone.now)
    last_active_on = models.DateField(null=True, blank=True, editable=False)

    objects = UserManager()

    USERNAME_FIELD = "email"
    EMAIL_FIELD = "email"
    REQUIRED_FIELDS = []

    def save(self, *args, **kwargs):
        self.is_staff = self.role in (self.Role.EDITOR, self.Role.ADMIN)
        self.is_superuser = self.role == self.Role.ADMIN
        password_changed = self.pk is not None and self._password is not None  # set_password() was called
        super().save(*args, **kwargs)
        if password_changed:  # e.g. an admin reset it: sign the account out everywhere
            self.refresh_tokens.filter(revoked_at__isnull=True).update(revoked_at=timezone.now())
        editors = Group.objects.filter(name=EDITORS_GROUP).first()
        if editors:
            if self.role == self.Role.EDITOR:
                self.groups.add(editors)
            else:
                self.groups.remove(editors)

    def __str__(self):
        return self.email


class RefreshToken(models.Model):
    """
    Server-side record of each issued refresh token, so tokens can be rotated
    (each refresh revokes the one used) and revoked on logout. Only the token's
    id (`jti`) is stored, never the token itself.
    """

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="refresh_tokens")
    jti = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
    revoked_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class DailyActivity(models.Model):
    """One row per learner per local day they used the app — drives the login streak."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="activity_days")
    day = models.DateField()

    class Meta:
        ordering = ["-day"]
        constraints = [models.UniqueConstraint(fields=["user", "day"], name="unique_user_activity_day")]
        verbose_name_plural = "daily activity"
