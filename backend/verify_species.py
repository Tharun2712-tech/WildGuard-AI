import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))

from app.database.session import SessionLocal
from app.models.models import Species, AlertConfiguration

db = SessionLocal()

print("\n" + "="*60)
print("🔍 WildGuard AI - Species Verification")
print("="*60)

species = db.query(Species).all()
alerts = db.query(AlertConfiguration).all()

print(f"\n📊 Total Species: {len(species)}")
print(f"📊 Total Alert Configs: {len(alerts)}")

print("\n🦁 All Species:")
print("-" * 60)

high_count = 0
medium_count = 0
low_count = 0

for s in species:
    print(f"  • {s.name.ljust(15)} - {s.hazard_level.ljust(6)} - {s.scientific_name}")
    if s.hazard_level == "HIGH":
        high_count += 1
    elif s.hazard_level == "MEDIUM":
        medium_count += 1
    else:
        low_count += 1

print("\n📈 Risk Distribution:")
print(f"  • HIGH risk:   {high_count} species")
print(f"  • MEDIUM risk: {medium_count} species")
print(f"  • LOW risk:    {low_count} species")

print("\n✅ New Animals (should see these):")
new_animals = ["tiger", "lion", "wolf", "hyena", "crocodile", "buffalo", "jackal", "fox", "rabbit", "peacock"]
for animal in new_animals:
    found = any(s.name == animal for s in species)
    status = "✅" if found else "❌"
    print(f"  {status} {animal.capitalize()}")

if len(species) == 16 and len(alerts) == 16:
    print("\n✨ SUCCESS! All 16 animals added correctly!")
else:
    print(f"\n⚠️  Expected 16 species and 16 alerts, but found {len(species)} and {len(alerts)}")

db.close()
print("")
