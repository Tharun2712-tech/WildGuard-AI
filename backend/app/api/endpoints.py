import os
import math
import uuid
import shutil
from datetime import datetime
from pathlib import Path
from typing import List, Optional, Dict, Tuple, Literal
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, Response, status
from fastapi.security import OAuth2PasswordBearer
from starlette.concurrency import run_in_threadpool
from sqlalchemy.orm import Session
from sqlalchemy import desc, text

from app.core.config import settings
from app.database.session import get_db
from app.models.models import DetectionEvent, DetectionDetail, Alert, AlertConfiguration, Species, User
from app.schemas.schemas import (
    DetectionResponse, DetectionEventOut, AnalyticsSummary,
    SpeciesStat, TimelineStat, AlertOut, AlertAcknowledgeRequest,
    AlertConfigItem, AlertConfigUpdate,
)
from app.ml.detector import detector_instance
from app.services.risk_engine import WildlifeRiskEngine
from app.services.alert_service import AlertService
from app.services.analytics_service import AnalyticsService
from app.services.notification_service import NotificationService
from app.services.behavior_service import classify_behavior
from app.services.folder_scanner import folder_scanner
from app.services.auth_service import verify_password, create_access_token, decode_token
from app.services.forest_dept_service import notify_forest_department, is_human_threat
from app.services.settings_service import (
    get_all as settings_get_all,
    get_section,
    save_section,
    apply_sms_settings,
    apply_email_settings,
    apply_escalation_settings,
)

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".webm", ".mkv", ".flv", ".wmv"}
ALLOWED_EXTENSIONS       = ALLOWED_IMAGE_EXTENSIONS | ALLOWED_VIDEO_EXTENSIONS
MAX_FILE_SIZE            = 100 * 1024 * 1024


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    username = decode_token(token)
    if not username:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = db.query(User).filter(User.username == username).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")
    return user


