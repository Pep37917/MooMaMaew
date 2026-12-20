"""
Runs the generated Postman collection against the test database, request by
request, the way Postman's collection runner would. Fails if the collection is
out of date with the API or if any of its sample requests stops working.
"""
import json
import re
import tempfile
import uuid
from pathlib import Path

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase

from accounts.models import User
from content.management.commands.export_postman import build, environment
from content.management.commands.seed_prototype import FIXTURE, Command as Seed

COMMITTED = Path(__file__).resolve().parents[2] / "docs" / "backend" / "postman"
TEMPLATE_XLSX = Path(__file__).resolve().parents[2] / "docs" / "import-template" / "MooMaMaew-word-import-template.xlsx"
FAKE_MP3 = b"ID3\x04\x00\x00\x00\x00\x00\x00" + b"\x00" * 64


class PostmanCollectionTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        Seed()._seed(json.loads(FIXTURE.read_text(encoding="utf-8")))

    def setUp(self):
        from config.urls import api
        self.collection = build(api, "http://testserver")
        env = environment("test", "")
        self.vars = {v["key"]: v["value"] for v in env["values"]}
        self.vars.update(email="postman@example.com", password="correct-horse-battery")

    def _fill(self, text):
        def sub(m):
            name = m.group(1)
            return uuid.uuid4().hex if name == "$guid" else str(self.vars.get(name, m.group(0)))
        return re.sub(r"\{\{([$\w]+)\}\}", sub, text)

    def _send(self, item):
        req = item["request"]
        url = self._fill(req["url"]["raw"]).replace("{{baseUrl}}", "").removeprefix("http://testserver")
        url = url or "/"
        headers = {}
        if req.get("auth", {}).get("type") != "noauth" and self.vars.get("accessToken"):
            headers["HTTP_AUTHORIZATION"] = f"Bearer {self.vars['accessToken']}"
        body = req.get("body")
        method = req["method"].lower()
        if body and body["mode"] == "raw":
            resp = getattr(self.client, method)(url, self._fill(body["raw"]), content_type="application/json",
                                                **headers)
        elif body and body["mode"] == "formdata":
            data = {}
            for f in body["formdata"]:
                if f["type"] == "file":
                    if "import" in url:
                        data[f["key"]] = SimpleUploadedFile("words.xlsx", TEMPLATE_XLSX.read_bytes())
                    else:
                        data[f["key"]] = SimpleUploadedFile("sound.mp3", FAKE_MP3, content_type="audio/mpeg")
                else:
                    data[f["key"]] = self._fill(f["value"])
            resp = self.client.post(url, data, **headers)
        else:
            resp = getattr(self.client, method)(url, **headers)
        if resp.headers.get("Content-Type", "").startswith("application/json") and resp.content:
            data = resp.json()
            if isinstance(data, dict) and "access" in data:  # what the collection's test script does
                self.vars.update(accessToken=data["access"], refreshToken=data["refresh"])
        return resp

    def _items(self, folder):
        return next(f["item"] for f in self.collection["item"] if f["name"] == folder)

    def test_committed_collection_is_up_to_date(self):
        with tempfile.TemporaryDirectory() as out:
            call_command("export_postman", out=Path(out), stdout=open("/dev/null", "w"))
            for f in Path(out).iterdir():
                self.assertEqual(f.read_text(encoding="utf-8"), (COMMITTED / f.name).read_text(encoding="utf-8"),
                                 f"{f.name} is stale — run: python manage.py export_postman")

    def test_every_request_succeeds(self):
        by_name = {i["name"]: i for i in self._items("auth")}
        last = {"Logout", "Delete Account", "Login"}

        self.assertEqual(self._send(by_name["Signup"]).status_code, 201)
        ran = 1
        for folder in self.collection["item"]:
            if folder["name"] == "manage":
                User.objects.filter(email=self.vars["email"]).update(role=User.Role.EDITOR)
                for u in User.objects.filter(email=self.vars["email"]):
                    u.save()  # sync is_staff / Editors group from role
            for item in folder["item"]:
                if item["name"] in last or item["name"] == "Signup":
                    continue
                resp = self._send(item)
                # These need a real Google token / emailed link, so their samples are refused.
                refused = {"Google Login": (401, 503), "Reset Password": (400,)}.get(item["name"])
                if refused:
                    self.assertIn(resp.status_code, refused, item["name"])
                    ran += 1
                    continue
                self.assertLess(resp.status_code, 400, f"{folder['name']} → {item['name']}: {resp.content[:300]}")
                ran += 1

        for name in ("Logout", "Login", "Delete Account"):
            resp = self._send(by_name[name])
            self.assertLess(resp.status_code, 400, f"auth → {name}: {resp.content[:300]}")
            ran += 1
        self.assertEqual(ran, sum(len(f["item"]) for f in self.collection["item"]))
        self.assertFalse(User.objects.filter(email=self.vars["email"]).exists())
