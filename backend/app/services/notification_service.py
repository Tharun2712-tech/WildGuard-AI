import requests
import logging
from typing import Optional, Dict, Any
from datetime import datetime

from app.core.config import settings
from app.services.audio_generator import get_audio_generator

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────────────────────
# Species display metadata
# ─────────────────────────────────────────────────────────────
SPECIES_META = {
    "elephant":   { "emoji": "🐘", "danger": "CRITICAL DANGER",  "ntfy_tag": "elephant,rotating_light",   "action": "entering field boundary" },
    "leopard":    { "emoji": "🐆", "danger": "CRITICAL DANGER",  "ntfy_tag": "leopard,rotating_light",    "action": "detected near perimeter"  },
    "tiger":      { "emoji": "🐅", "danger": "CRITICAL DANGER",  "ntfy_tag": "tiger,rotating_light",      "action": "detected near perimeter"  },
    "lion":       { "emoji": "🦁", "danger": "CRITICAL DANGER",  "ntfy_tag": "lion,rotating_light",       "action": "entering field boundary"  },
    "bear":       { "emoji": "🐻", "danger": "CRITICAL DANGER",  "ntfy_tag": "bear,rotating_light",       "action": "approaching field"        },
    "wolf":       { "emoji": "🐺", "danger": "HIGH ALERT",       "ntfy_tag": "wolf,warning",              "action": "entering field boundary"  },
    "crocodile":  { "emoji": "🐊", "danger": "CRITICAL DANGER",  "ntfy_tag": "crocodile,rotating_light",  "action": "detected at water source" },
    "hyena":      { "emoji": "🦴", "danger": "HIGH ALERT",       "ntfy_tag": "warning,rotating_light",    "action": "approaching livestock"    },
    "wild_boar":  { "emoji": "🐗", "danger": "MEDIUM ALERT",     "ntfy_tag": "boar,warning",              "action": "entering crop field"      },
    "buffalo":    { "emoji": "🐃", "danger": "MEDIUM ALERT",     "ntfy_tag": "warning",                   "action": "crossing field boundary"  },
    "jackal":     { "emoji": "🦊", "danger": "MEDIUM ALERT",     "ntfy_tag": "warning",                   "action": "near livestock zone"      },
    "monkey":     { "emoji": "🐒", "danger": "LOW ALERT",        "ntfy_tag": "monkey,bell",               "action": "entering crop area"       },
    "deer":       { "emoji": "🦌", "danger": "LOW ALERT",        "ntfy_tag": "deer,bell",                 "action": "grazing in field"         },
    "fox":        { "emoji": "🦊", "danger": "LOW ALERT",        "ntfy_tag": "bell",                      "action": "near poultry zone"        },
    "rabbit":     { "emoji": "🐇", "danger": "LOW ALERT",        "ntfy_tag": "bell",                      "action": "in crop field"            },
    "peacock":    { "emoji": "🦚", "danger": "LOW ALERT",        "ntfy_tag": "bell",                      "action": "in crop field"            },
    "zebra":      { "emoji": "🦓", "danger": "MEDIUM ALERT",     "ntfy_tag": "warning",                   "action": "crossing field boundary"  },
    "giraffe":    { "emoji": "🦒", "danger": "MEDIUM ALERT",     "ntfy_tag": "warning",                   "action": "entering field boundary"  },
    "rhino":      { "emoji": "🦏", "danger": "CRITICAL DANGER",  "ntfy_tag": "rotating_light",            "action": "entering field boundary"  },
    "hippo":      { "emoji": "🦛", "danger": "CRITICAL DANGER",  "ntfy_tag": "rotating_light",            "action": "near water source"        },
    "cheetah":    { "emoji": "🐆", "danger": "CRITICAL DANGER",  "ntfy_tag": "rotating_light",            "action": "detected near perimeter"  },
    "gorilla":    { "emoji": "🦍", "danger": "HIGH ALERT",       "ntfy_tag": "warning",                   "action": "near settlement boundary" },
    "snake":      { "emoji": "🐍", "danger": "HIGH ALERT",       "ntfy_tag": "warning",                   "action": "detected in field"        },
    "komodo":     { "emoji": "🦎", "danger": "HIGH ALERT",       "ntfy_tag": "warning",                   "action": "detected near path"       },
}

DEFAULT_META = { "emoji": "⚠️", "danger": "ALERT", "ntfy_tag": "warning", "action": "detected in field" }

# ntfy.sh priority per severity
PRIORITY_MAP = {
    "HIGH":   "urgent",   # max — phone rings even on silent
    "MEDIUM": "high",     # pops up immediately
    "LOW":    "default",  # normal notification
}

# ntfy.sh sound names (supported by ntfy Android & iOS app)
# Android: maps to system notification sounds
# iOS: maps to UNNotificationSound
SOUND_MAP = {
    "HIGH":   "alarm",       # loud alarm — plays even on silent (urgent priority) + 3 sec vibration
    "MEDIUM": "warning",     # distinct warning tone + pulsing vibration
    "LOW":    "default",     # default notification chime
}


