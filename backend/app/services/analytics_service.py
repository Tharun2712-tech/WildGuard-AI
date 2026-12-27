from datetime import datetime, timedelta
from typing import Dict, List, Any
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from app.models.models import DetectionEvent, DetectionDetail, Alert, Species
from app.services.risk_engine import SPECIES_HAZARD_MAP

class AnalyticsService:
    """Computes summary, species distribution, and timeline aggregations."""

    @classmethod
    def get_summary(cls, db: Session) -> Dict[str, Any]:
        total_events = db.query(DetectionEvent).count()
        total_animals = db.query(DetectionDetail).count()
        
        high_risk_events = db.query(DetectionEvent).filter(DetectionEvent.risk_level == "HIGH").count()
        medium_risk_events = db.query(DetectionEvent).filter(DetectionEvent.risk_level == "MEDIUM").count()
        low_risk_events = db.query(DetectionEvent).filter(DetectionEvent.risk_level == "LOW").count()
        
        active_alerts = db.query(Alert).filter(Alert.is_acknowledged == False).count()

        # Species breakdown for summary
        species_counts = (
            db.query(DetectionDetail.species_name, func.count(DetectionDetail.id).label("count"))
            .group_by(DetectionDetail.species_name)
            .order_by(desc("count"))
            .all()
        )

        breakdown = []
        for s_name, count in species_counts:
            pct = round((count / total_animals * 100), 1) if total_animals > 0 else 0.0
            hazard = SPECIES_HAZARD_MAP.get(s_name.lower(), {}).get("hazard", "MEDIUM")
            breakdown.append({
                "species_name": s_name,
                "count": count,
                "percentage": pct,
                "hazard_level": hazard
            })

        return {
            "total_events": total_events,
            "total_animals_detected": total_animals,
            "high_risk_events": high_risk_events,
            "medium_risk_events": medium_risk_events,
            "low_risk_events": low_risk_events,
            "active_alerts_count": active_alerts,
            "species_breakdown": breakdown
        }

    @classmethod
    def get_species_stats(cls, db: Session) -> List[Dict[str, Any]]:
        total_animals = db.query(DetectionDetail).count()
        species_counts = (
            db.query(DetectionDetail.species_name, func.count(DetectionDetail.id).label("count"))
            .group_by(DetectionDetail.species_name)
            .order_by(desc("count"))
            .all()
        )

        results = []
        for s_name, count in species_counts:
            pct = round((count / total_animals * 100), 1) if total_animals > 0 else 0.0
            hazard = SPECIES_HAZARD_MAP.get(s_name.lower(), {}).get("hazard", "MEDIUM")
            results.append({
                "species_name": s_name,
                "count": count,
                "percentage": pct,
                "hazard_level": hazard
            })
        return results

    @classmethod
    def get_timeline(cls, db: Session, days: int = 7) -> List[Dict[str, Any]]:
        """Aggregates daily detection volume and high-risk events over the last N days."""
        now = datetime.utcnow()
        start_date = now - timedelta(days=days - 1)
        
        events = (
            db.query(DetectionEvent)
            .filter(DetectionEvent.timestamp >= start_date.replace(hour=0, minute=0, second=0))
            .order_by(DetectionEvent.timestamp.asc())
            .all()
        )

        # Pre-populate map of all days in interval
        daily_map: Dict[str, Dict[str, int]] = {}
        for i in range(days):
            d = (start_date + timedelta(days=i)).strftime("%b %d")
            daily_map[d] = {"timestamp_label": d, "total_count": 0, "high_risk_count": 0}

        for ev in events:
            d_str = ev.timestamp.strftime("%b %d")
            if d_str in daily_map:
                daily_map[d_str]["total_count"] += ev.total_detections
                if ev.risk_level == "HIGH":
                    daily_map[d_str]["high_risk_count"] += 1

        return list(daily_map.values())

