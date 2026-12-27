"""
Settings persistence service — read/write wildguard_settings.json
"""
import json, logging
from pathlib import Path
from app.core.config import settings

logger = logging.getLogger(__name__)

DEFAULTS = {
    "email": {
        "enabled": False,
        "smtp_email": "",
        "smtp_password": "",
        "email_to": "",
        "severities": ["HIGH", "MEDIUM"],
    },
    "sms": {
        "enabled": False,
        "phone": "",
        "carrier": "jio",
    },
    "escalation": {
        "enabled": True,
        "wait_minutes": 5,
        "max_count": 3,
        "ntfy_topic": "wildguard-escalation",
        "phone": "",
    },
    "scanner": {
        "enabled": False,
        "folder": "",
        "interval_seconds": 30,
    },
}


def _load() -> dict:
    p = settings.SETTINGS_FILE
    if p.exists():
        try:
            return json.loads(p.read_text())
        except Exception:
            pass
    return dict(DEFAULTS)


def _save(data: dict):
    settings.SETTINGS_FILE.write_text(json.dumps(data, indent=2))


def get_all() -> dict:
    return _load()


def get_section(section: str) -> dict:
    return _load().get(section, DEFAULTS.get(section, {}))


def save_section(section: str, data: dict):
    all_settings = _load()
    all_settings[section] = data
    _save(all_settings)


def apply_sms_settings(data: dict):
    save_section("sms", data)
    settings.SMS_ENABLED = data.get("enabled", False)
    settings.SMS_PHONE   = data.get("phone", "")
    settings.SMS_CARRIER = data.get("carrier", "jio")


def apply_email_settings(data: dict):
    save_section("email", data)
    settings.EMAIL_ENABLED   = data.get("enabled", False)
    settings.SMTP_EMAIL      = data.get("smtp_email", "")
    settings.SMTP_PASSWORD   = data.get("smtp_password", "")
    settings.EMAIL_TO        = data.get("email_to", "")
    settings.EMAIL_SEVERITIES= data.get("severities", ["HIGH", "MEDIUM"])


def apply_escalation_settings(data: dict):
    save_section("escalation", data)
    settings.ESCALATION_ENABLED       = data.get("enabled", True)
    settings.ESCALATION_WAIT_MINUTES  = data.get("wait_minutes", 5)
    settings.ESCALATION_NTFY_TOPIC    = data.get("ntfy_topic", "wildguard-escalation")
    settings.ESCALATION_PHONE         = data.get("phone", "")