class NotificationService:
    """
    Sends specific per-animal, per-camera, per-location push notifications
    via ntfy.sh when wildlife intrusions are detected.
    """

    @classmethod
    def send_alert_notification(
        cls,
        species_name:        str,
        severity:            str,
        count:               int,
        confidence:          float,
        location:            str,
        camera_id:           str,
        event_id:            int,
        annotated_image_url: Optional[str] = None
    ) -> bool:

        if not settings.ENABLE_PUSH_NOTIFICATIONS:
            return False

        if severity not in settings.NOTIFICATION_SEVERITIES:
            return False

        meta     = SPECIES_META.get(species_name.lower(), DEFAULT_META)
        emoji    = meta["emoji"]
        danger   = meta["danger"]
        action   = meta["action"]
        tags     = meta["ntfy_tag"]
        priority = PRIORITY_MAP.get(severity.upper(), "default")
        sound    = SOUND_MAP.get(severity.upper(), "notification")

        species_display = species_name.replace("_", " ").title()
        plural          = "s" if count > 1 else ""
        conf_pct        = round(confidence * 100)
        time_str        = datetime.now().strftime("%I:%M %p")

        # Headers must be ASCII-safe — no emoji (latin-1 limit in HTTP headers)
        # Keep emoji only in the body
        title = (
            f"[{severity}] {count} {species_display}{plural} {action}!"
        )

        # Full context in body — emoji are fine here (sent as UTF-8 bytes)
        body = (
            f"{emoji} {danger}\n"
            f"\n"
            f"ALERT: {count} {species_display}{plural} {action}\n"
            f"\n"
            f"Location  : {location}\n"
            f"Camera    : {camera_id}\n"
            f"Species   : {species_display} x {count}\n"
            f"Confidence: {conf_pct}%\n"
            f"Risk Level: {severity}\n"
            f"Time      : {time_str}\n"
            f"Event ID  : #{event_id}\n"
            f"\n"
            f"{'ACTION REQUIRED: Evacuate area and alert field rangers!' if severity == 'HIGH' else 'WARNING: Monitor situation and prepare response team.' if severity == 'MEDIUM' else 'INFO: Log incident and continue monitoring.'}"
        )

        ntfy_url = f"{settings.NTFY_SERVER_URL}/{settings.NTFY_TOPIC}"

        # All header values must be ASCII — no emoji allowed in headers
        headers = {
            "Title":    title,
            "Priority": priority,
            "Tags":     meta["ntfy_tag"],   # e.g. "elephant,rotating_light" — ASCII safe
            "Actions":  "view, Open Dashboard, http://localhost:5173/monitoring, clear=true; view, View History, http://localhost:5173/history, clear=false",
        }
        
        # Use built-in sound (plays automatically)
        sound_builtin = SOUND_MAP.get(severity.upper(), "default")
        headers["Sound"] = sound_builtin
        
        # Add custom vibration pattern for HIGH and MEDIUM alerts
        if severity == "HIGH":
            # Single long 3-second vibration
            headers["X-Vibration"] = "0,3000"  # wait 0ms, vibrate 3000ms (3 seconds)
        elif severity == "MEDIUM":
            # Pulsing pattern for 3 seconds total: pulse 5 times (500ms on, 100ms off)
            headers["X-Vibration"] = "0,500,100,500,100,500,100,500,100,500"

        # Attach annotated image if available
        if annotated_image_url:
            if annotated_image_url.startswith("/static"):
                full_img_url = f"http://127.0.0.1:8000{annotated_image_url}"
                headers["Attach"]   = full_img_url
                headers["Filename"] = f"intrusion_event_{event_id}_{species_name}.jpg"

        try:
            response = requests.post(
                ntfy_url,
                data=body.encode("utf-8"),
                headers=headers,
                timeout=5
            )
            if response.status_code == 200:
                logger.info(
                    f"✅ Intrusion alert sent: {species_display} × {count} "
                    f"at {location} ({camera_id}) — {severity} [Event #{event_id}]"
                )
                return True
            else:
                logger.error(f"❌ ntfy error {response.status_code}: {response.text}")
                return False

        except requests.exceptions.RequestException as e:
            logger.error(f"❌ Network error sending notification: {e}")
            return False
        except Exception as e:
            logger.error(f"❌ Unexpected notification error: {e}")
            return False

    @classmethod
    def test_notification(cls) -> Dict[str, Any]:
        """Send a realistic test notification."""
        result = cls.send_alert_notification(
            species_name        = "elephant",
            severity            = "HIGH",
            count               = 2,
            confidence          = 0.91,
            location            = "Agricultural Buffer Zone B",
            camera_id           = "CAM-TRAP-04",
            event_id            = 0,
            annotated_image_url = None
        )
        return {
            "status":      "success" if result else "failed",
            "message":     "Test intrusion alert sent" if result else "Failed to send",
            "ntfy_topic":  settings.NTFY_TOPIC,
            "ntfy_server": settings.NTFY_SERVER_URL,
            "enabled":     settings.ENABLE_PUSH_NOTIFICATIONS,
            "example_title": "[HIGH] 2 Elephants entering field boundary!",
        }
