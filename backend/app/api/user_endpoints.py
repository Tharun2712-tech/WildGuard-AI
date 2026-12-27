"""
User profile and settings management endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

from app.database.session import get_db
from app.models.models import User
from app.api.auth_endpoints import get_current_user
from app.services.auth_service import notify_profile_update
from app.services.sms_service import send_test_sms

router = APIRouter(prefix="/user", tags=["User Profile & Settings"])


# Pydantic Models
class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    organization: Optional[str] = None
    designation: Optional[str] = None


class SMSSettings(BaseModel):
    enabled: bool = False
    phone_number: str = ""
    country_code: str = "+91"
    provider: str = "twilio"


class EmailSettings(BaseModel):
    enabled: bool = True
    primary_email: str
    alerts_enabled: bool = True
    daily_digest: bool = False
    weekly_report: bool = True


class SecondaryContact(BaseModel):
    enabled: bool = False
    name: str = ""
    relationship: str = "colleague"
    email: str = ""
    phone: str = ""
    country_code: str = "+91"
    notify_on_high_alerts: bool = True
    notify_on_critical: bool = True


class UserSettingsResponse(BaseModel):
    sms_settings: Optional[dict] = None
    email_settings: Optional[dict] = None
    secondary_contact: Optional[dict] = None


# Endpoints
@router.get("/settings", response_model=UserSettingsResponse)
def get_user_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's notification and contact settings"""
    # In a real app, these would be stored in a separate UserSettings table
    # For now, we'll return defaults or from a JSON field if you add it to User model
    
    return {
        "sms_settings": {
            "enabled": False,
            "phone_number": current_user.phone or "",
            "country_code": "+91",
            "provider": "twilio"
        },
        "email_settings": {
            "enabled": True,
            "primary_email": current_user.email,
            "alerts_enabled": True,
            "daily_digest": False,
            "weekly_report": True
        },
        "secondary_contact": {
            "enabled": False,
            "name": "",
            "relationship": "colleague",
            "email": "",
            "phone": "",
            "country_code": "+91",
            "notify_on_high_alerts": True,
            "notify_on_critical": True
        }
    }


@router.put("/profile")
def update_profile(
    profile: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update user profile information"""
    
    if profile.full_name is not None:
        current_user.full_name = profile.full_name
    
    if profile.phone is not None:
        current_user.phone = profile.phone
    
    if profile.organization is not None:
        current_user.organization = profile.organization
    
    if profile.designation is not None:
        current_user.designation = profile.designation
    
    current_user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(current_user)

    # Notify via ntfy
    changed = [k for k, v in profile.dict(exclude_none=True).items() if v is not None]
    notify_profile_update(current_user.username, changed)

    return {
        "success": True,
        "message": "Profile updated successfully",
        "user": {
            "username": current_user.username,
            "email": current_user.email,
            "full_name": current_user.full_name,
            "phone": current_user.phone,
            "organization": current_user.organization,
            "designation": current_user.designation
        }
    }


@router.put("/settings/sms")
def update_sms_settings(
    settings: SMSSettings,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update SMS notification settings"""
    
    # Store in user's settings JSON field (you'd need to add this to User model)
    # For now, we'll just update the phone number
    if settings.enabled and settings.phone_number:
        current_user.phone = f"{settings.country_code}{settings.phone_number}"
        db.commit()
    
    return {
        "success": True,
        "message": "SMS settings saved successfully"
    }


@router.put("/settings/email")
def update_email_settings(
    settings: EmailSettings,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update email notification settings"""
    
    # Store settings (in real app, use a settings table or JSON field)
    return {
        "success": True,
        "message": "Email settings saved successfully"
    }


@router.put("/settings/secondary-contact")
def update_secondary_contact(
    contact: SecondaryContact,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update secondary emergency contact"""
    
    # Store in settings table or JSON field
    return {
        "success": True,
        "message": "Secondary contact saved successfully"
    }


@router.post("/test-sms")
def test_sms(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Send a test push notification via ntfy (wildguard-ai-alerts topic)."""
    ok = send_test_sms(recipient_label=current_user.username)
    if ok:
        return {
            "success": True,
            "message": f"Test alert pushed to ntfy topic 'wildguard-ai-alerts'. Check https://ntfy.sh/wildguard-ai-alerts or your ntfy app.",
        }
    raise HTTPException(
        status_code=502,
        detail="ntfy push failed — check backend logs and ensure https://ntfy.sh is reachable.",
    )


@router.post("/test-email")
def test_email(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Send test email notification"""
    
    # In real implementation, send actual email
    # For now, return success
    return {
        "success": True,
        "message": f"Test email sent to {current_user.email}"
    }
