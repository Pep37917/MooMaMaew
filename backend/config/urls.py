from django.contrib import admin
from django.urls import path
from ninja import NinjaAPI

api = NinjaAPI(title="MooMaMaew API", version="0.1.0")


@api.get("/health", auth=None)
def health(request):
    return {"status": "ok"}


admin.site.site_header = "MooMaMaew admin"
admin.site.site_title = "MooMaMaew admin"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", api.urls),  # interactive docs at /api/docs
]
