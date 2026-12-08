"""
Build a Postman collection (v2.1) and environments from the live OpenAPI schema,
so the collection never drifts from the code:

    python manage.py export_postman            # writes docs/backend/postman/
    python manage.py export_postman --out DIR

Login / sign-up / refresh save the tokens into the environment automatically,
so after "Log in" every other request just works.
"""
import json
import re
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

DEFAULT_OUT = Path(settings.BASE_DIR).parent / "docs" / "backend" / "postman"

# Path parameter → collection variable. The manage folder works on its own test
# cluster and word (created, edited, then deleted in order) so running it top to
# bottom never touches real content.
PATH_VARS = {"word_id": "wordId", "cluster_id": "clusterId", "prompt_id": "promptId"}
MANAGE_PATH_VARS = {"word_id": "testWordId", "cluster_id": "testClusterId"}

# Example values for query parameters (anything not listed is sent empty and disabled).
QUERY_EXAMPLES = {
    "q": "work", "cluster": "{{clusterId}}", "tone": "mid", "page": "1", "pageSize": "50",
    "limit": "5", "shuffle": "true", "status": "draft", "text": "job", "includeDecoys": "false",
}

# Request bodies worth hand-writing; everything else is generated from the schema.
BODIES = {
    ("POST", "/api/auth/signup"): {"name": "Test learner", "email": "{{email}}", "password": "{{password}}"},
    ("POST", "/api/auth/login"): {"email": "{{email}}", "password": "{{password}}"},
    ("POST", "/api/auth/refresh"): {"refresh": "{{refreshToken}}"},
    ("POST", "/api/auth/logout"): {"refresh": "{{refreshToken}}"},
    ("DELETE", "/api/auth/me"): {"password": "{{password}}", "confirm": "DELETE"},
    ("POST", "/api/lessons/complete"): {"words": ["{{wordId}}"]},
    ("POST", "/api/answers"): {"submissionId": "{{$guid}}", "word": "{{wordId}}", "kind": "meaning",
                               "meaning": "work", "tone": "mid"},
    ("POST", "/api/alt-reviews/{prompt_id}/check"): {"text": "เต่า"},
    ("POST", "/api/alt-reviews/{prompt_id}/complete"): {"submissionId": "{{$guid}}",
                                                        "words": ["tao", "khiao", "maak"]},
    ("POST", "/api/words/{word_id}/synonyms"): {"text": "job"},
    ("PUT", "/api/words/{word_id}/note"): {"text": "Sounds like 'ngan' in my head."},
    ("PUT", "/api/me/dictionaries"): {"ids": ["google-translate", "longdo"]},
    ("POST", "/api/manage/clusters"): {"id": "{{testClusterId}}", "name": "Postman test", "icon": "🧪",
                                       "sortOrder": 99},
    ("PUT", "/api/manage/clusters/{cluster_id}"): {"id": "{{testClusterId}}", "name": "Postman test (edited)",
                                                   "icon": "🧪", "sortOrder": 99},
}
_TEST_WORD = {
    "id": "{{testWordId}}", "thai": "ทดสอบ", "roman": "thot-sop", "tone": "low",
    "definition": "test", "en": "test", "accepted": ["test", "exam"], "clusters": ["{{testClusterId}}"],
    "typeTags": [], "examples": [{"thai": "สอบทดสอบ", "en": "take a test"}],
    "syllables": [{"thai": "ทด", "roman": "thot", "tone": "high"}, {"thai": "สอบ", "roman": "sop", "tone": "low"}],
    "status": "draft",
}
BODIES[("POST", "/api/manage/words")] = _TEST_WORD
BODIES[("PUT", "/api/manage/words/{word_id}")] = {**_TEST_WORD, "definition": "test (edited)"}

