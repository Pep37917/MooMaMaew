import re
import time
from unittest import mock

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from django.core import mail
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils.http import urlsafe_base64_encode

from . import google, password_reset
from .models import EDITORS_GROUP, User
from .tokens import issue_pair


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

    def test_using_up_sign_ins_leaves_refresh_and_reset_working(self):
        refresh = self._tokens()["refresh"]
        for _ in range(12):
            last = self._login("wrong")
        self.assertEqual(last.status_code, 429)
        self.assertEqual(self._refresh(refresh).status_code, 200)
        r = self.client.post("/api/auth/password/forgot", {"email": "nobody@example.com"}, content_type="application/json")
        self.assertNotEqual(r.status_code, 429)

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


@override_settings(PASSWORD_RESET_ENABLED=True, FRONTEND_URL="https://app.test")
class PasswordResetTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user("learner@example.com", "correct-horse-battery")
        # Send in the same thread so the test can read the outbox.
        p = mock.patch.object(password_reset, "in_background", lambda fn, *a: fn(*a))
        p.start()
        self.addCleanup(p.stop)

    def post(self, path, data, **kw):
        return self.client.post(f"/api/auth{path}", data, content_type="application/json", **kw)

    def link(self):
        self.assertEqual(self.post("/password/forgot", {"email": "Learner@example.com"}).status_code, 204)
        m = re.search(r"https://app\.test/reset-password#uid=(\S+)&token=(\S+)", mail.outbox[-1].body)
        return {"uid": m[1], "token": m[2]}

    def test_full_flow_signs_in_and_ends_old_sessions(self):
        old = self.post("/login", {"email": "learner@example.com", "password": "correct-horse-battery"}).json()
        link = self.link()
        self.assertEqual(mail.outbox[-1].to, ["learner@example.com"])
        r = self.post("/password/reset", {**link, "password": "a-brand-new-password"})
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(self.post("/refresh", {"refresh": old["refresh"]}).status_code, 401)
        self.assertEqual(self.post("/refresh", {"refresh": r.json()["refresh"]}).status_code, 200)
        self.assertEqual(self.post("/login", {"email": "learner@example.com",
                                              "password": "a-brand-new-password"}).status_code, 200)
        again = self.post("/password/reset", {**link, "password": "yet-another-password"})
        self.assertEqual((again.status_code, again.json()["error"]["code"]), (400, "reset_link_invalid"))

    def test_unknown_or_disabled_email_looks_the_same_and_sends_nothing(self):
        User.objects.create_user("off@example.com", "x-Strong-pass-1", is_active=False)
        for email in ("nobody@example.com", "off@example.com"):
            self.assertEqual(self.post("/password/forgot", {"email": email}).status_code, 204)
        self.assertEqual(mail.outbox, [])

    def test_link_expires_after_an_hour(self):
        link = self.link()
        with override_settings(PASSWORD_RESET_TIMEOUT=-1):
            self.assertEqual(self.post("/password/reset", {**link, "password": "a-brand-new-password"}).status_code, 400)

    def test_bad_links_and_weak_passwords(self):
        link = self.link()
        other = User.objects.create_user("other@example.com", "x-Strong-pass-1")
        for bad in ({"uid": "zzz"}, {"uid": ""}, {"token": "nope"},
                    {"uid": urlsafe_base64_encode(str(other.pk).encode())}):
            r = self.post("/password/reset", {**link, **bad, "password": "a-brand-new-password"})
            self.assertEqual(r.status_code, 400, bad)
        self.assertEqual(self.post("/password/reset", {**link, "password": "12345678"}).status_code, 422)
        self.assertEqual(self.post("/password/reset", {**link, "password": "a-brand-new-password"}).status_code, 200)

    def test_at_most_three_emails_an_hour_per_address(self):
        for n in range(5):
            self.post("/password/forgot", {"email": "learner@example.com"}, REMOTE_ADDR=f"10.0.1.{n}")
        self.assertEqual(len(mail.outbox), 3)

    def test_smtp_failure_is_not_shown(self):
        with mock.patch("django.core.mail.EmailMessage.send", side_effect=OSError), self.assertLogs("accounts", "ERROR"):
            self.assertEqual(self.post("/password/forgot", {"email": "learner@example.com"}).status_code, 204)

    def test_off_until_email_is_configured(self):
        with override_settings(PASSWORD_RESET_ENABLED=False):
            self.assertEqual(self.post("/password/forgot", {"email": "learner@example.com"}).status_code, 503)
            self.assertFalse(self.client.get("/api/auth/config").json()["passwordReset"])


