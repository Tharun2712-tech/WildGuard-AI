"""
Application configuration settings
"""
from pydantic_settings import BaseSettings
from pydantic import ConfigDict
from pathlib import Path
from typing import Optional
import os


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    # Project info
    PROJECT_NAME: str = "WildGuard AI"
    API_VERSION: str = "2.0.0"
    DEBUG: bool = False
    
    # Paths
    ROOT_DIR: Path = Path(__file__).resolve().parents[3]
    BASE_DIR: Path = Path(__file__).resolve().parents[2]
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./wildguard.db")
    
    # Admin bypass
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "[email protected]")
    
    # SMTP Email
    SMTP_SERVER: str = os.getenv("SMTP_SERVER", "smtp.gmail.com")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME: str = os.getenv("SMTP_USERNAME", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", "")
    
    # Push notifications
    ENABLE_PUSH_NOTIFICATIONS: bool = os.getenv("ENABLE_PUSH_NOTIFICATIONS", "false").lower() == "true"
    NTFY_SERVER_URL: str = os.getenv("NTFY_SERVER_URL", "https://ntfy.sh")
    NTFY_TOPIC: str = os.getenv("NTFY_TOPIC", "wildguard-ai-alerts")
    
    # JWT
    SECRET_KEY: str = os.getenv("SECRET_KEY", "wildguard-secret-key-change-in-production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Model
    MODEL_PATH: str = os.getenv("MODEL_PATH", "models/best.pt")
    DEFAULT_CONFIDENCE: float = float(os.getenv("DEFAULT_CONFIDENCE", "0.25"))
    
    @property
    def DEFAULT_CONFIDENCE_THRESHOLD(self) -> float:
        return self.DEFAULT_CONFIDENCE

    @property
    def UPLOAD_DIR(self) -> Path:
        return self.BASE_DIR / "static" / "uploads"

    @property
    def ANNOTATED_DIR(self) -> Path:
        return self.BASE_DIR / "static" / "annotated"

    # API Settings
    API_V1_STR: str = "/api"
    CORS_ORIGINS: list = ["http://localhost:5173", "http://127.0.0.1:5173"]
    
    model_config = ConfigDict(env_file=".env", case_sensitive=True)


settings = Settings()
