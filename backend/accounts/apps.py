from django.apps import AppConfig
from django.db.models.signals import post_migrate


def ensure_editors_group(sender, **kwargs):
    """
    Keep the Editors group holding every permission on the `content` app and
    nothing else, so the content team can manage words without touching users
    or learner data. Runs after each migrate, when permissions exist.
    """
    from django.contrib.auth.models import Group, Permission

    from .models import EDITORS_GROUP

    group, _ = Group.objects.get_or_create(name=EDITORS_GROUP)
    group.permissions.set(Permission.objects.filter(content_type__app_label="content"))


class AccountsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "accounts"

    def ready(self):
        # No sender filter: content's permissions are created by the post_migrate
        # for the content app, which runs after this app's. Re-syncing is cheap.
        post_migrate.connect(ensure_editors_group, dispatch_uid="ensure_editors_group")
