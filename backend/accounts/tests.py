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


class SecurityTests(TestCase):
    """Brute-force guards and session revocation."""

    def setUp(self):
        from django.core.cache import cache
        cache.clear()  # rate-limit counters live in the cache
        self.user = User.objects.create_user("learner@example.com", "correct-horse-battery")

    def _login(self, password, ip="10.0.0.1", **headers):
        return self.client.post("/api/auth/login", {"email": "learner@example.com", "password": password},
                                content_type="application/json", REMOTE_ADDR=ip, **headers)

    def test_account_locks_after_repeated_wrong_passwords_from_any_ip(self):
        from django.test import override_settings
        with override_settings(LOGIN_FAILURE_LIMIT=3):
            for n in range(3):
                self.assertEqual(self._login("wrong", ip=f"10.0.0.{n}").status_code, 401)
            r = self._login("correct-horse-battery", ip="10.0.0.99")  # right password, new IP: still locked
            self.assertEqual(r.status_code, 429)
            self.assertEqual(r.json()["error"]["code"], "rate_limited")

    def test_successful_login_resets_the_failure_count(self):
        from django.test import override_settings
        with override_settings(LOGIN_FAILURE_LIMIT=3):
            self._login("wrong")
            self._login("wrong")
            self.assertEqual(self._login("correct-horse-battery").status_code, 200)
            self._login("wrong")
            self._login("wrong")
            self.assertEqual(self._login("correct-horse-battery").status_code, 200)

    def test_forged_x_forwarded_for_does_not_dodge_the_ip_limit(self):
        codes = [self._login("wrong", HTTP_X_FORWARDED_FOR=f"1.2.3.{n}").status_code for n in range(12)]
        self.assertIn(429, codes)

    def _tokens(self):
        r = self._login("correct-horse-battery")
        self.assertEqual(r.status_code, 200)
        return r.json()

    def _refresh(self, token):
        return self.client.post("/api/auth/refresh", {"refresh": token}, content_type="application/json")

    def test_reused_refresh_token_ends_every_session(self):
        from datetime import timedelta
        from django.utils import timezone
        from .models import RefreshToken

        stolen = self._tokens()["refresh"]
        other_device = self._tokens()["refresh"]
        fresh = self._refresh(stolen).json()["refresh"]
        # Long after the rotation, the old token shows up again.
        RefreshToken.objects.filter(revoked_at__isnull=False).update(revoked_at=timezone.now() - timedelta(minutes=5))
        self.assertEqual(self._refresh(stolen).status_code, 401)
        self.assertEqual(self._refresh(fresh).status_code, 401)
        self.assertEqual(self._refresh(other_device).status_code, 401)

    def test_parallel_refresh_within_grace_keeps_the_session(self):
        stolen_or_other_tab = self._tokens()["refresh"]
        fresh = self._refresh(stolen_or_other_tab).json()["refresh"]
        self.assertEqual(self._refresh(stolen_or_other_tab).status_code, 401)  # the loser of the race
        self.assertEqual(self._refresh(fresh).status_code, 200)               # the winner carries on

    def test_password_change_ends_every_session(self):
        refresh = self._tokens()["refresh"]
        self.user.set_password("a-brand-new-password")
        self.user.save()
        self.assertEqual(self._refresh(refresh).status_code, 401)

    def test_saving_without_password_change_keeps_sessions(self):
        refresh = self._tokens()["refresh"]
        user = User.objects.get(pk=self.user.pk)
        user.name = "Renamed"
        user.save()
        self.assertEqual(self._refresh(refresh).status_code, 200)

    def test_delete_account_password_guessing_is_throttled(self):
        access = self._tokens()["access"]
        codes = [self.client.delete("/api/auth/me", {"password": "guess", "confirm": "DELETE"},
                                    content_type="application/json",
                                    HTTP_AUTHORIZATION=f"Bearer {access}").status_code for _ in range(7)]
        self.assertEqual(codes[:5], [403] * 5)
        self.assertEqual(codes[-1], 429)
        self.assertTrue(User.objects.filter(pk=self.user.pk).exists())
