"""
WildGuard AI - Authentication Service
- Admin:  Adithya10 / Adi@2003.  → no OTP, goes straight to dashboard
- Users:  register with email+password → ntfy push OTP → verify → dashboard
- All new registrations are appended to registered_users.json
"""
import json
import secrets
import requests
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional
from passlib.context import CryptContext
from sqlalchemy.orm import Session
from jose import JWTError, jwt
from app.core.config import settings
from app.models.models import User
import os
import logging

logger = logging.getLogger(__name__)

# ── Password hashing ────────────────────────────────────────────────
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ── Admin credentials ───────────────────────────────────────────────
ADMIN_USERNAME = "Adithya10"
ADMIN_PASSWORD = "Adi@2003."
ADMIN_EMAIL    = "[email protected]"

# ── OTP config ──────────────────────────────────────────────────────
OTP_EXPIRY_MINUTES = 10

# ── ntfy.sh push config ─────────────────────────────────────────────
NTFY_SERVER = os.getenv("NTFY_SERVER_URL", "https://ntfy.sh")
NTFY_TOPIC  = os.getenv("NTFY_TOPIC", "wildguard-ai-alerts")

# ── Registered users flat-file ──────────────────────────────────────
USERS_FILE = Path(__file__).resolve().parent.parent.parent / "registered_users.json"


def _load_users_file() -> dict:
    if USERS_FILE.exists():
        try:
            return json.loads(USERS_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"users": []}


def _save_users_file(data: dict):
    USERS_FILE.write_text(
        json.dumps(data, indent=2, ensure_ascii=False),
        encoding="utf-8"
    )


def append_user_to_file(username: str, password: str, email: str, role: str = "user"):
    """Append a newly registered user to registered_users.json."""
    data = _load_users_file()
    # avoid duplicates
    if not any(u["username"] == username for u in data["users"]):
        data["users"].append({
            "username": username,
            "password": password,         # plain text kept only in this local file
            "email": email,
            "role": role,
            "registered_at": datetime.utcnow().isoformat()
        })
        _save_users_file(data)
        logger.info(f"[users-file] Saved new user: {username}")


# ── Helpers ─────────────────────────────────────────────────────────
def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(username: str) -> str:
    expires_at = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode(
        {"sub": username, "exp": expires_at},
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )


def decode_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        return None
    username = payload.get("sub")
    return username if isinstance(username, str) else None


def generate_otp() -> str:
    return str(secrets.randbelow(1000000)).zfill(6)


def is_otp_valid(user: User) -> bool:
    if not user.otp or not user.otp_created_at:
        return False
    return datetime.utcnow() < user.otp_created_at + timedelta(minutes=OTP_EXPIRY_MINUTES)


# ── OTP delivery via ntfy.sh ────────────────────────────────────────
def send_otp_ntfy(username: str, otp: str, topic: str) -> bool:
    """
    Push OTP to a user-specific ntfy topic so only they receive it.
    Topic = wildguard-<username>  (e.g. wildguard-john42)
    User subscribes to https://ntfy.sh/wildguard-john42 on their phone.
    """
    url = f"{NTFY_SERVER}/{topic}"
    try:
        resp = requests.post(
            url,
            data=f"WildGuard AI verification code: {otp}\nExpires in {OTP_EXPIRY_MINUTES} minutes.",
            headers={
                "Title":    "WildGuard AI - Login OTP",
                "Priority": "high",
                "Tags":     "lock,wildguard",
            },
            timeout=8,
        )
        if resp.status_code in (200, 201, 204):
            logger.info(f"[ntfy] OTP sent to topic '{topic}' for user '{username}'")
            return True
        logger.warning(f"[ntfy] Push failed ({resp.status_code}) for topic '{topic}'")
    except Exception as e:
        logger.error(f"[ntfy] Exception sending OTP: {e}")

    # Fallback: log to console so dev can see it
    logger.info(f"[DEV-OTP] {username} -> {otp}  (ntfy topic: {topic})")
    return False