# Order inside the manage folder: create before edit, words before their cluster.
MANAGE_ORDER = ["GET /api/manage/type-tags", "GET /api/manage/clusters", "POST /api/manage/clusters",
                "PUT /api/manage/clusters/{cluster_id}", "GET /api/manage/words", "POST /api/manage/words",
                "GET /api/manage/words/{word_id}", "PUT /api/manage/words/{word_id}",
                "POST /api/manage/words/{word_id}/audio", "DELETE /api/manage/words/{word_id}/audio",
                "POST /api/manage/syllable-audio", "GET /api/manage/syllable-audio/plan", "POST /api/manage/import",
                "DELETE /api/manage/words/{word_id}", "DELETE /api/manage/clusters/{cluster_id}"]

# Form fields for multipart uploads; "file" fields are left for you to pick.
FORMS = {
    ("POST", "/api/manage/syllable-audio"): {"base": "ngan", "tone": "mid"},
    ("POST", "/api/manage/import"): {"dryRun": "true"},
}

SAVE_TOKENS = """const body = pm.response.json();
if (body.access) {
  pm.environment.set("accessToken", body.access);
  pm.environment.set("refreshToken", body.refresh);
}
pm.test("tokens issued", () => pm.expect(body.access).to.be.a("string"));"""

CLEAR_TOKENS = """pm.environment.unset("accessToken");
pm.environment.unset("refreshToken");"""

# Runs after every request: no 5xx, and errors use the documented envelope.
COLLECTION_TEST = """pm.test("no server error", () => pm.expect(pm.response.code).to.be.below(500));
if (pm.response.code >= 400) {
  pm.test("error envelope", () => {
    const e = pm.response.json().error;
    pm.expect(e).to.include.keys("status", "code", "message");
  });
}"""


def _script(kind, source):
    return {"listen": kind, "script": {"type": "text/javascript", "exec": source.splitlines()}}


class Example:
    """Turns an OpenAPI schema into a plausible example value."""

    def __init__(self, components):
        self.components = components

    def __call__(self, schema, name="", depth=0):
        if depth > 6:
            return None
        if "$ref" in schema:
            return self(self.components[schema["$ref"].rsplit("/", 1)[1]], name, depth + 1)
        if "anyOf" in schema:
            options = [s for s in schema["anyOf"] if s.get("type") != "null"]
            return self(options[0], name, depth + 1) if options else None
        if "default" in schema and schema["default"] not in ([], None, ""):
            return schema["default"]
        if "enum" in schema:
            return schema["enum"][0]
        kind = schema.get("type")
        if kind == "object":
            return {k: self(v, k, depth + 1) for k, v in schema.get("properties", {}).items()}
        if kind == "array":
            return [self(schema.get("items", {}), name, depth + 1)]
        if kind == "integer":
            return 1
        if kind == "boolean":
            return True
        return schema.get("format") == "email" and "{{email}}" or f"<{name or 'text'}>"


def _url(path, params):
    names = {**PATH_VARS, **MANAGE_PATH_VARS} if path.startswith("/api/manage/") else PATH_VARS
    raw_path = re.sub(r"\{(\w+)\}", lambda m: "{{%s}}" % names.get(m.group(1), m.group(1)), path)
    query = []
    for p in params:
        if p["in"] != "query":
            continue
        value = QUERY_EXAMPLES.get(p["name"], "")
        query.append({"key": p["name"], "value": value, "disabled": not p.get("required", False),
                      "description": p.get("description", "")})
    url = {"raw": "{{baseUrl}}" + raw_path, "host": ["{{baseUrl}}"],
           "path": [s for s in raw_path.split("/") if s]}
    if query:
        url["query"] = query
        on = [f"{q['key']}={q['value']}" for q in query if not q["disabled"]]
        if on:
            url["raw"] += "?" + "&".join(on)
    return url


def _body(method, path, op, example):
    content = (op.get("requestBody") or {}).get("content", {})
    if "application/json" in content:
        data = BODIES.get((method, path)) or example(content["application/json"]["schema"])
        return {"mode": "raw", "raw": json.dumps(data, indent=2, ensure_ascii=False),
                "options": {"raw": {"language": "json"}}}
    if "multipart/form-data" in content:
        schema = content["multipart/form-data"]["schema"]
        values = FORMS.get((method, path), {})
        fields = []
        for name, prop in schema.get("properties", {}).items():
            if prop.get("format") == "binary":
                fields.append({"key": name, "type": "file", "src": [],
                               "description": "Pick a file before sending."})
            else:
                fields.append({"key": name, "type": "text", "value": values.get(name, str(example(prop, name)))})
        return {"mode": "formdata", "formdata": fields}
    return None


