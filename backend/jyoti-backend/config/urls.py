from django.conf import settings
from django.contrib import admin
from django.urls import include, path

admin.site.site_header = "Jyoti Electricals - Admin"
admin.site.site_title = "Jyoti Electricals"
admin.site.index_title = "Catalog & Stock Management"

urlpatterns = [
    path(settings.ADMIN_URL, admin.site.urls),  # secret URL set in .env (ADMIN_URL)
    path("api/", include("catalog.urls")),
]
