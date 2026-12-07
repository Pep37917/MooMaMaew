from django.test import TestCase

from .models import EDITORS_GROUP, User


class RoleTests(TestCase):
    def test_learner_has_no_admin_access(self):
        u = User.objects.create_user("a@example.com", "pw-123456!")
        self.assertFalse(u.is_staff)
        self.assertFalse(u.is_superuser)

    def test_editor_gets_content_permissions_only(self):
        u = User.objects.create_user("e@example.com", "pw-123456!", role=User.Role.EDITOR)
        u = User.objects.get(pk=u.pk)  # drop permission cache
        self.assertTrue(u.is_staff)
        self.assertFalse(u.is_superuser)
        self.assertTrue(u.groups.filter(name=EDITORS_GROUP).exists())
        self.assertTrue(u.has_perm("content.change_word"))
        self.assertFalse(u.has_perm("accounts.change_user"))
        self.assertFalse(u.has_perm("learning.view_wordprogress"))

    def test_demoting_editor_removes_access(self):
        u = User.objects.create_user("e@example.com", "pw-123456!", role=User.Role.EDITOR)
        u.role = User.Role.LEARNER
        u.save()
        u = User.objects.get(pk=u.pk)
        self.assertFalse(u.is_staff)
        self.assertFalse(u.has_perm("content.change_word"))

    def test_createsuperuser_is_admin(self):
        u = User.objects.create_superuser("root@example.com", "pw-123456!")
        self.assertEqual(u.role, User.Role.ADMIN)
        self.assertTrue(u.is_superuser and u.is_staff)

    def test_email_is_lowercased(self):
        u = User.objects.create_user("Mixed@Example.COM", "pw-123456!")
        self.assertEqual(u.email, "mixed@example.com")
