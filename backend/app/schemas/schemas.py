from datetime import datetime
from typing import List, Optional, Any
from pydantic import BaseModel, Field, ConfigDict


class BBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float


class DetectionItem(BaseModel):
    species:              str
    confidence:           float
    bbox:                 BBox
    behavior:             Optional[str]  = None
    behavior_confidence:  Optional[float] = None
    behavior_icon:        Optional[str]  = None


class VideoSpeciesDetection(BaseModel):
    species:    str
    confidence: float


class VideoFrameResult(BaseModel):
    timestamp_seconds: float
    detections:        List[VideoSpeciesDetection]


class DetectionResponse(BaseModel):
    event_id:            int
    filename:            str
    timestamp:           datetime
    total_detections:    int
    risk_level:          str
    risk_reason:         str
    original_image_url:  str
    annotated_image_url: str
    detections:          List[Any]
    alert_generated:     bool
    location_tag:        str
    camera_id:           str
    video_frames_analyzed: Optional[int] = None
    video_timeline:      Optional[List[VideoFrameResult]] = None


class EventDetailOut(BaseModel):
    id:           int
    species_name: str
    confidence:   float
    behavior:     Optional[str] = None
    bbox_x1:      float
    bbox_y1:      float
    bbox_x2:      float
    bbox_y2:      float
    model_config = ConfigDict(from_attributes=True)


class DetectionEventOut(BaseModel):
    id:                  int
    filename:            str
    timestamp:           datetime
    total_detections:    int
    risk_level:          str
    risk_reason:         Optional[str] = None
    original_image_url:  str
    annotated_image_url: str
    location_tag:        str
    camera_id:           str
    details:             List[Any] = []
    model_config = ConfigDict(from_attributes=True)


class SpeciesStat(BaseModel):
    species_name: str
    count:        int
    percentage:   float
    hazard_level: str


class TimelineStat(BaseModel):
    timestamp_label: str
    total_count:     int
    high_risk_count: int


class AnalyticsSummary(BaseModel):
    total_events:          int
    total_animals_detected: int
    high_risk_events:      int
    medium_risk_events:    int
    low_risk_events:       int
    active_alerts_count:   int
    species_breakdown:     List[SpeciesStat]


class AlertOut(BaseModel):
    id:                  int
    event_id:            int
    species_name:        str
    severity:            str
    message:             str
    is_acknowledged:     bool
    acknowledged_at:     Optional[datetime] = None
    acknowledged_by:     Optional[str]      = None
    created_at:          datetime
    annotated_image_url: Optional[str]      = None
    escalation_count:    Optional[int]      = 0
    escalated_at:        Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


class AlertAcknowledgeRequest(BaseModel):
    acknowledged_by: str = "Admin Operator"


class AlertConfigItem(BaseModel):
    id:             int
    species_name:   str
    min_confidence: float
    min_count:      int
    severity:       str
    is_enabled:     bool
    updated_at:     datetime
    model_config = ConfigDict(from_attributes=True)


class AlertConfigUpdate(BaseModel):
    species_name:   str
    min_confidence: float = Field(ge=0.1, le=1.0)
    min_count:      int   = Field(ge=1, le=50)
    severity:       str   = Field(pattern="^(LOW|MEDIUM|HIGH)$")
    is_enabled:     bool
