from rest_framework import serializers

from .models import Category, Product, ProductImage


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "product_count"]


class ProductImageSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    thumb = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "url", "thumb", "is_primary"]

    def get_url(self, obj):
        return obj.image.build_url(width=900, crop="limit", quality="auto", fetch_format="auto")

    def get_thumb(self, obj):
        return obj.image.build_url(width=400, height=400, crop="fill", quality="auto", fetch_format="auto")


class ProductListSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.name")
    category_slug = serializers.CharField(source="category.slug")
    stock_status = serializers.CharField(read_only=True)
    thumbnail = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id", "name", "brand", "sku", "price", "unit", "stock_quantity",
            "category", "category_slug", "stock_status", "thumbnail",
        ]

    def get_thumbnail(self, obj):
        images = list(obj.images.all())  # prefetched
        return ProductImageSerializer(images[0]).data["thumb"] if images else None


class ProductDetailSerializer(ProductListSerializer):
    images = ProductImageSerializer(many=True, read_only=True)

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + ["materials_used", "specifications", "images", "updated_at"]
