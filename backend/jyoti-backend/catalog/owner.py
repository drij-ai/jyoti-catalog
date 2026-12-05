from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers, viewsets
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.views import APIView
from rest_framework.authentication import TokenAuthentication
from rest_framework.authtoken.models import Token
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from .models import Product, ProductImage
from .serializers import ProductImageSerializer
from .views import ProductFilter


TOKEN_DAYS = 7  # owner must log in again after 7 days


class ExpiringTokenAuthentication(TokenAuthentication):
    def authenticate_credentials(self, key):
        user, token = super().authenticate_credentials(key)
        if token.created < timezone.now() - timedelta(days=TOKEN_DAYS):
            token.delete()
            raise AuthenticationFailed("Token expired")
        return user, token


class OwnerLogout(APIView):
    """Deletes the token on the server, so a stolen token stops working."""
    authentication_classes = [ExpiringTokenAuthentication]
    permission_classes = [IsAdminUser]

    def post(self, request):
        request.auth.delete()
        return Response(status=204)


class OwnerLogin(ObtainAuthToken):
    """POST {username, password} -> {token}. Only staff users (the shop owner) are allowed."""
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request, *args, **kwargs):
        s = self.serializer_class(data=request.data, context={"request": request})
        s.is_valid(raise_exception=True)
        user = s.validated_data["user"]
        if not user.is_staff:
            return Response({"detail": "Not allowed"}, status=403)
        token, _ = Token.objects.get_or_create(user=user)
        if token.created < timezone.now() - timedelta(days=TOKEN_DAYS):
            token.delete()
            token = Token.objects.create(user=user)
        return Response({"token": token.key})


class OwnerProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    stock_status = serializers.CharField(read_only=True)
    thumbnail = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id", "category", "category_name", "name", "brand", "sku", "price", "unit",
            "stock_quantity", "low_stock_threshold", "materials_used", "specifications",
            "is_active", "stock_status", "thumbnail",
        ]

    def get_thumbnail(self, obj):
        imgs = list(obj.images.all())
        return ProductImageSerializer(imgs[0]).data["thumb"] if imgs else None


class Pager(PageNumberPagination):
    page_size = 50
    page_size_query_param = "page_size"
    max_page_size = 200


class OwnerProductViewSet(viewsets.ModelViewSet):
    authentication_classes = [ExpiringTokenAuthentication]
    permission_classes = [IsAdminUser]
    serializer_class = OwnerProductSerializer
    pagination_class = Pager
    filterset_class = ProductFilter
    search_fields = ["name", "brand", "sku", "category__name"]
    queryset = (
        Product.objects.select_related("category").prefetch_related("images").order_by("-updated_at")
    )

    @action(detail=True, methods=["post"], parser_classes=[MultiPartParser])
    def image(self, request, pk=None):
        product = self.get_object()
        f = request.FILES.get("image")
        if not f:
            return Response({"detail": "No image sent"}, status=400)
        primary = request.data.get("primary", "1") != "0"
        ProductImage.objects.create(product=product, image=f, is_primary=primary)
        return Response(self.get_serializer(self.get_object()).data)
