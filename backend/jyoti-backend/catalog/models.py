from cloudinary.models import CloudinaryField
from django.db import models
from django.utils.text import slugify


class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["display_order", "name"]
        verbose_name_plural = "categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(models.Model):
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    name = models.CharField(max_length=200)
    brand = models.CharField(max_length=100, blank=True)
    sku = models.CharField("SKU / Item code", max_length=60, unique=True)
    price = models.DecimalField("Price (Rs.)", max_digits=10, decimal_places=2)
    unit = models.CharField(max_length=30, default="piece", help_text="e.g. piece, meter, coil (90m), box")
    stock_quantity = models.PositiveIntegerField(default=0)
    low_stock_threshold = models.PositiveIntegerField(default=5)
    materials_used = models.TextField(
        blank=True, help_text="e.g. 99.97% Electrolytic Copper, FR-PVC Insulation"
    )
    specifications = models.JSONField(
        default=dict,
        blank=True,
        help_text='Example: {"Voltage": "240V", "Size": "1.5 sq mm", "Warranty": "5 Years", "ISI": "Yes"}',
    )
    is_active = models.BooleanField("Visible on catalog", default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["category__display_order", "name"]
        indexes = [models.Index(fields=["is_active", "category"])]

    @property
    def stock_status(self):
        if self.stock_quantity == 0:
            return "out_of_stock"
        if self.stock_quantity <= self.low_stock_threshold:
            return "low_stock"
        return "in_stock"

    def __str__(self):
        return f"{self.name} ({self.brand})" if self.brand else self.name


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = CloudinaryField("image", folder="jyoti-electricals")
    is_primary = models.BooleanField(default=False)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-is_primary", "display_order", "id"]

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Only one primary image per product
        if self.is_primary:
            ProductImage.objects.filter(product=self.product).exclude(pk=self.pk).update(is_primary=False)

    def __str__(self):
        return f"Image for {self.product_id}"
