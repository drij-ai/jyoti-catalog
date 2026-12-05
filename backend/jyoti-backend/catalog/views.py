from django.conf import settings
from django.db.models import Count, Q
from django.http import JsonResponse
from django_filters import rest_framework as filters
from rest_framework import viewsets
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Category, Product
from .serializers import CategorySerializer, ProductDetailSerializer, ProductListSerializer


class ProductFilter(filters.FilterSet):
    category = filters.CharFilter(field_name="category__slug")
    brand = filters.CharFilter(field_name="brand", lookup_expr="iexact")
    min_price = filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = filters.NumberFilter(field_name="price", lookup_expr="lte")
    in_stock = filters.BooleanFilter(method="filter_in_stock")

    class Meta:
        model = Product
        fields = ["category", "brand", "min_price", "max_price", "in_stock"]

    def filter_in_stock(self, qs, name, value):
        return qs.filter(stock_quantity__gt=0) if value else qs


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    """GET /api/products/?category=wires&search=polycab&in_stock=true&ordering=price"""
    filterset_class = ProductFilter
    search_fields = ["name", "brand", "sku", "category__name"]
    ordering_fields = ["price", "name", "updated_at"]

    def get_queryset(self):
        return (
            Product.objects.filter(is_active=True)
            .select_related("category")
            .prefetch_related("images")
        )

    def get_serializer_class(self):
        return ProductDetailSerializer if self.action == "retrieve" else ProductListSerializer


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CategorySerializer
    pagination_class = None
    filter_backends = []

    def get_queryset(self):
        return (
            Category.objects.annotate(
                product_count=Count("products", filter=Q(products__is_active=True))
            )
            .order_by("display_order", "name")
        )


@api_view(["GET"])
def shop_info(request):
    return Response(settings.SHOP)


def health(request):
    """Ping this URL with UptimeRobot every 10 min to keep Render awake."""
    return JsonResponse({"status": "ok"})
