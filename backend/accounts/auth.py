from django.utils import timezone
from ninja.security import HttpBearer

from .models import DailyActivity
from .tokens import user_from_access


class JWTAuth(HttpBearer):
    """`Authorization: Bearer <access>`. Also records the learner's activity day (login streak)."""

    def authenticate(self, request, token):
        user = user_from_access(token)
        today = timezone.localdate()
        if user.last_active_on != today:
            DailyActivity.objects.get_or_create(user=user, day=today)
            user.last_active_on = today
            type(user).objects.filter(pk=user.pk).update(last_active_on=today)  # skip User.save() role sync
        request.user = user
        return user


jwt_auth = JWTAuth()
