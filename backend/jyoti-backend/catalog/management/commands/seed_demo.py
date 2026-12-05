from django.core.management.base import BaseCommand

from catalog.models import Category, Product


class Command(BaseCommand):
    help = "Create starter categories and a demo product"

    def handle(self, *args, **options):
        names = ["Wires & Cables", "Switches & Sockets", "LED Lighting", "Fans",
                 "MCBs & Switchgear", "Conduit Pipes"]
        cats = {}
        for i, n in enumerate(names):
            cats[n], _ = Category.objects.get_or_create(name=n, defaults={"display_order": i})

        Product.objects.get_or_create(
            sku="DEMO-WIRE-15",
            defaults=dict(
                category=cats["Wires & Cables"], name="FR-PVC House Wire 1.5 sq mm (90m)",
                brand="Polycab", price=1850, unit="coil (90m)", stock_quantity=20,
                materials_used="99.97% Electrolytic Copper, Flame-Retardant PVC Insulation",
                specifications={"Size": "1.5 sq mm", "Voltage": "1100V", "Warranty": "Lifetime", "ISI": "Yes"},
            ),
        )
        self.stdout.write(self.style.SUCCESS("Demo data created."))