def build(api, base_url):
    schema = api.get_openapi_schema()
    example = Example(schema.get("components", {}).get("schemas", {}))
    folders = {}
    for path, ops in schema["paths"].items():
        for method, op in ops.items():
            method = method.upper()
            request = {"method": method, "header": [], "url": _url(path, op.get("parameters", [])),
                       "description": (op.get("description") or "").strip()}
            if not op.get("security"):
                request["auth"] = {"type": "noauth"}
            body = _body(method, path, op, example)
            if body:
                request["body"] = body
            item = {"name": op.get("summary") or f"{method} {path}", "request": request, "_key": f"{method} {path}"}
            if path in ("/api/auth/login", "/api/auth/signup", "/api/auth/refresh"):
                item["event"] = [_script("test", SAVE_TOKENS)]
            elif path == "/api/auth/logout" or (method == "DELETE" and path == "/api/auth/me"):
                item["event"] = [_script("test", CLEAR_TOKENS)]
            tag = (op.get("tags") or ["other"])[0]
            folders.setdefault(tag, []).append(item)

    key = {k: i for i, k in enumerate(MANAGE_ORDER)}
    for items in folders.values():
        items.sort(key=lambda it: key.get(it["_key"], -1))  # stable: other folders keep schema order
        for it in items:
            del it["_key"]

    order = ["meta", "auth", "dashboard", "clusters", "words", "dictionaries", "lessons", "reviews",
             "alternative review", "manage"]
    names = sorted(folders, key=lambda t: (order.index(t) if t in order else len(order), t))
    return {
        "info": {
            "name": schema["info"]["title"],
            "description": (
                f"{schema['info'].get('description', '')}\n\n"
                "Start with **auth → Log in** (or Sign up): it stores the tokens in the environment and every "
                "other request uses them. When the access token expires (15 min) run **auth → Refresh**.\n\n"
                "**manage** needs an editor or admin account. Generated by `python manage.py export_postman` — "
                "regenerate instead of editing by hand."
            ),
            "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
        },
        "auth": {"type": "bearer", "bearer": [{"key": "token", "value": "{{accessToken}}", "type": "string"}]},
        "event": [_script("test", COLLECTION_TEST)],
        "variable": [{"key": "baseUrl", "value": base_url}],
        "item": [{"name": n, "item": folders[n]} for n in names],
    }


def environment(name, base_url):
    values = {"baseUrl": base_url, "email": "", "password": "", "accessToken": "", "refreshToken": "",
              "wordId": "general-g1", "clusterId": "work", "promptId": "turtle",
              "testWordId": "postman-test-word", "testClusterId": "postman-test"}
    secret = {"password", "accessToken", "refreshToken"}
    return {"name": name, "values": [
        {"key": k, "value": v, "type": "secret" if k in secret else "default", "enabled": True}
        for k, v in values.items()
    ]}


class Command(BaseCommand):
    help = "Write the Postman collection and environments for the API."

    def add_arguments(self, parser):
        parser.add_argument("--out", type=Path, default=DEFAULT_OUT)

    def handle(self, *args, out, **options):
        from config.urls import api

        out.mkdir(parents=True, exist_ok=True)
        files = {
            "MooMaMaew.postman_collection.json": build(api, "http://localhost:8000"),
            "local.postman_environment.json": environment("MooMaMaew local", "http://localhost:8000"),
            "production.postman_environment.json": environment("MooMaMaew production", "https://api.example.com"),
        }
        for name, data in files.items():
            (out / name).write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        count = sum(len(f["item"]) for f in files["MooMaMaew.postman_collection.json"]["item"])
        self.stdout.write(self.style.SUCCESS(f"{count} requests → {out}"))
