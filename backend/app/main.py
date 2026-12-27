import sys
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.core.config import settings
from app.database.session import engine, Base, SessionLocal
from app.models.models import Species, AlertConfiguration, User
from app.services.auth_service import hash_password
from app.api.auth_endpoints import router as auth_router
# Note: api_router import delayed to avoid circular imports

# Import User model with correct fields
class UserSeed:
    """Temporary user model for seeding"""
    pass


def init_db_seeds():
    Base.metadata.create_all(bind=engine)
    event_columns = {column["name"] for column in inspect(engine).get_columns("detection_events")}
    event_column_migrations = {
        "filename": "VARCHAR(500) NOT NULL DEFAULT ''",
        "annotated_path": "VARCHAR(500) NOT NULL DEFAULT ''",
        "timestamp": "DATETIME",
        "total_detections": "INTEGER NOT NULL DEFAULT 0",
        "risk_level": "VARCHAR(20) NOT NULL DEFAULT 'LOW'",
        "risk_reason": "TEXT",
        "location_tag": "VARCHAR(200)",
        "camera_id": "VARCHAR(100)",
    }
    with engine.begin() as connection:
        for column, definition in event_column_migrations.items():
            if column not in event_columns:
                connection.execute(text(
                    f"ALTER TABLE detection_events ADD COLUMN {column} {definition}"
                ))

    db = SessionLocal()
    try:
        # Seed admin user with email and verification
        if db.query(User).count() == 0:
            admin = User(
                username="Adithya10",
                email="[email protected]",
                hashed_password=hash_password("Adi@2003."),
                is_active=True,
                is_verified=True,
                otp=None,
                otp_created_at=None
            )
            db.add(admin)
            db.commit()
            print("[WildGuard] Admin user: username=Adithya10  password=Adi@2003.")

        # Seed species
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

        # Seed alert rules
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
    finally:
        db.close()


init_db_seeds()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db_seeds()
    # Start background services (optional)
    # from app.services.escalation_service import start_escalation_checker
    # start_escalation_checker()
    yield
    # from app.services.escalation_service import stop_escalation_checker
    # stop_escalation_checker()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version="2.0.0",
    description="WildGuard AI – Intelligent Wildlife Intrusion Detection and Monitoring Backend API",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files if directory exists
import os
static_dir = settings.BASE_DIR / "static"
if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")

# Include routers
app.include_router(auth_router, prefix=settings.API_V1_STR)

# User profile and settings router
try:
    from app.api.user_endpoints import router as user_router
    app.include_router(user_router, prefix=settings.API_V1_STR)
except Exception as e:
    print(f"[WildGuard] ⚠ Could not load user router: {e}")

# Lazy import api_router to avoid circular dependency with ML detector
try:
    from app.api.endpoints import router as api_router
    app.include_router(api_router, prefix=settings.API_V1_STR)
except Exception as e:
    print(f"[WildGuard] ⚠ Could not load main API router: {e}")
    print("[WildGuard] ⚠ Authentication endpoints only - detection features disabled")


@app.get("/")
def root():
    return {"message": "WildGuard AI API v2.0", "docs_url": "/docs", "version": "2.0.0"}