@override_settings(GOOGLE_CLIENT_ID="our-app.apps.googleusercontent.com")
class GoogleLoginTests(TestCase):
    """Tokens signed by our own key standing in for Google's."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        cls.other_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)

    def setUp(self):
        cache.clear()
        p = mock.patch.object(google, "signing_key", lambda credential: self.key.public_key())
        p.start()
        self.addCleanup(p.stop)

    def login(self, key=None, **claims):
        now = int(time.time())
        payload = {"iss": "https://accounts.google.com", "aud": "our-app.apps.googleusercontent.com", "sub": "g-1",
                   "email": "Pat@gmail.com", "email_verified": True, "name": "Pat", "iat": now, "exp": now + 600, **claims}
        token = jwt.encode(payload, key or self.key, algorithm="RS256")
        return self.client.post("/api/auth/google", {"credential": token}, content_type="application/json")

    def test_first_login_creates_then_reuses_the_account(self):
        r = self.login()
        self.assertEqual((r.status_code, r.json()["created"], r.json()["user"]["email"]), (200, True, "pat@gmail.com"))
        self.assertFalse(User.objects.get().has_usable_password())
        r = self.login(email="new-address@gmail.com")  # same Google account, address changed
        self.assertEqual((r.status_code, r.json()["created"]), (200, False))
        self.assertEqual(User.objects.count(), 1)

    def test_rejects_tokens_not_meant_for_us(self):
        for bad in ({"aud": "another-app"}, {"iss": "https://evil.example"}, {"exp": int(time.time()) - 60},
                    {"email_verified": False}, {"key": self.other_key}):
            self.assertEqual(self.login(**bad).status_code, 401, bad)
        unsigned = jwt.encode({"sub": "g-1"}, "x" * 32, algorithm="HS256")
        r = self.client.post("/api/auth/google", {"credential": unsigned}, content_type="application/json")
        self.assertEqual(r.status_code, 401)
        self.assertFalse(User.objects.exists())

    def test_linking_shuts_out_whoever_registered_the_address_first(self):
        squatter = User.objects.create_user("pat@gmail.com", "squatter-password")
        session = issue_pair(squatter)
        self.assertEqual(self.login().status_code, 200)
        squatter.refresh_from_db()
        self.assertEqual((squatter.google_sub, squatter.has_usable_password()), ("g-1", False))
        r = self.client.post("/api/auth/refresh", {"refresh": session["refresh"]}, content_type="application/json")
        self.assertEqual(r.status_code, 401)

    def test_linking_keeps_the_password_of_a_proven_owner(self):
        User.objects.create_user("pat@gmail.com", "correct-horse-battery", email_verified=True)
        self.assertEqual(self.login().status_code, 200)
        self.assertTrue(User.objects.get().check_password("correct-horse-battery"))

    def test_never_links_staff_or_addresses_google_does_not_host(self):
        User.objects.create_user("pat@gmail.com", "x-Strong-pass-1", role=User.Role.EDITOR)
        User.objects.create_user("pat@corp.example", "x-Strong-pass-1")
        for claims in ({}, {"email": "pat@corp.example", "sub": "g-2"}):
            r = self.login(**claims)
            self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "use_password"))
        self.assertEqual(self.login(email="pat@corp.example", sub="g-2", hd="corp.example").status_code, 200)

    def test_disabled_account_stays_out(self):
        self.login()
        User.objects.update(is_active=False)
        self.assertEqual(self.login().status_code, 401)

    def test_off_until_configured(self):
        self.assertEqual(self.client.get("/api/auth/config").json()["googleClientId"],
                         "our-app.apps.googleusercontent.com")
        with override_settings(GOOGLE_CLIENT_ID=""):
            self.assertEqual(self.login().status_code, 503)
            self.assertIsNone(self.client.get("/api/auth/config").json()["googleClientId"])
