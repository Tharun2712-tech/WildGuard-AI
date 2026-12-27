import logging
from datetime import datetime
from typing import List, Dict, Optional
from sqlalchemy.orm import Session

from app.models.models import Alert, AlertConfiguration, DetectionEvent
from app.services.notification_service import NotificationService, SPECIES_META, DEFAULT_META

logger = logging.getLogger(__name__)

ACTION_MAP = {
    "HIGH":   "IMMEDIATE RESPONSE REQUIRED",
    "MEDIUM": "Monitor and prepare response",
    "LOW":    "Log and continue surveillance",
}


class AlertService:

    @classmethod
    def evaluate_and_create_alerts(
        cls,
        db:         Session,
        event:      DetectionEvent,
        detections: List[Dict]
    ) -> List[Alert]:
        if not detections:
            return []

        configs    = db.query(AlertConfiguration).filter(AlertConfiguration.is_enabled == True).all()
        config_map = {c.species_name.lower(): c for c in configs}

        # Group by species
        species_summary: Dict[str, Dict] = {}
        for d in detections:
            s = d["species"].lower()
            if s not in species_summary:
                species_summary[s] = {"count": 0, "max_conf": 0.0}
            species_summary[s]["count"] += 1
            if d["confidence"] > species_summary[s]["max_conf"]:
                species_summary[s]["max_conf"] = d["confidence"]

        created_alerts: List[Alert] = []
        time_str  = datetime.now().strftime("%I:%M %p on %b %d, %Y")
        hour      = datetime.utcnow().hour
        is_night  = (hour >= 18 or hour < 6)
        night_tag = " [NIGHT INTRUSION]" if is_night else ""

        for s_name, stats in species_summary.items():
            rule      = config_map.get(s_name)
            min_conf  = rule.min_confidence if rule else 0.40
            min_count = rule.min_count      if rule else 1
            severity  = rule.severity       if rule else (
                "HIGH" if event.risk_level == "HIGH" else "MEDIUM"
            )

            if stats["count"] < min_count or stats["max_conf"] < min_conf:
                continue

            meta            = SPECIES_META.get(s_name, DEFAULT_META)
            emoji           = meta["emoji"]
            action          = meta["action"]
            danger          = meta["danger"]
            species_display = s_name.replace("_", " ").title()
            plural          = "s" if stats["count"] > 1 else ""
            conf_pct        = round(stats["max_conf"] * 100)
            response_msg    = ACTION_MAP.get(severity, "Monitor situation")

            alert_msg = (
                f"{emoji} {danger}{night_tag} | "
                f"{stats['count']} {species_display}{plural} detected {action} | "
                f"📍 {event.location_tag} | "
                f"📷 {event.camera_id} | "
                f"🎯 Confidence: {conf_pct}% | "
                f"🕐 {time_str} | "
                f"⚡ {response_msg}"
            )

            alert = Alert(
                event_id        = event.id,
                species_name    = s_name,
                severity        = severity,
                message         = alert_msg,
                is_acknowledged = False,
                created_at      = datetime.utcnow()
            )
            db.add(alert)
            created_alerts.append(alert)

            # 1. ntfy push notification
            try:
                NotificationService.send_alert_notification(
                    species_name=s_name, severity=severity,
                    count=stats["count"], confidence=stats["max_conf"],
                    location=event.location_tag, camera_id=event.camera_id,
                    event_id=event.id, annotated_image_url=event.annotated_path
                )
            except Exception as e:
                logger.error(f"Push notification failed: {e}")

            # 2. SMS alert
            try:
                from app.services.sms_service import send_sms_alert
                send_sms_alert(
                    species=s_name, severity=severity,
                    location=event.location_tag, camera_id=event.camera_id,
                    confidence=stats["max_conf"],
                )
            except Exception as e:
                logger.error(f"SMS alert failed: {e}")

            # 3. Email alert
            try:
                from app.services.email_service import send_alert_email
                from app.core.config import settings as _settings
                annotated_path = None
                if event.annotated_path:
                    p = _settings.ANNOTATED_DIR / event.annotated_path.split("/")[-1]
                    if p.exists():
                        annotated_path = p
                send_alert_email(
                    species=s_name, severity=severity,
                    confidence=stats["max_conf"],
                    location=event.location_tag, camera_id=event.camera_id,
                    event_id=event.id, annotated_image_path=annotated_path,
                )
            except Exception as e:
                logger.error(f"Email alert failed: {e}")

            # 4. Forest Department notification (Karnataka) for human-threat animals
            try:
                from app.services.forest_dept_service import notify_forest_department, is_human_threat
                if is_human_threat(s_name):
                    fd_result = notify_forest_department(
                        species=s_name, severity=severity,
                        confidence=stats["max_conf"],
                        location=event.location_tag,
                        camera_id=event.camera_id,
                        event_id=event.id,
                    )
                    logger.warning(
                        f"[FOREST DEPT NOTIFIED - DEMO] {s_name.upper()} | "
                        f"Zone: {fd_result.get('zone')} | "
                        f"District: {fd_result.get('district')} | "
                        f"Response: {fd_result.get('response')} | "
                        f"Nearby: {', '.join(fd_result.get('nearby_villages', [])[:2])}"
                    )
            except Exception as e:
                logger.error(f"Forest dept notification failed: {e}")

        if created_alerts:
            db.commit()
            for a in created_alerts:
                db.refresh(a)

        return created_alerts

    @classmethod
    def acknowledge_alert(
        cls,
        db:              Session,
        alert_id:        int,
        acknowledged_by: str = "Admin Operator"
    ) -> Optional[Alert]:
        alert = db.query(Alert).filter(Alert.id == alert_id).first()
        if alert:
            alert.is_acknowledged = True
            alert.acknowledged_at = datetime.utcnow()
            alert.acknowledged_by = acknowledged_by
            db.commit()
            db.refresh(alert)
        return alert
