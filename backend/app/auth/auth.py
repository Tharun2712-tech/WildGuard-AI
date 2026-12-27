"""
Authentication Module — Feature 1
JWT-based login with 2-step OTP verification via ntfy.sh
"""
import logging
import random
import time
from datetime import datetime, timedelta
from typing import Optional, Dict

import requests
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.session import get_db
from app.models.models import User

logger = logging.getLogger(__name__)

# ── Password hashing ──
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ── JWT bearer scheme ──
bearer_scheme = HTTPBearer(auto_error=False)

# ── In-memory OTP store: { username: { code, expires_at } } ──
_otp_store: Dict[str, Dict] = {}

# ── OTP expiry in seconds ──
OTP_TTL = 300  # 5 minutes


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_jwt_token(username: str) -> str:
    expire = datetime.utcnow() + timedelta(hours=settings.JWT_EXPIRE_HOURS)
    payload = {"sub": username, "exp": expire}
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_jwt_token(token: str) -> Optional[str]:
    """Returns username from token, or None if invalid/expired."""
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        return payload.get("sub")
    except JWTError:
        return None


def generate_otp(username: str) -> str:
    """Generate a 6-digit OTP, store it, return the code."""
    code = str(random.randint(100000, 999999))
    _otp_store[username] = {
        "code": code,
        "expires_at": time.time() + OTP_TTL,
    }
    return code


def verify_otp(username: str, code: str) -> bool:
    """Verify the OTP. Returns True and clears store on success."""
    entry = _otp_store.get(username)
    if not entry:
        return False
    if time.time() > entry["expires_at"]:
        _otp_store.pop(username, None)
        return False
    if entry["code"] != code.strip():
        return False
    _otp_store.pop(username, None)
    return True


def send_otp_notification(username: str, code: str) -> bool:
    """Send OTP to ntfy topic."""
    try:
        ntfy_url = f"{settings.NTFY_SERVER_URL}/{settings.NTFY_TOPIC}"
        body = f"Your WildGuard login code is: {code}\nValid for 5 minutes.\nUsername: {username}"
        headers = {
            "Title":    "WildGuard Login OTP",
            "Priority": "high",
            "Tags":     "key,lock",
        }
        resp = requests.post(ntfy_url, data=body.encode("utf-8"), headers=headers, timeout=5)
        return resp.status_code == 200
    except Exception as e:
        logger.error(f"OTP notification failed: {e}")
        return False


def get_user(db: Session, username: str) -> Optional[User]:
    return db.query(User).filter(User.username == username).first()


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """FastAPI dependency — returns authenticated user or raises 401."""
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    username = decode_jwt_token(credentials.credentials)
    if not username:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = get_user(db, username)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive.",
        )
    return user


def get_current_user_optional(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Optional[User]:
    """Like get_current_user but returns None instead of raising."""
    if not credentials:
        return None
    username = decode_jwt_token(credentials.credentials)
    if not username:
        return None
    return get_user(db, username)
