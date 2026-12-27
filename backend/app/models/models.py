"""
Database models for WildGuard AI with PostgreSQL support and OTP authentication
"""
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship, synonym
from datetime import datetime
from app.database.session import Base


class User(Base):
    """User model with email and OTP verification support"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)  # Email verification status
    
    # Profile fields
    full_name = Column(String(255), nullable=True)
    phone = Column(String(20), nullable=True)
    organization = Column(String(255), nullable=True)
    designation = Column(String(255), nullable=True)
    
    # OTP fields
    otp = Column(String(6), nullable=True)  # 6-digit OTP code
    otp_created_at = Column(DateTime, nullable=True)  # OTP timestamp for expiry
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    events = relationship("DetectionEvent", back_populates="user", cascade="all, delete-orphan")


class Species(Base):
    """Wildlife species catalog with hazard levels"""
    __tablename__ = "species"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    scientific_name = Column(String(200), nullable=True)
    hazard_level = Column(String(20), nullable=False)  # LOW, MEDIUM, HIGH
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    alert_configs = relationship("AlertConfiguration", back_populates="species", cascade="all, delete-orphan")


class DetectionEvent(Base):
    """Wildlife detection events from camera traps or uploads"""
    __tablename__ = "detection_events"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Detection metadata
    image_path = Column(String(500), nullable=False)
    filename = Column(String(500), nullable=False, default="")
    annotated_path = Column(String(500), nullable=False, default="")
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    total_detections = Column(Integer, default=0)
    risk_level = Column(String(20), nullable=False, default="LOW", index=True)
    risk_reason = Column(Text, nullable=True)
    location_tag = Column(String(200), nullable=True)
    camera_id = Column(String(100), nullable=True)
    detected_species = Column(String(100), nullable=False, index=True)
    confidence = Column(Float, nullable=False)
    detection_count = Column(Integer, default=1)
    
    # Location and timestamp
    location = Column(String(200), nullable=True)
    detected_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Processing info
    bounding_boxes = Column(Text, nullable=True)  # JSON string of bbox coordinates
    model_version = Column(String(50), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="events")
    alerts = relationship("Alert", back_populates="event", cascade="all, delete-orphan")
    details = relationship("DetectionDetail", back_populates="event", cascade="all, delete-orphan")


class DetectionDetail(Base):
    """Individual species detections associated with a detection event."""
    __tablename__ = "detection_details"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("detection_events.id"), nullable=False, index=True)
    species_name = Column(String(100), nullable=False, index=True)
    confidence = Column(Float, nullable=False)
    behavior = Column(String(50), nullable=True, default="unknown")
    bbox_x1 = Column(Float, nullable=False, default=0)
    bbox_y1 = Column(Float, nullable=False, default=0)
    bbox_x2 = Column(Float, nullable=False, default=1)
    bbox_y2 = Column(Float, nullable=False, default=1)

    event = relationship("DetectionEvent", back_populates="details")


class Alert(Base):
    """Alert generated from detection events"""
    __tablename__ = "alerts"
    
    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("detection_events.id"), nullable=False)
    
    # Alert details
    severity = Column(String(20), nullable=False, index=True)  # LOW, MEDIUM, HIGH, CRITICAL
    message = Column(Text, nullable=False)
    species_name = Column(String(100), nullable=False, index=True)
    
    # Status tracking
    is_acknowledged = Column(Boolean, default=False)
    acknowledged_at = Column(DateTime, nullable=True)
    acknowledged_by = Column(String(100), nullable=True)
    
    # Escalation tracking
    escalation_level = Column(Integer, default=0)
    last_escalated_at = Column(DateTime, nullable=True)
    escalation_count = synonym("escalation_level")
    escalated_at = synonym("last_escalated_at")
    
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Relationships
    event = relationship("DetectionEvent", back_populates="alerts")


class AlertConfiguration(Base):
    """Configuration rules for alert generation"""
    __tablename__ = "alert_configurations"
    
    id = Column(Integer, primary_key=True, index=True)
    species_name = Column(String(100), ForeignKey("species.name"), nullable=False, unique=True, index=True)
    
    # Trigger conditions
    min_confidence = Column(Float, default=0.5)
    min_count = Column(Integer, default=1)
    
    # Alert properties
    severity = Column(String(20), nullable=False)  # LOW, MEDIUM, HIGH, CRITICAL
    is_enabled = Column(Boolean, default=True)
    
    # Escalation settings
    escalation_enabled = Column(Boolean, default=False)
    escalation_delay_minutes = Column(Integer, default=30)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    species = relationship("Species", back_populates="alert_configs")


class SystemSetting(Base):
    """Key-value store for system-wide settings"""
    __tablename__ = "system_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, nullable=False, index=True)
    value = Column(Text, nullable=True)
    description = Column(Text, nullable=True)
    
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class NotificationLog(Base):
    """Log of all notifications sent (SMS, Email, Push)"""
    __tablename__ = "notification_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    alert_id = Column(Integer, ForeignKey("alerts.id"), nullable=True)
    
    notification_type = Column(String(20), nullable=False)  # SMS, EMAIL, PUSH
    recipient = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    
    status = Column(String(20), nullable=False)  # SENT, FAILED, PENDING
    error_message = Column(Text, nullable=True)
    
    sent_at = Column(DateTime, default=datetime.utcnow, index=True)
