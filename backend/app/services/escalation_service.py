"""
Escalation Service — Re-alerts when HIGH alerts are not acknowledged
"""
import threading, logging, time, requests
from datetime import datetime, timedelta
from app.core.config import settings

logger = logging.getLogger(__name__)
_escalation_thread = None
_running = False


def _check_and_escalate():
    from app.database.session import SessionLocal
    from app.models.models import Alert

    db = SessionLocal()
    try:
        cutoff = datetime.utcnow() - timedelta(minutes=settings.ESCALATION_WAIT_MINUTES)
        unacked = db.query(Alert).filter(
            Alert.severity == "HIGH",
            Alert.is_acknowledged == False,
            Alert.created_at <= cutoff,
            Alert.escalation_count < settings.ESCALATION_MAX_COUNT
        ).all()

        for alert in unacked:
            alert.escalation_count += 1
            alert.escalated_at = datetime.utcnow()
            db.commit()

            species_d = alert.species_name.replace("_", " ").title()
            msg = (
                f"ESCALATION #{alert.escalation_count}\n\n"
                f"HIGH ALERT NOT ACKNOWLEDGED!\n"
                f"{species_d} intrusion has NOT been acknowledged\n"
                f"for {settings.ESCALATION_WAIT_MINUTES * alert.escalation_count} minutes.\n\n"
                f"Alert ID: #{alert.id}\n"
                f"Original time: {alert.created_at.strftime('%I:%M %p')}\n\n"
                f"IMMEDIATE ACTION REQUIRED!"
            )
            headers = {
                "Title": f"ESCALATED x{alert.escalation_count}: {species_d} UNACKNOWLEDGED!",
                "Priority": "urgent",
                "Tags": "rotating_light,warning",
                "X-Vibration": "0,3000,500,3000,500,3000",
            }
            try:
                url = f"{settings.NTFY_SERVER_URL}/{settings.ESCALATION_NTFY_TOPIC}"
                requests.post(url, data=msg.encode("utf-8"), headers=headers, timeout=5)
                logger.warning(f"Escalation #{alert.escalation_count} sent for alert #{alert.id}")
            except Exception as e:
                logger.error(f"Escalation ntfy failed: {e}")

    except Exception as e:
        logger.error(f"Escalation checker error: {e}")
    finally:
        db.close()


def _escalation_loop():
    while _running:
        try:
            _check_and_escalate()
        except Exception as e:
            logger.error(f"Escalation loop error: {e}")
        time.sleep(60)  # check every minute


def start_escalation_checker():
    global _escalation_thread, _running
    if not settings.ESCALATION_ENABLED:
        return
    _running = True
    _escalation_thread = threading.Thread(target=_escalation_loop, daemon=True)
    _escalation_thread.start()
    logger.info("Escalation checker started")


def stop_escalation_checker():
    global _running
    _running = False
