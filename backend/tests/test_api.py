import io
import pytest
from fastapi.testclient import TestClient
from app.main import app, init_db_seeds

@pytest.fixture(autouse=True)
def setup_database():
    """Ensure database tables and seed data exist for all tests."""
    init_db_seeds()

client = TestClient(app)

def test_api_health():
    """Verify health endpoint returns status online."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert "active_model" in data

def test_model_info():
    """Verify model info returns valid technical metadata."""
    response = client.get("/api/model/info")
    assert response.status_code == 200
    data = response.json()
    assert "model_name" in data
    assert "target_conflict_classes" in data
    assert "elephant" in data["target_conflict_classes"]

def test_get_events_empty():
    """Verify events endpoint returns list."""
    response = client.get("/api/events")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_get_analytics_summary():
    """Verify analytics summary schema."""
    response = client.get("/api/analytics/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_events" in data
    assert "total_animals_detected" in data
    assert "active_alerts_count" in data

def test_detect_unsupported_file_extension():
    """Verify that uploading a non-image file results in 400 Bad Request."""
    fake_file = io.BytesIO(b"Fake text file contents")
    files = {"file": ("malicious.txt", fake_file, "text/plain")}
    response = client.post("/api/detect", files=files)
    assert response.status_code == 400
    assert "Unsupported file format" in response.json()["detail"]
