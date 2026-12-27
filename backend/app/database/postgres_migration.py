"""
PostgreSQL Database Migration Script for WildGuard AI
Migrates from SQLite to PostgreSQL with enhanced authentication features
"""
import os
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from app.models.models import Base, User, Species, AlertConfiguration
from app.services.auth_service import hash_password
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def create_postgres_database(db_url: str):
    """Create PostgreSQL database and tables with OTP support"""
    
    # Parse database name from URL
    # Format: postgresql://user:pass@host:port/dbname
    db_name = db_url.split('/')[-1]
    base_url = '/'.join(db_url.split('/')[:-1])
    
    # Connect to postgres database to create our database
    engine_postgres = create_engine(f"{base_url}/postgres")
    
    try:
        with engine_postgres.connect() as conn:
            # Set isolation level to autocommit for CREATE DATABASE
            conn.execution_options(isolation_level="AUTOCOMMIT")
            
            # Check if database exists
            result = conn.execute(text(f"SELECT 1 FROM pg_database WHERE datname='{db_name}'"))
            exists = result.scalar()
            
            if not exists:
                conn.execute(text(f"CREATE DATABASE {db_name}"))
                logger.info(f"✓ Created PostgreSQL database: {db_name}")
            else:
                logger.info(f"✓ Database {db_name} already exists")
    except Exception as e:
        logger.error(f"Error creating database: {e}")
        raise
    finally:
        engine_postgres.dispose()
    
    # Now connect to our database and create tables
    engine = create_engine(db_url)
    
    # Create all tables
    Base.metadata.create_all(bind=engine)
    logger.info("✓ Created all database tables")
    
    return engine


