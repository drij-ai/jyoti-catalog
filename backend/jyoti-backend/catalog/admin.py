from django.contrib import admin
from django.utils.html import format_html

from .models import Category, Product, ProductImage


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "slug", "display_order"]
    list_editable = ["display_order"]
    prepopulated_fields = {"slug": ("name",)}


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ["image", "preview", "is_primary", "display_order"]
    readonly_fields = ["preview"]

    def preview(self, obj):
        if obj.pk and obj.image:
            return format_html('<img src="{}" style="height:60px;border-radius:4px">',
                               obj.image.build_url(width=120, height=120, crop="fill"))
        return "-"


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    # price / stock / visibility can be edited right from the list page (fast counter updates)
    list_display = ["name", "brand", "category", "price", "stock_quantity", "stock_badge", "is_active"]
    list_editable = ["price", "stock_quantity", "is_active"]
    list_filter = ["category", "brand", "is_active"]
    search_fields = ["name", "brand", "sku"]
    list_per_page = 50
    inlines = [ProductImageInline]
    fieldsets = [
        (None, {"fields": ["category", "name", "brand", "sku", "is_active"]}),
        ("Price & Stock", {"fields": ["price", "unit", "stock_quantity", "low_stock_threshold"]}),
        ("Details", {"fields": ["materials_used", "specifications"]}),
    ]

    @admin.display(description="Status")
    def stock_badge(self, obj):
        colors = {"in_stock": "#16a34a", "low_stock": "#ea580c", "out_of_stock": "#6b7280"}
        label = obj.stock_status.replace("_", " ").title()
        return format_html('<b style="color:{}">{}</b>', colors[obj.stock_status], label)
