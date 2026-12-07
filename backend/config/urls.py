from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path
from ninja import NinjaAPI

from accounts.api import router as auth_router
from content.api import router as content_router
from content.manage_api import router as manage_router
from learning.api import router as learning_router

from . import errors

api = NinjaAPI(
    title="MooMaMaew API",
    version="0.2.0",
    description="All endpoints except /auth/* and /health need `Authorization: Bearer <access token>`. "
                "Errors always use the envelope {\"error\": {status, code, message, details?}}.",
)
errors.install(api)
api.add_router("/auth", auth_router)
api.add_router("/", content_router)
api.add_router("/", learning_router)
api.add_router("/manage", manage_router)


@api.get("/health", auth=None, tags=["meta"])
def health(request):
    return {"status": "ok"}


admin.site.site_header = "MooMaMaew admin"
admin.site.site_title = "MooMaMaew admin"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", api.urls),  # interactive docs at /api/docs
]
if settings.DEBUG:  # production: Nginx serves /media/ straight from disk
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
