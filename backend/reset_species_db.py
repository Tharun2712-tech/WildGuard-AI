"""
Reset species database with new animals added.
This will delete existing species and alert configurations and re-seed with 16 animals.
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent))

from app.database.session import SessionLocal, engine
from app.models.models import Species, AlertConfiguration, Base

def reset_species_data():
    """Delete and re-seed species and alert configuration tables."""
    db = SessionLocal()
    try:
        print("🗑️  Deleting existing species and alert configurations...")
        
        # Delete all existing data
        db.query(AlertConfiguration).delete()
        db.query(Species).delete()
        db.commit()
        
        print("✅ Old data deleted")
        print("\n📝 Adding 16 species (6 original + 10 new)...")
        
        # Add all 16 species
        species_list = [
            # Original 6
            Species(name="elephant", scientific_name="Elephas maximus", hazard_level="HIGH",
                    description="Endangered megaherbivore. Crop foraging and high human collision risk."),
            Species(name="leopard", scientific_name="Panthera pardus fusca", hazard_level="HIGH",
                    description="Nocturnal carnivore. Threat to livestock and peri-urban human settlements."),
            Species(name="bear", scientific_name="Melursus ursinus", hazard_level="HIGH",
                    description="Sloth bear. High defensive aggression and severe physical danger."),
            Species(name="wild_boar", scientific_name="Sus scrofa", hazard_level="MEDIUM",
                    description="Agricultural pest known for root damage and crop devastation."),
            Species(name="monkey", scientific_name="Macaca radiata", hazard_level="LOW",
                    description="Bonnet macaque / rhesus. Nuisance foraging in human settlements."),
            Species(name="deer", scientific_name="Axis axis", hazard_level="LOW",
                    description="Spotted deer / Sambar. Herbivore grazer with low physical danger."),
            
            # New 10 species
            Species(name="tiger", scientific_name="Panthera tigris", hazard_level="HIGH",
                    description="Apex predator. Extremely dangerous to humans and livestock."),
            Species(name="lion", scientific_name="Panthera leo", hazard_level="HIGH",
                    description="Large carnivore. High threat to human settlements and livestock."),
            Species(name="wolf", scientific_name="Canis lupus", hazard_level="HIGH",
                    description="Pack hunter. Threat to livestock and occasionally humans."),
            Species(name="hyena", scientific_name="Crocuta crocuta", hazard_level="HIGH",
                    description="Scavenger and predator. Aggressive near human settlements."),
            Species(name="crocodile", scientific_name="Crocodylus palustris", hazard_level="HIGH",
                    description="Marsh crocodile. Lethal ambush predator near water sources."),
            Species(name="buffalo", scientific_name="Syncerus caffer", hazard_level="MEDIUM",
                    description="Wild buffalo. Unpredictable and can be aggressive when threatened."),
            Species(name="jackal", scientific_name="Canis aureus", hazard_level="MEDIUM",
                    description="Golden jackal. Livestock predator and crop area scavenger."),
            Species(name="fox", scientific_name="Vulpes bengalensis", hazard_level="LOW",
                    description="Bengal fox. Minor threat to poultry, mostly harmless to humans."),
            Species(name="rabbit", scientific_name="Oryctolagus cuniculus", hazard_level="LOW",
                    description="Wild rabbit. Agricultural pest but no physical danger."),
            Species(name="peacock", scientific_name="Pavo cristatus", hazard_level="LOW",
                    description="Indian peafowl. Crop forager but minimal threat.")
        ]
        
        db.add_all(species_list)
        db.commit()
        
        print("✅ 16 species added")
        print("\n📝 Adding alert configurations for all species...")
        
        # Add alert rules for all species
        alert_rules = [
            # Original 6
            AlertConfiguration(species_name="elephant", min_confidence=0.35, min_count=1, severity="HIGH", is_enabled=True),
            AlertConfiguration(species_name="leopard", min_confidence=0.35, min_count=1, severity="HIGH", is_enabled=True),
            AlertConfiguration(species_name="bear", min_confidence=0.35, min_count=1, severity="HIGH", is_enabled=True),
            AlertConfiguration(species_name="wild_boar", min_confidence=0.40, min_count=1, severity="MEDIUM", is_enabled=True),
            AlertConfiguration(species_name="deer", min_confidence=0.45, min_count=2, severity="LOW", is_enabled=True),
            AlertConfiguration(species_name="monkey", min_confidence=0.50, min_count=2, severity="LOW", is_enabled=True),
            
            # New 10 species
            AlertConfiguration(species_name="tiger", min_confidence=0.35, min_count=1, severity="HIGH", is_enabled=True),
            AlertConfiguration(species_name="lion", min_confidence=0.35, min_count=1, severity="HIGH", is_enabled=True),
            AlertConfiguration(species_name="wolf", min_confidence=0.35, min_count=1, severity="HIGH", is_enabled=True),
            AlertConfiguration(species_name="hyena", min_confidence=0.35, min_count=1, severity="HIGH", is_enabled=True),
            AlertConfiguration(species_name="crocodile", min_confidence=0.35, min_count=1, severity="HIGH", is_enabled=True),
            AlertConfiguration(species_name="buffalo", min_confidence=0.40, min_count=1, severity="MEDIUM", is_enabled=True),
            AlertConfiguration(species_name="jackal", min_confidence=0.40, min_count=1, severity="MEDIUM", is_enabled=True),
            AlertConfiguration(species_name="fox", min_confidence=0.45, min_count=2, severity="LOW", is_enabled=True),
            AlertConfiguration(species_name="rabbit", min_confidence=0.50, min_count=2, severity="LOW", is_enabled=True),
            AlertConfiguration(species_name="peacock", min_confidence=0.50, min_count=2, severity="LOW", is_enabled=True),
        ]
        
        db.add_all(alert_rules)
        db.commit()
        
        print("✅ 16 alert configurations added")
        print("\n" + "="*60)
        print("✅ DATABASE RESET COMPLETE")
        print("="*60)
        print("\n📊 Summary:")
        print(f"   • Total species: {db.query(Species).count()}")
        print(f"   • HIGH risk: {db.query(Species).filter(Species.hazard_level == 'HIGH').count()}")
        print(f"   • MEDIUM risk: {db.query(Species).filter(Species.hazard_level == 'MEDIUM').count()}")
        print(f"   • LOW risk: {db.query(Species).filter(Species.hazard_level == 'LOW').count()}")
        print(f"   • Alert configs: {db.query(AlertConfiguration).count()}")
        
        print("\n🦁 New animals added:")
        print("   1. Tiger (HIGH)")
        print("   2. Lion (HIGH)")
        print("   3. Wolf (HIGH)")
        print("   4. Hyena (HIGH)")
        print("   5. Crocodile (HIGH)")
        print("   6. Buffalo (MEDIUM)")
        print("   7. Jackal (MEDIUM)")
        print("   8. Fox (LOW)")
        print("   9. Rabbit (LOW)")
        print("   10. Peacock (LOW)")
        
        print("\n⚠️  IMPORTANT:")
        print("   The YOLO model must be able to detect these animals.")
        print("   Default YOLOv8 may not recognize all species.")
        print("   Consider using a wildlife-specific model for best results.")
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    print("\n" + "="*60)
    print("WildGuard AI - Species Database Reset Tool")
    print("="*60)
    
    # Check for --force flag
    if len(sys.argv) > 1 and sys.argv[1] == '--force':
        print("\n⚡ Force mode enabled, skipping confirmation...")
        reset_species_data()
    else:
        print("\n⚠️  WARNING: This will delete all existing species data!")
        response = input("\nContinue? (yes/no): ")
        
        if response.lower() in ['yes', 'y']:
            reset_species_data()
        else:
            print("\n❌ Operation cancelled")