def extract_frames_from_video(video_path: Path, output_dir: Path, max_frames: int = 10) -> List[Path]:
    import cv2
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        return []
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    if total_frames <= 0:
        cap.release()
        return []
    num_samples = min(max_frames * 3, max(20, total_frames // 10))
    sample_positions = [i / (num_samples - 1) for i in range(num_samples)] if num_samples > 1 else [0.5]
    scored_frames = []
    for pos in sample_positions:
        frame_idx = int(total_frames * pos)
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
        ret, frame = cap.read()
        if not ret or frame is None:
            continue
        gray  = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        score = cv2.Laplacian(gray, cv2.CV_64F).var()
        scored_frames.append((score, frame_idx, frame.copy()))
    cap.release()
    if not scored_frames:
        return []
    scored_frames.sort(key=lambda x: x[0], reverse=True)
    top_frames = scored_frames[:max_frames]
    output_dir.mkdir(parents=True, exist_ok=True)
    saved_paths = []
    for i, (score, frame_idx, frame) in enumerate(top_frames):
        frame_path = output_dir / f"frame_{i:03d}_{frame_idx}.jpg"
        import cv2 as _cv2
        _cv2.imwrite(str(frame_path), frame)
        saved_paths.append(frame_path)
    return saved_paths


def extract_best_frame_from_video(video_path: Path, output_path: Path) -> bool:
    frames = extract_frames_from_video(video_path, output_path.parent, max_frames=1)
    if not frames:
        return False
    shutil.copy(str(frames[0]), str(output_path))
    return True


def extract_timestamped_frames_from_video(
    video_path: Path,
    output_dir: Path,
    sample_interval_seconds: float = 1.0,
) -> List[Tuple[Path, float]]:
    import cv2

    if sample_interval_seconds <= 0:
        raise ValueError("sample_interval_seconds must be greater than zero.")

    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        cap.release()
        return []

    output_dir.mkdir(parents=True, exist_ok=True)
    frames: List[Tuple[Path, float]] = []
    try:
        fps = float(cap.get(cv2.CAP_PROP_FPS))
        if not math.isfinite(fps) or fps <= 0:
            return []

        frame_interval = max(1, round(fps * sample_interval_seconds))
        frame_index = 0
        while True:
            success, frame = cap.read()
            if not success:
                break
            if frame_index % frame_interval == 0:
                timestamp_seconds = frame_index / fps
                frame_path = output_dir / f"frame_{frame_index:08d}.jpg"
                if not cv2.imwrite(str(frame_path), frame):
                    raise OSError(f"Could not save extracted video frame {frame_index}.")
                frames.append((frame_path, timestamp_seconds))
            frame_index += 1
    finally:
        cap.release()

    return frames


def capture_stream_frame(stream_url: str, stream_type: str) -> bytes:
    import cv2
    import numpy as np

    stream_url = stream_url.strip()
    try:
        parsed_url = urlsplit(stream_url)
    except ValueError as error:
        raise HTTPException(status_code=422, detail="The stream URL is invalid.") from error

    allowed_schemes = {
        "rtsp": {"rtsp", "rtsps"},
        "http": {"http", "https"},
        "hls": {"http", "https"},
    }
    if stream_type not in allowed_schemes or parsed_url.scheme.lower() not in allowed_schemes[stream_type]:
        raise HTTPException(status_code=422, detail=f"The URL scheme is not valid for {stream_type.upper()}.")
    if not parsed_url.netloc:
        raise HTTPException(status_code=422, detail="The stream URL must include a host.")

    if stream_type == "http":
        try:
            request = Request(stream_url, headers={"User-Agent": "WildGuard-AI"})
            with urlopen(request, timeout=8) as response:
                content_type = response.headers.get_content_type()
                if content_type.startswith("image/"):
                    image_bytes = response.read(10 * 1024 * 1024 + 1)
                    if len(image_bytes) > 10 * 1024 * 1024:
                        raise HTTPException(status_code=413, detail="The stream snapshot exceeds the 10 MB limit.")
                    frame = cv2.imdecode(np.frombuffer(image_bytes, dtype=np.uint8), cv2.IMREAD_COLOR)
                    if frame is None:
                        raise HTTPException(status_code=422, detail="The snapshot URL did not return a readable image.")
                    encoded_success, encoded = cv2.imencode(".jpg", frame)
                    if not encoded_success:
                        raise HTTPException(status_code=502, detail="Could not encode the stream snapshot.")
                    return encoded.tobytes()
        except HTTPException:
            raise
        except HTTPError as error:
            raise HTTPException(
                status_code=502,
                detail=f"The snapshot server returned HTTP {error.code}.",
            ) from error
        except (URLError, TimeoutError, OSError) as error:
            raise HTTPException(status_code=502, detail="Could not retrieve the HTTP(S) stream frame.") from error

    cap = cv2.VideoCapture()
    try:
        opened = cap.open(
            stream_url,
            cv2.CAP_FFMPEG,
            [
                cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 8000,
                cv2.CAP_PROP_READ_TIMEOUT_MSEC, 8000,
            ],
        )
        if not opened:
            raise HTTPException(status_code=502, detail=f"Could not open the {stream_type.upper()} stream.")

        success, frame = cap.read()
        if not success or frame is None:
            raise HTTPException(status_code=502, detail=f"Could not read a frame from the {stream_type.upper()} stream.")
        encoded_success, encoded = cv2.imencode(".jpg", frame)
        if not encoded_success:
            raise HTTPException(status_code=502, detail="Could not encode the captured stream frame.")
        return encoded.tobytes()
    except cv2.error as error:
        raise HTTPException(status_code=502, detail=f"Could not capture a frame from the {stream_type.upper()} stream.") from error
    finally:
        cap.release()


# ==================== AUTH ENDPOINTS ====================

@router.post("/auth/login", tags=["Auth"])
def auth_login(username: str = Form(...), password: str = Form(...), db: Session = Depends(get_db)):
    """Login with username and password — returns JWT token immediately (no OTP)."""
    user = db.query(User).filter(User.username == username).first()
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")
    token = create_access_token(user.username)
    return {"access_token": token, "token_type": "bearer", "username": user.username}


@router.get("/auth/me", tags=["Auth"])
def auth_me(current_user: User = Depends(get_current_user)):
    return {"username": current_user.username, "is_active": current_user.is_active}


@router.post("/auth/logout", tags=["Auth"])
def auth_logout():
    return {"message": "Logged out successfully"}


# ==================== SYSTEM ENDPOINTS ====================

@router.get("/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {str(e)}"
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "database": db_status,
        "active_model": detector_instance.active_model_name,
        "is_custom_model": detector_instance.is_custom_model,
        "timestamp": datetime.utcnow().isoformat()
    }


@router.get("/model/info", tags=["Machine Learning"])
def get_model_info():
    return detector_instance.get_model_info()


@router.post("/model/reload", tags=["Machine Learning"])
def reload_model():
    detector_instance._load_model()
    return {"status": "reloaded", "active_model": detector_instance.active_model_name}


# ==================== DETECT ENDPOINT ====================

@router.post("/detect", response_model=DetectionResponse, tags=["Inference"])
async def detect_wildlife(
    file: UploadFile = File(...),
    confidence_threshold: Optional[float] = Form(None),
    location_tag: Optional[str] = Form("Perimeter Sector A"),
    camera_id: Optional[str] = Form("CAM-01"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported format '{ext}'.")

    is_video = ext in ALLOWED_VIDEO_EXTENSIONS
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File exceeds 100 MB limit.")

    unique_id     = uuid.uuid4().hex[:10]
    timestamp_str = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
    safe_name     = f"{timestamp_str}_{unique_id}{ext}"
    settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    settings.ANNOTATED_DIR.mkdir(parents=True, exist_ok=True)
    upload_path   = settings.UPLOAD_DIR / safe_name

    with open(upload_path, "wb") as f:
        f.write(contents)

    threshold = confidence_threshold if confidence_threshold else settings.DEFAULT_CONFIDENCE_THRESHOLD
    annotated_name = f"annotated_{timestamp_str}_{unique_id}.jpg"
    annotated_path = settings.ANNOTATED_DIR / annotated_name
    video_timeline = None
    video_frames_analyzed = None

    if is_video:
        frames_dir = settings.UPLOAD_DIR / f"frames_{timestamp_str}_{unique_id}"
        all_frame_detections: Dict[str, Dict] = {}
        video_timeline = []
        best_annotated_frame = None
        best_annotated_score = -1

        try:
            timestamped_frames = extract_timestamped_frames_from_video(upload_path, frames_dir)
            if not timestamped_frames:
                raise HTTPException(status_code=422, detail="Could not extract frames from video.")

            video_frames_analyzed = len(timestamped_frames)
            for frame_path, timestamp_seconds in timestamped_frames:
                annotated_frame_path = frames_dir / f"annotated_{frame_path.name}"
                frame_detections = detector_instance.detect(
                    image_path=frame_path,
                    annotated_output_path=annotated_frame_path,
                    conf_threshold=threshold,
                )
                for detection in frame_detections:
                    species = detection["species"]
                    if (
                        species not in all_frame_detections
                        or detection["confidence"] > all_frame_detections[species]["confidence"]
                    ):
                        all_frame_detections[species] = detection
                if len(frame_detections) > best_annotated_score:
                    best_annotated_score = len(frame_detections)
                    best_annotated_frame = annotated_frame_path
                    analysis_path = frame_path
                if frame_detections:
                    video_timeline.append({
                        "timestamp_seconds": round(timestamp_seconds, 3),
                        "detections": [
                            {
                                "species": detection["species"],
                                "confidence": detection["confidence"],
                            }
                            for detection in frame_detections
                        ],
                    })

            raw_detections = list(all_frame_detections.values())
            raw_detections.sort(key=lambda detection: detection['confidence'], reverse=True)

            if best_annotated_frame is None:
                raise RuntimeError("Could not annotate any extracted video frame.")
            shutil.copy2(best_annotated_frame, annotated_path)
        except HTTPException:
            shutil.rmtree(str(frames_dir), ignore_errors=True)
            upload_path.unlink(missing_ok=True)
            raise
        except Exception as error:
            shutil.rmtree(str(frames_dir), ignore_errors=True)
            upload_path.unlink(missing_ok=True)
            raise HTTPException(status_code=500, detail=f"Video analysis failed: {error}") from error

        stored_img_name = safe_name

    else:
        stored_img_name = safe_name
        analysis_path   = upload_path
        try:
            raw_detections = detector_instance.detect(
                image_path=analysis_path,
                annotated_output_path=annotated_path,
                conf_threshold=threshold
            )
        except Exception as e:
            upload_path.unlink(missing_ok=True)
            raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

    # Behavior classification
    behavior_map: Dict[str, Dict] = {}
    for det in raw_detections:
        s_name = det["species"].lower()
        beh    = classify_behavior(analysis_path, s_name)
        behavior_map[s_name] = beh
        if beh.get("behavior") == "charging":
            det["_charging"] = True

    if is_video:
        shutil.rmtree(str(frames_dir), ignore_errors=True)

    # Risk assessment
    risk_level, risk_reason = WildlifeRiskEngine.evaluate_risk(
        detections=raw_detections, event_time=datetime.utcnow()
    )
    if any(d.get("_charging") for d in raw_detections):
        if risk_level != "HIGH":
            risk_level  = "HIGH"
            risk_reason = "Escalated to HIGH: charging behavior detected. " + risk_reason

    # Persist event
    primary_detection = raw_detections[0] if raw_detections else None
    event_timestamp = datetime.utcnow()
    event = DetectionEvent(
        user_id          = current_user.id,
        filename         = file.filename,
        image_path       = f"/static/uploads/{stored_img_name}",
        annotated_path   = f"/static/annotated/{annotated_name}",
        timestamp        = event_timestamp,
        total_detections = len(raw_detections),
        risk_level       = risk_level,
        risk_reason      = risk_reason,
        location_tag     = location_tag,
        camera_id        = camera_id,
        detected_species = primary_detection["species"] if primary_detection else "unknown",
        confidence       = primary_detection["confidence"] if primary_detection else 0.0,
        detection_count  = len(raw_detections),
        location         = location_tag,
        detected_at      = event_timestamp,
    )
    db.add(event)
    db.flush()

    for det in raw_detections:
        s_name = det["species"].lower()
        sp_obj = db.query(Species).filter(Species.name == s_name).first()
        if not sp_obj:
            sp_obj = Species(
                name=s_name,
                hazard_level=("HIGH" if s_name in ["elephant","leopard","bear","tiger","lion","wolf","crocodile","jaguar"] else ("MEDIUM" if s_name in ["wild_boar","buffalo","jackal","hyena"] else "LOW")),
                description=f"Auto-registered: {s_name}"
            )
            db.add(sp_obj)

        beh_info = behavior_map.get(s_name, {})
        db.add(DetectionDetail(
            event_id=event.id, species_name=s_name,
            confidence=det["confidence"],
            behavior=beh_info.get("behavior", "unknown"),
            bbox_x1=det["bbox"]["x1"], bbox_y1=det["bbox"]["y1"],
            bbox_x2=det["bbox"]["x2"], bbox_y2=det["bbox"]["y2"]
        ))
    db.commit()
    db.refresh(event)

    alerts = AlertService.evaluate_and_create_alerts(db=db, event=event, detections=raw_detections)

    # Notify Karnataka Forest Department for dangerous animals
    for det in raw_detections:
        detected_species  = det["species"].lower()
        confidence_score  = det["confidence"]
        if is_human_threat(detected_species):
            notify_forest_department(
                species=detected_species,
                severity=risk_level,
                confidence=confidence_score,
                location=location_tag or "Karnataka",
                camera_id=camera_id or "CAM-001",
                event_id=event.id,
            )
            break  # one ntfy push per detection event is enough

    response_detections = []
    for det in raw_detections:
        s_name   = det["species"].lower()
        beh_info = behavior_map.get(s_name, {})
        response_detections.append({
            "species":             det["species"],
            "confidence":          det["confidence"],
            "bbox":                det["bbox"],
            "behavior":            beh_info.get("behavior", "unknown"),
            "behavior_confidence": beh_info.get("confidence", 0),
            "behavior_icon":       beh_info.get("icon", "❓"),
        })

    return DetectionResponse(
        event_id=event.id, filename=event.filename,
        timestamp=event.timestamp, total_detections=event.total_detections,
        risk_level=event.risk_level, risk_reason=event.risk_reason,
        original_image_url=event.image_path, annotated_image_url=event.annotated_path,
        detections=response_detections,
        alert_generated=len(alerts) > 0,
        location_tag=event.location_tag, camera_id=event.camera_id,
        video_frames_analyzed=video_frames_analyzed,
        video_timeline=video_timeline,
    )


@router.post(
    "/detect/stream/frame",
    tags=["Inference"],
    dependencies=[Depends(get_current_user)],
)
async def get_stream_detection_frame(
    stream_url: str = Form(..., min_length=1, max_length=4096),
    stream_type: Literal["rtsp", "http", "hls"] = Form(...),
):
    frame = await run_in_threadpool(capture_stream_frame, stream_url, stream_type)
    return Response(content=frame, media_type="image/jpeg", headers={"Cache-Control": "no-store"})


# ==================== EVENTS ====================

@router.get("/events", response_model=List[DetectionEventOut], tags=["Events"])
def get_events(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    risk_level: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(DetectionEvent)
    if risk_level:
        query = query.filter(DetectionEvent.risk_level == risk_level.upper())
    events = query.order_by(desc(DetectionEvent.timestamp)).offset(skip).limit(limit).all()
    return [DetectionEventOut(
        id=ev.id, filename=ev.filename, timestamp=ev.timestamp,
        total_detections=ev.total_detections, risk_level=ev.risk_level,
        risk_reason=ev.risk_reason,
        original_image_url=ev.image_path, annotated_image_url=ev.annotated_path,
        location_tag=ev.location_tag, camera_id=ev.camera_id,
        details=[{"id": d.id, "species_name": d.species_name, "confidence": d.confidence,
                  "behavior": d.behavior,
                  "bbox_x1": d.bbox_x1, "bbox_y1": d.bbox_y1, "bbox_x2": d.bbox_x2, "bbox_y2": d.bbox_y2}
                 for d in ev.details]
    ) for ev in events]


@router.get("/events/{event_id}", response_model=DetectionEventOut, tags=["Events"])
def get_event_by_id(event_id: int, db: Session = Depends(get_db)):
    ev = db.query(DetectionEvent).filter(DetectionEvent.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")
    return DetectionEventOut(
        id=ev.id, filename=ev.filename, timestamp=ev.timestamp,
        total_detections=ev.total_detections, risk_level=ev.risk_level,
        risk_reason=ev.risk_reason,
        original_image_url=ev.image_path, annotated_image_url=ev.annotated_path,
        location_tag=ev.location_tag, camera_id=ev.camera_id,
        details=[{"id": d.id, "species_name": d.species_name, "confidence": d.confidence,
                  "behavior": d.behavior,
                  "bbox_x1": d.bbox_x1, "bbox_y1": d.bbox_y1, "bbox_x2": d.bbox_x2, "bbox_y2": d.bbox_y2}
                 for d in ev.details]
    )


@router.delete("/events/{event_id}", tags=["Events"])
def delete_event(event_id: int, db: Session = Depends(get_db)):
    ev = db.query(DetectionEvent).filter(DetectionEvent.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")
    try:
        for p in [settings.UPLOAD_DIR / Path(ev.image_path).name, settings.ANNOTATED_DIR / Path(ev.annotated_path).name]:
            if p.exists():
                p.unlink()
    except Exception:
        pass
    db.delete(ev)
    db.commit()
    return {"message": f"Event {event_id} deleted."}


# ==================== ANALYTICS ====================

@router.get("/analytics/summary", response_model=AnalyticsSummary, tags=["Analytics"])
def get_analytics_summary(db: Session = Depends(get_db)):
    return AnalyticsService.get_summary(db)


@router.get("/analytics/species", response_model=List[SpeciesStat], tags=["Analytics"])
def get_species_analytics(db: Session = Depends(get_db)):
    return AnalyticsService.get_species_stats(db)


@router.get("/analytics/timeline", response_model=List[TimelineStat], tags=["Analytics"])
def get_timeline_analytics(days: int = Query(7, ge=1, le=30), db: Session = Depends(get_db)):
    return AnalyticsService.get_timeline(db, days=days)


# ==================== ALERTS ====================

@router.get("/alerts", response_model=List[AlertOut], tags=["Alerts"])
def get_alerts(unacknowledged_only: bool = Query(False), limit: int = Query(100), db: Session = Depends(get_db)):
    q = db.query(Alert)
    if unacknowledged_only:
        q = q.filter(Alert.is_acknowledged == False)
    alerts = q.order_by(desc(Alert.created_at)).limit(limit).all()
    return [AlertOut(
        id=a.id, event_id=a.event_id, species_name=a.species_name, severity=a.severity,
        message=a.message, is_acknowledged=a.is_acknowledged,
        acknowledged_at=a.acknowledged_at, acknowledged_by=a.acknowledged_by,
        created_at=a.created_at,
        annotated_image_url=a.event.annotated_path if a.event else None,
        escalation_count=a.escalation_count or 0,
        escalated_at=a.escalated_at,
    ) for a in alerts]


@router.post("/alerts/{alert_id}/ack", response_model=AlertOut, tags=["Alerts"])
def acknowledge_alert(alert_id: int, req: AlertAcknowledgeRequest = AlertAcknowledgeRequest(), db: Session = Depends(get_db)):
    alert = AlertService.acknowledge_alert(db, alert_id=alert_id, acknowledged_by=req.acknowledged_by)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return AlertOut(
        id=alert.id, event_id=alert.event_id, species_name=alert.species_name, severity=alert.severity,
        message=alert.message, is_acknowledged=alert.is_acknowledged,
        acknowledged_at=alert.acknowledged_at, acknowledged_by=alert.acknowledged_by,
        created_at=alert.created_at,
        annotated_image_url=alert.event.annotated_path if alert.event else None,
        escalation_count=alert.escalation_count or 0,
        escalated_at=alert.escalated_at,
    )


@router.get("/alerts/configs", response_model=List[AlertConfigItem], tags=["Alerts"])
def get_alert_configurations(db: Session = Depends(get_db)):
    return db.query(AlertConfiguration).all()


@router.post("/alerts/configure", response_model=AlertConfigItem, tags=["Alerts"])
def configure_alert_rule(config_in: AlertConfigUpdate, db: Session = Depends(get_db)):
    s_name = config_in.species_name.lower().strip()
    rule = db.query(AlertConfiguration).filter(AlertConfiguration.species_name == s_name).first()
    if not rule:
        rule = AlertConfiguration(species_name=s_name, min_confidence=config_in.min_confidence,
                                  min_count=config_in.min_count, severity=config_in.severity, is_enabled=config_in.is_enabled)
        db.add(rule)
    else:
        rule.min_confidence = config_in.min_confidence
        rule.min_count      = config_in.min_count
        rule.severity       = config_in.severity
        rule.is_enabled     = config_in.is_enabled
    db.commit()
    db.refresh(rule)
    return rule


@router.get("/escalations", tags=["Alerts"])
def get_escalated_alerts(db: Session = Depends(get_db)):
    escalated = db.query(Alert).filter(Alert.escalation_count > 0).order_by(desc(Alert.created_at)).all()
    return [{"id": a.id, "event_id": a.event_id, "species_name": a.species_name, "severity": a.severity,
             "is_acknowledged": a.is_acknowledged, "escalation_count": a.escalation_count,
             "escalated_at": a.escalated_at.isoformat() if a.escalated_at else None,
             "created_at": a.created_at.isoformat() if a.created_at else None} for a in escalated]


# ==================== NOTIFICATIONS ====================

@router.post("/notifications/test", tags=["Notifications"])
def test_push_notification():
    return NotificationService.test_notification()


@router.get("/notifications/config", tags=["Notifications"])
def get_notification_config():
    return {"enabled": settings.ENABLE_PUSH_NOTIFICATIONS, "server": settings.NTFY_SERVER_URL,
            "topic": settings.NTFY_TOPIC, "severities": settings.NOTIFICATION_SEVERITIES}


# ==================== FOLDER SCANNER ====================

@router.post("/scanner/start", tags=["AutoScan"])
def scanner_start(folder_path: str = Form(...)):
    result = folder_scanner.start(folder_path)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error"))
    return folder_scanner.status()


@router.post("/scanner/stop", tags=["AutoScan"])
def scanner_stop():
    folder_scanner.stop()
    return folder_scanner.status()


@router.get("/scanner/status", tags=["AutoScan"])
def scanner_status():
    return folder_scanner.status()


# ==================== SETTINGS ====================

@router.get("/settings/all", tags=["Settings"])
def get_all_settings():
    raw = settings_get_all()
    for section in ("sms", "email"):
        if section in raw and raw[section].get("smtp_password"):
            raw[section]["smtp_password"] = "••••••••"
    return raw


@router.post("/settings/sms", tags=["Settings"])
def save_sms_settings(enabled: bool = Form(False), phone: str = Form(""), carrier: str = Form("jio")):
    data = {"enabled": enabled, "phone": phone, "carrier": carrier}
    save_section("sms", data)
    apply_sms_settings(data)
    return {"success": True, "message": "SMS settings saved."}


@router.post("/settings/email", tags=["Settings"])
def save_email_settings(
    enabled: bool = Form(False), smtp_email: str = Form(""),
    smtp_password: str = Form(""), email_to: str = Form(""),
    severities: str = Form("HIGH,MEDIUM")
):
    data = {"enabled": enabled, "smtp_email": smtp_email, "smtp_password": smtp_password,
            "email_to": email_to, "severities": [s.strip() for s in severities.split(",")]}
    save_section("email", data)
    apply_email_settings(data)
    return {"success": True, "message": "Email settings saved."}


@router.post("/settings/escalation", tags=["Settings"])
def save_escalation_settings(
    enabled: bool = Form(True), wait_minutes: int = Form(5),
    ntfy_topic: str = Form("wildguard-escalation"), phone: str = Form("")
):
    data = {"enabled": enabled, "wait_minutes": wait_minutes, "ntfy_topic": ntfy_topic, "phone": phone}
    save_section("escalation", data)
    apply_escalation_settings(data)
    return {"success": True, "message": "Escalation settings saved."}


@router.post("/settings/email/test", tags=["Settings"])
def test_email():
    from app.services.email_service import send_alert_email
    if not settings.SMTP_EMAIL or not settings.EMAIL_TO:
        return {"success": False, "message": "Email not configured."}
    orig = settings.EMAIL_SEVERITIES
    settings.EMAIL_ENABLED     = True
    settings.EMAIL_SEVERITIES  = ["HIGH"]
    ok = send_alert_email(species="elephant", severity="HIGH", confidence=0.91,
                          location="Test", camera_id="TEST", event_id=0)
    settings.EMAIL_SEVERITIES = orig
    return {"success": ok, "message": "Test email sent." if ok else "Email failed — check credentials."}


@router.post("/settings/sms/test", tags=["Settings"])
def test_sms():
    from app.services.sms_service import send_sms_alert
    if not settings.SMS_PHONE or not settings.SMTP_EMAIL:
        return {"success": False, "message": "SMS not configured."}
    settings.SMS_ENABLED = True
    ok = send_sms_alert(species="elephant", severity="HIGH", location="Test", camera_id="TEST", confidence=0.91)
    return {"success": ok, "message": "Test SMS sent." if ok else "SMS failed — check credentials."}
