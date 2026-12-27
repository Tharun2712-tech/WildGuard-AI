"""
Auto-Scan Folder Service — Watches a folder for new images and auto-detects
"""
import threading, logging, time, shutil
from pathlib import Path
from datetime import datetime
from typing import Set
from app.core.config import settings

logger = logging.getLogger(__name__)

SUPPORTED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}

class FolderScanner:
    def __init__(self):
        self.watching         = False
        self.folder: Path     = None
        self.processed: Set   = set()
        self._thread          = None
        self.last_scan        = None
        self.images_processed = 0
        self.last_error       = None

    def start(self, folder_path: str) -> dict:
        folder = Path(folder_path)
        if not folder.exists():
            return {"success": False, "error": f"Folder not found: {folder_path}"}
        if self.watching:
            self.stop()
        self.folder    = folder
        self.watching  = True
        self._thread   = threading.Thread(target=self._scan_loop, daemon=True)
        self._thread.start()
        logger.info(f"Auto-scan started on: {folder_path}")
        return {"success": True, "folder": str(folder)}

    def stop(self):
        self.watching = False
        logger.info("Auto-scan stopped")

    def status(self) -> dict:
        return {
            "active":           self.watching,
            "folder":           str(self.folder) if self.folder else None,
            "last_scan":        self.last_scan.isoformat() if self.last_scan else None,
            "images_processed": self.images_processed,
            "last_error":       self.last_error,
        }

    def _scan_loop(self):
        while self.watching:
            try:
                self._scan_once()
            except Exception as e:
                self.last_error = str(e)
                logger.error(f"Scan error: {e}")
            time.sleep(settings.SCAN_INTERVAL_SECONDS)

    def _scan_once(self):
        if not self.folder or not self.folder.exists():
            return

        self.last_scan = datetime.utcnow()

        for img_path in self.folder.iterdir():
            if img_path.suffix.lower() not in SUPPORTED_EXTS:
                continue
            if str(img_path) in self.processed:
                continue

            self.processed.add(str(img_path))
            try:
                self._process_image(img_path)
                self.images_processed += 1
            except Exception as e:
                logger.error(f"Failed to process {img_path.name}: {e}")

    def _process_image(self, img_path: Path):
        """Copy image to uploads and run detection"""
        from app.ml.detector import detector_instance
        from app.database.session import SessionLocal
        from app.models.models import DetectionEvent, DetectionDetail, Species
        from app.services.alert_service import AlertService
        from app.services.risk_engine import WildlifeRiskEngine

        timestamp_str = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
        dest_name     = f"scan_{timestamp_str}_{img_path.name}"
        dest_path     = settings.UPLOAD_DIR / dest_name
        shutil.copy2(str(img_path), str(dest_path))

        annotated_name = f"annotated_scan_{timestamp_str}_{img_path.stem}.jpg"
        annotated_path = settings.ANNOTATED_DIR / annotated_name

        raw_detections = detector_instance.detect(
            image_path=dest_path,
            annotated_output_path=annotated_path,
            conf_threshold=settings.DEFAULT_CONFIDENCE_THRESHOLD
        )

        risk_level, risk_reason = WildlifeRiskEngine.evaluate_risk(
            detections=raw_detections, event_time=datetime.utcnow()
        )

        db = SessionLocal()
        try:
            event = DetectionEvent(
                filename         = img_path.name,
                image_path       = f"/static/uploads/{dest_name}",
                annotated_path   = f"/static/annotated/{annotated_name}",
                timestamp        = datetime.utcnow(),
                total_detections = len(raw_detections),
                risk_level       = risk_level,
                risk_reason      = risk_reason,
                location_tag     = "Auto-Scan",
                camera_id        = "AUTO-SCAN"
            )
            db.add(event)
            db.commit()
            db.refresh(event)

            for det in raw_detections:
                s_name = det["species"].lower()
                sp     = db.query(Species).filter(Species.name == s_name).first()
                if not sp:
                    sp = Species(name=s_name, hazard_level="MEDIUM", description=f"Auto: {s_name}")
                    db.add(sp); db.commit()
                db.add(DetectionDetail(
                    event_id=event.id, species_name=s_name,
                    confidence=det["confidence"],
                    bbox_x1=det["bbox"]["x1"], bbox_y1=det["bbox"]["y1"],
                    bbox_x2=det["bbox"]["x2"], bbox_y2=det["bbox"]["y2"]
                ))
            db.commit()
            AlertService.evaluate_and_create_alerts(db=db, event=event, detections=raw_detections)
            logger.info(f"Auto-scan processed: {img_path.name} → {len(raw_detections)} detections")
        finally:
            db.close()


# Global singleton
folder_scanner = FolderScanner()
