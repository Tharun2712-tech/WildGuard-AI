"""
SMS Alert Service
-----------------
Delivers SMS-style alerts via ntfy.sh push notifications.
No Twilio account or SMTP credentials required — ntfy is free and instant.

Subscribe on your phone:  https://ntfy.sh/wildguard-ai-alerts
"""
import logging
import requests
from datetime import datetime
from app.core.config import settings

logger = logging.getLogger(__name__)

NTFY_SERVER = settings.NTFY_SERVER_URL   # https://ntfy.sh
NTFY_TOPIC  = settings.NTFY_TOPIC        # wildguard-ai-alerts


def _push(title: str, body: str, priority: str = "high", tags: str = "bell") -> bool:
    """Send a push notification via ntfy.sh."""
    url = f"{NTFY_SERVER}/{NTFY_TOPIC}"
    # ntfy Title header must be ASCII — strip any emoji/non-ASCII chars
    safe_title = title.encode("ascii", errors="ignore").decode("ascii").strip()
    try:
        resp = requests.post(
            url,
            data=body.encode("utf-8"),
            headers={
                "Title":    safe_title,
                "Priority": priority,
                "Tags":     tags,
            },
            timeout=8,
        )
        ok = resp.status_code in (200, 201, 204)
        if ok:
            logger.info(f"[sms-service] ntfy push sent → {url}")
        else:
            logger.warning(f"[sms-service] ntfy returned {resp.status_code}")
        return ok
    except Exception as e:
        logger.error(f"[sms-service] ntfy push failed: {e}")
        return False


def send_sms_alert(
    species: str,
    severity: str,
    location: str,
    camera_id: str,
    confidence: float,
) -> bool:
    """Send a wildlife-detection SMS-style alert via ntfy push."""
    time_str  = datetime.now().strftime("%I:%M %p, %d %b %Y")
    species_d = species.replace("_", " ").title()
    conf_pct  = round(confidence * 100)

    title = f"🚨 WildGuard {severity}: {species_d}"
    body  = (
        f"{severity} WILDLIFE ALERT\n"
        f"Species  : {species_d}\n"
        f"Location : {location}\n"
        f"Camera   : {camera_id}\n"
        f"Confidence: {conf_pct}%\n"
        f"Time     : {time_str}"
    )

    priority = "urgent" if severity in ("HIGH", "CRITICAL") else "high"
    tags     = "rotating_light,india" if severity in ("HIGH", "CRITICAL") else "warning,india"

    return _push(title, body, priority, tags)


def send_test_sms(recipient_label: str = "admin") -> bool:
    """Send a test push notification to verify delivery."""
    time_str = datetime.now().strftime("%I:%M %p, %d %b %Y")
    title = "✅ WildGuard AI — Test Alert"
    body  = (
        f"Test notification received!\n"
        f"System  : WildGuard AI\n"
        f"Topic   : {NTFY_TOPIC}\n"
        f"User    : {recipient_label}\n"
        f"Time    : {time_str}\n"
        f"Status  : All systems operational"
    )
    return _push(title, body, priority="default", tags="white_check_mark,bell")