def seed_initial_data(engine):
    """Seed initial data: admin user, species, alert configurations"""
    
    Session = sessionmaker(bind=engine)
    db = Session()
    
    try:
        # Seed admin user with no OTP requirement
        if db.query(User).count() == 0:
            admin_user = User(
                username="Adi",
                email="[email protected]",
                hashed_password=hash_password("Adi"),
                is_active=True,
                is_verified=True,  # Admin is pre-verified
                otp=None,
                otp_created_at=None
            )
            db.add(admin_user)
            db.commit()
            logger.info("✓ Created admin user: Adi / [email protected]")
        
        # Seed species data
        if db.query(Species).count() == 0:
            default_species = [
                Species(name="elephant",  scientific_name="Elephas maximus",        hazard_level="HIGH",   description="Endangered megaherbivore. Crop foraging and high human collision risk."),
                Species(name="leopard",   scientific_name="Panthera pardus fusca",  hazard_level="HIGH",   description="Nocturnal carnivore. Threat to livestock and peri-urban human settlements."),
                Species(name="bear",      scientific_name="Melursus ursinus",       hazard_level="HIGH",   description="Sloth bear. High defensive aggression and severe physical danger."),
                Species(name="wild_boar", scientific_name="Sus scrofa",             hazard_level="HIGH",   description="Agricultural pest known for root damage and crop devastation."),
                Species(name="monkey",    scientific_name="Macaca radiata",         hazard_level="MEDIUM", description="Bonnet macaque / rhesus. Nuisance foraging in human settlements."),
                Species(name="deer",      scientific_name="Axis axis",              hazard_level="MEDIUM", description="Spotted deer / Sambar. Herbivore grazer with low physical danger."),
                Species(name="tiger",     scientific_name="Panthera tigris",        hazard_level="HIGH",   description="Apex predator. Extremely dangerous to humans and livestock."),
                Species(name="lion",      scientific_name="Panthera leo",           hazard_level="HIGH",   description="Large carnivore. High threat to human settlements and livestock."),
                Species(name="wolf",      scientific_name="Canis lupus",            hazard_level="HIGH",   description="Pack hunter. Threat to livestock and occasionally humans."),
                Species(name="hyena",     scientific_name="Crocuta crocuta",        hazard_level="HIGH",   description="Scavenger and predator. Aggressive near human settlements."),
                Species(name="crocodile", scientific_name="Crocodylus palustris",   hazard_level="HIGH",   description="Marsh crocodile. Lethal ambush predator near water sources."),
                Species(name="buffalo",   scientific_name="Syncerus caffer",        hazard_level="MEDIUM", description="Wild buffalo. Unpredictable and can be aggressive when threatened."),
                Species(name="jackal",    scientific_name="Canis aureus",           hazard_level="MEDIUM", description="Golden jackal. Livestock predator and crop area scavenger."),
                Species(name="fox",       scientific_name="Vulpes bengalensis",     hazard_level="LOW",    description="Bengal fox. Minor threat to poultry, mostly harmless to humans."),
                Species(name="rabbit",    scientific_name="Oryctolagus cuniculus",  hazard_level="LOW",    description="Wild rabbit. Agricultural pest but no physical danger."),
                Species(name="peacock",   scientific_name="Pavo cristatus",         hazard_level="LOW",    description="Indian peafowl. Crop forager but minimal threat."),
            ]
            db.add_all(default_species)
            db.commit()
            logger.info(f"✓ Seeded {len(default_species)} species")
        
        # Seed alert configurations
        if db.query(AlertConfiguration).count() == 0:
            default_rules = [
                AlertConfiguration(species_name="elephant",  min_confidence=0.35, min_count=1, severity="HIGH",   is_enabled=True),
                AlertConfiguration(species_name="leopard",   min_confidence=0.35, min_count=1, severity="HIGH",   is_enabled=True),
                AlertConfiguration(species_name="bear",      min_confidence=0.35, min_count=1, severity="HIGH",   is_enabled=True),
                AlertConfiguration(species_name="wild_boar", min_confidence=0.40, min_count=1, severity="HIGH",   is_enabled=True),
                AlertConfiguration(species_name="deer",      min_confidence=0.45, min_count=2, severity="MEDIUM", is_enabled=True),
                AlertConfiguration(species_name="monkey",    min_confidence=0.50, min_count=2, severity="MEDIUM", is_enabled=True),
                AlertConfiguration(species_name="tiger",     min_confidence=0.35, min_count=1, severity="HIGH",   is_enabled=True),
                AlertConfiguration(species_name="lion",      min_confidence=0.35, min_count=1, severity="HIGH",   is_enabled=True),
                AlertConfiguration(species_name="wolf",      min_confidence=0.35, min_count=1, severity="HIGH",   is_enabled=True),
                AlertConfiguration(species_name="hyena",     min_confidence=0.35, min_count=1, severity="HIGH",   is_enabled=True),
                AlertConfiguration(species_name="crocodile", min_confidence=0.35, min_count=1, severity="HIGH",   is_enabled=True),
                AlertConfiguration(species_name="buffalo",   min_confidence=0.40, min_count=1, severity="MEDIUM", is_enabled=True),
                AlertConfiguration(species_name="jackal",    min_confidence=0.40, min_count=1, severity="MEDIUM", is_enabled=True),
                AlertConfiguration(species_name="fox",       min_confidence=0.45, min_count=2, severity="LOW",    is_enabled=True),
                AlertConfiguration(species_name="rabbit",    min_confidence=0.50, min_count=2, severity="LOW",    is_enabled=True),
                AlertConfiguration(species_name="peacock",   min_confidence=0.50, min_count=2, severity="LOW",    is_enabled=True),
            ]
            db.add_all(default_rules)
            db.commit()
            logger.info(f"✓ Seeded {len(default_rules)} alert configurations")
        
        logger.info("✓ Database seeding completed successfully")
        
    except Exception as e:
        logger.error(f"Error seeding data: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    # PostgreSQL connection URL
    # Format: postgresql://username:password@host:port/database
    POSTGRES_URL = os.getenv(
        "DATABASE_URL",
        "postgresql://wildguard_user:wildguard_pass@localhost:5432/wildguard_db"
    )
    
    logger.info("=" * 60)
    logger.info("WildGuard AI - PostgreSQL Migration")
    logger.info("=" * 60)
    logger.info(f"Target database: {POSTGRES_URL.split('@')[1] if '@' in POSTGRES_URL else POSTGRES_URL}")
    
    try:
        # Create database and tables
        engine = create_postgres_database(POSTGRES_URL)
        
        # Seed initial data
        seed_initial_data(engine)
        
        logger.info("=" * 60)
        logger.info("✓ Migration completed successfully!")
        logger.info("=" * 60)
        logger.info("\nAdmin credentials:")
        logger.info("  Username: Adi")
        logger.info("  Email: [email protected]")
        logger.info("  Password: Adi")
        logger.info("\nAdmin user does NOT require OTP verification.")
        
    except Exception as e:
        logger.error(f"✗ Migration failed: {e}")
        sys.exit(1)