def notify_profile_update(username: str, fields_updated: list) -> bool:
    """Push a notification to wildguard-ai-alerts when a user updates their profile."""
    topic = NTFY_TOPIC  # wildguard-ai-alerts
    url   = f"{NTFY_SERVER}/{topic}"
    fields_str = ", ".join(fields_updated) if fields_updated else "profile"
    try:
        resp = requests.post(
            url,
            data=f"Profile updated by {username}\nFields changed: {fields_str}\nTime: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}",
            headers={
                "Title":    f"WildGuard AI — Profile Update: {username}",
                "Priority": "default",
                "Tags":     "bust_in_silhouette,pencil",
            },
            timeout=6,
        )
        return resp.status_code in (200, 201, 204)
    except Exception as e:
        logger.error(f"[ntfy] Profile update notify failed: {e}")
        return False


# ── Registration ─────────────────────────────────────────────────────
def register_user(db: Session, username: str, email: str, password: str) -> dict:
    """
    Register a new user.
    - Admin username  → no OTP, pre-verified, straight to login.
    - Everyone else   → OTP pushed to ntfy, must verify before login.
    """
    if db.query(User).filter(User.username == username).first():
        return {"success": False, "requires_otp": False,
                "message": "Username already taken."}

    if db.query(User).filter(User.email == email).first():
        return {"success": False, "requires_otp": False,
                "message": "Email already registered."}

    # ── Admin bypass ────────────────────────────────────────────────
    if username == ADMIN_USERNAME:
        user = User(
            username=username, email=email,
            hashed_password=hash_password(password),
            is_active=True, is_verified=True,
            otp=None, otp_created_at=None,
        )
        db.add(user); db.commit(); db.refresh(user)
        append_user_to_file(username, password, email, role="admin")
        return {
            "success": True, "requires_otp": False,
            "message": "Admin account ready. You can log in now.",
            "ntfy_topic": None,
        }

    # ── Regular user: OTP via ntfy ──────────────────────────────────
    otp   = generate_otp()
    topic = NTFY_TOPIC          # single shared topic: wildguard-ai-alerts

    user = User(
        username=username, email=email,
        hashed_password=hash_password(password),
        is_active=True, is_verified=False,
        otp=otp, otp_created_at=datetime.utcnow(),
    )
    db.add(user); db.commit(); db.refresh(user)
    append_user_to_file(username, password, email, role="user")

    send_otp_ntfy(username, otp, topic)

    return {
        "success": True, "requires_otp": True,
        "ntfy_topic": topic,
        "message": (
            f"Account created! Subscribe to ntfy topic "
            f"'{topic}' to receive your OTP, "
            f"then enter it below."
        ),
    }


# ── OTP verification ────────────────────────────────────────────────
def verify_otp(db: Session, username: str, otp: str) -> dict:
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return {"success": False, "message": "User not found."}
    if user.is_verified:
        return {"success": False, "message": "Account already verified."}
    if not is_otp_valid(user):
        return {"success": False, "message": "OTP expired. Request a new one."}
    if user.otp != otp:
        return {"success": False, "message": "Invalid OTP."}

    user.is_verified   = True
    user.otp           = None
    user.otp_created_at = None
    db.commit()
    logger.info(f"[auth] Verified: {username}")
    return {"success": True, "message": "Email verified! You can now log in."}


# ── Resend OTP ──────────────────────────────────────────────────────
def resend_otp(db: Session, username: str) -> dict:
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return {"success": False, "message": "User not found."}
    if user.is_verified:
        return {"success": False, "message": "Account already verified."}

    otp   = generate_otp()
    topic = NTFY_TOPIC          # single shared topic: wildguard-ai-alerts
    user.otp            = otp
    user.otp_created_at = datetime.utcnow()
    db.commit()

    send_otp_ntfy(username, otp, topic)
    return {"success": True, "message": f"New OTP pushed to ntfy topic '{topic}'."}


# ── Login ────────────────────────────────────────────────────────────
def authenticate_user(db: Session, username: str, password: str):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return None
    if not user.is_active:
        return None
    if not user.is_verified:
        logger.warning(f"[auth] Login blocked – unverified: {username}")
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user
