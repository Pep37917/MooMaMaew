"""
One error envelope for every API failure (architecture doc 1.1):

    {"error": {"status": 401, "code": "token_expired", "message": "...", "details": [...]?}}

`code` is stable and machine-readable; the frontend switches on it.
Codes the frontend must handle: token_expired / not_authenticated (401),
duplicate_submission (409), validation_error (422), rate_limited (429).
"""
from django.http import Http404
from ninja.errors import AuthenticationError, AuthorizationError, HttpError, Throttled, ValidationError


class ApiError(Exception):
    def __init__(self, status, code, message, details=None):
        super().__init__(message)
        self.status, self.code, self.message, self.details = status, code, message, details


def envelope(api, request, status, code, message, details=None, headers=None):
    body = {"status": status, "code": code, "message": message}
    if details is not None:
        body["details"] = details
    response = api.create_response(request, {"error": body}, status=status)
    for k, v in (headers or {}).items():
        response[k] = v
    return response


def install(api):
    @api.exception_handler(ApiError)
    def _api_error(request, exc):
        return envelope(api, request, exc.status, exc.code, exc.message, exc.details)

    @api.exception_handler(ValidationError)
    def _validation(request, exc):
        details = [
            {"field": ".".join(str(p) for p in e.get("loc", []) if p not in ("body", "payload", "query", "path")),
             "message": e.get("msg", "")}
            for e in exc.errors
        ]
        return envelope(api, request, 422, "validation_error", "Some fields are invalid.", details)

    @api.exception_handler(Http404)
    def _not_found(request, exc):
        return envelope(api, request, 404, "not_found", "Not found.")

    @api.exception_handler(HttpError)
    def _http_error(request, exc):
        if isinstance(exc, Throttled):
            wait = getattr(exc, "wait", None)
            headers = {"Retry-After": str(int(wait))} if wait else None
            return envelope(api, request, 429, "rate_limited", "Too many requests. Try again shortly.", headers=headers)
        if isinstance(exc, AuthenticationError):
            return envelope(api, request, 401, "not_authenticated", "Sign in to continue.")
        if isinstance(exc, AuthorizationError):
            return envelope(api, request, 403, "forbidden", "You do not have access to this.")
        return envelope(api, request, exc.status_code, "error", str(exc))
