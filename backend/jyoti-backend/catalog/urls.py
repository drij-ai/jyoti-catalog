from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views
from .owner import OwnerLogin, OwnerLogout, OwnerProductViewSet

router = DefaultRouter()
router.register("products", views.ProductViewSet, basename="product")
router.register("categories", views.CategoryViewSet, basename="category")
router.register("owner/products", OwnerProductViewSet, basename="owner-product")

urlpatterns = [
    path("health/", views.health),
    path("shop/", views.shop_info),
    path("owner/login/", OwnerLogin.as_view()),
    path("owner/logout/", OwnerLogout.as_view()),
    path("", include(router.urls)),
]
