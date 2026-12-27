import cv2
import numpy as np
import pytest
from datetime import datetime
from contextlib import nullcontext
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.api import endpoints
from app.main import app
from app.schemas.schemas import DetectionResponse


class FakeVideoCapture:
    def __init__(self):
        self.frame_index = 0
        self.open_args = None
        self.released = False
        self.source = None

    def isOpened(self):
        return True

    def get(self, property_id):
        return 4.0 if property_id == cv2.CAP_PROP_FPS else 0.0

    def read(self):
        if self.frame_index >= 10:
            return False, None
        self.frame_index += 1
        return True, np.full((16, 16, 3), self.frame_index, dtype=np.uint8)

    def open(self, stream_url, backend, params):
        self.open_args = (stream_url, backend, params)
        return True

    def release(self):
        self.released = True


def test_video_frame_extraction_keeps_elapsed_timestamps(tmp_path, monkeypatch):
    capture = FakeVideoCapture()

    def create_capture(source):
        capture.source = source
        return capture

    monkeypatch.setattr(cv2, "VideoCapture", create_capture)

    frames = endpoints.extract_timestamped_frames_from_video(
        tmp_path / "sample.mp4",
        tmp_path / "frames",
        sample_interval_seconds=1.0,
    )

    assert capture.source == str(tmp_path / "sample.mp4")
    assert [round(timestamp, 2) for _, timestamp in frames] == [0.0, 1.0, 2.0]
    assert all(frame_path.exists() for frame_path, _ in frames)
    assert capture.released


@pytest.mark.parametrize(
    ("stream_type", "stream_url"),
    [
        ("rtsp", "rtsp://camera.example/stream"),
        ("hls", "https://camera.example/live.m3u8"),
    ],
)
def test_video_streams_use_ffmpeg_with_bounded_timeouts(monkeypatch, stream_type, stream_url):
    capture = FakeVideoCapture()
    monkeypatch.setattr(cv2, "VideoCapture", lambda: capture)

    frame_bytes = endpoints.capture_stream_frame(stream_url, stream_type)

    assert capture.open_args[0] == stream_url
    assert capture.open_args[1] == cv2.CAP_FFMPEG
    assert capture.open_args[2] == [
        cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 8000,
        cv2.CAP_PROP_READ_TIMEOUT_MSEC, 8000,
    ]
    assert cv2.imdecode(np.frombuffer(frame_bytes, dtype=np.uint8), cv2.IMREAD_COLOR) is not None
    assert capture.released


def test_https_snapshot_is_decoded_and_returned_as_jpeg(monkeypatch):
    image = np.full((16, 16, 3), 127, dtype=np.uint8)
    encoded_success, encoded = cv2.imencode(".jpg", image)
    assert encoded_success

    class FakeHeaders:
        @staticmethod
        def get_content_type():
            return "image/jpeg"

    class FakeResponse:
        headers = FakeHeaders()

        def read(self, size):
            return encoded.tobytes()[:size]

    response = FakeResponse()

    def fake_urlopen(request, timeout):
        assert request.full_url == "https://camera.example/snapshot.jpg"
        assert timeout == 8
        return nullcontext(response)

    monkeypatch.setattr(endpoints, "urlopen", fake_urlopen)

    frame_bytes = endpoints.capture_stream_frame(
        "https://camera.example/snapshot.jpg",
        "http",
    )

    assert cv2.imdecode(np.frombuffer(frame_bytes, dtype=np.uint8), cv2.IMREAD_COLOR) is not None


def test_stream_type_rejects_mismatched_url_scheme():
    with pytest.raises(HTTPException) as error:
        endpoints.capture_stream_frame("https://camera.example/live.m3u8", "rtsp")

    assert error.value.status_code == 422


def test_stream_frame_route_authenticates_and_returns_jpeg(monkeypatch):
    captured = {}

    def fake_capture(stream_url, stream_type):
        captured["url"] = stream_url
        captured["type"] = stream_type
        return b"jpeg-frame"

    monkeypatch.setattr(endpoints, "capture_stream_frame", fake_capture)
    monkeypatch.setitem(app.dependency_overrides, endpoints.get_current_user, lambda: object())
    response = TestClient(app).post(
        "/api/detect/stream/frame",
        data={"stream_url": "rtsp://camera.example/stream", "stream_type": "rtsp"},
    )

    assert response.status_code == 200
    assert response.headers["content-type"] == "image/jpeg"
    assert response.content == b"jpeg-frame"
    assert captured == {"url": "rtsp://camera.example/stream", "type": "rtsp"}


def test_stream_frame_route_rejects_unauthenticated_requests():
    response = TestClient(app).post(
        "/api/detect/stream/frame",
        data={"stream_url": "rtsp://camera.example/stream", "stream_type": "rtsp"},
    )

    assert response.status_code == 401


def test_detection_response_serializes_video_timeline():
    response = DetectionResponse(
        event_id=1,
        filename="clip.mp4",
        timestamp=datetime(2026, 1, 1),
        total_detections=1,
        risk_level="LOW",
        risk_reason="No elevated risk.",
        original_image_url="/static/uploads/clip.mp4",
        annotated_image_url="/static/annotated/clip.jpg",
        detections=[],
        alert_generated=False,
        location_tag="Test zone",
        camera_id="CAM-01",
        video_frames_analyzed=3,
        video_timeline=[
            {
                "timestamp_seconds": 2.0,
                "detections": [{"species": "deer", "confidence": 0.91}],
            }
        ],
    )

    assert response.model_dump()["video_timeline"] == [
        {
            "timestamp_seconds": 2.0,
            "detections": [{"species": "deer", "confidence": 0.91}],
        }
    ]
