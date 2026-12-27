from pathlib import Path
from fastapi.testclient import TestClient
from app.main import app, init_db_seeds

client = TestClient(app)

def test_full_detection_workflow_with_real_image():
    """
    End-to-end integration test:
    1. Upload real animal image to /api/detect.
    2. Verify neural detection and risk categorization.
    3. Verify DB persistence and event retrieval.
    4. Verify analytics aggregation.
    """
    init_db_seeds()

    # Locate test image
    test_img = Path(__file__).resolve().parent.parent.parent / "datasets" / "sample_test_images" / "horses_sample.jpg"
    assert test_img.exists(), f"Sample image {test_img} not found."

    with open(test_img, "rb") as f:
        response = client.post(
            "/api/detect",
            files={"file": ("horses_sample.jpg", f, "image/jpeg")},
            data={"confidence_threshold": 0.25, "location_tag": "Sector Test Alpha", "camera_id": "CAM-TEST-99"}
        )

    assert response.status_code == 200, response.text
    data = response.json()
    
    assert "event_id" in data
    assert data["event_id"] > 0
    assert "risk_level" in data
    assert data["risk_level"] in ["LOW", "MEDIUM", "HIGH"]
    assert "risk_reason" in data
    assert "annotated_image_url" in data
    assert data["total_detections"] >= 1
    assert len(data["detections"]) >= 1

    # Verify detection detail
    det_first = data["detections"][0]
    assert "species" in det_first
    assert "confidence" in det_first
    assert "bbox" in det_first

    # Verify the event appears in /api/events
    events_res = client.get("/api/events")
    assert events_res.status_code == 200
    events_list = events_res.json()
    assert any(ev["id"] == data["event_id"] for ev in events_list)

    # Verify analytics reflects the detection
    summary_res = client.get("/api/analytics/summary")
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert summary["total_events"] >= 1
    assert summary["total_animals_detected"] >= 1

