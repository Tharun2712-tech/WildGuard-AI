import pytest
from datetime import datetime
from app.services.risk_engine import WildlifeRiskEngine

def test_risk_evaluation_empty():
    """Verify that empty detections evaluate to LOW risk."""
    level, reason = WildlifeRiskEngine.evaluate_risk([])
    assert level == "LOW"
    assert "No wildlife detected" in reason

def test_risk_evaluation_high_danger_elephant():
    """Verify that high hazard species (e.g. elephant) triggers HIGH risk."""
    detections = [
        {"species": "elephant", "confidence": 0.88, "bbox": {"x1": 0.1, "y1": 0.1, "x2": 0.5, "y2": 0.6}}
    ]
    level, reason = WildlifeRiskEngine.evaluate_risk(detections, event_time=datetime(2026, 5, 10, 14, 0))
    assert level == "HIGH"
    assert "Elephant" in reason
    assert "Risk Level: HIGH" in reason

def test_risk_evaluation_low_danger_deer():
    """Verify that deer with normal count evaluates to LOW risk."""
    detections = [
        {"species": "deer", "confidence": 0.75, "bbox": {"x1": 0.2, "y1": 0.2, "x2": 0.4, "y2": 0.5}}
    ]
    level, reason = WildlifeRiskEngine.evaluate_risk(detections, event_time=datetime(2026, 5, 10, 12, 0))
    assert level == "LOW"
    assert "Deer" in reason

def test_risk_evaluation_medium_wild_boar_herd():
    """Verify that wild boar herd elevates risk to MEDIUM or HIGH."""
    detections = [
        {"species": "wild_boar", "confidence": 0.65, "bbox": {"x1": 0.1, "y1": 0.1, "x2": 0.2, "y2": 0.2}},
        {"species": "wild_boar", "confidence": 0.70, "bbox": {"x1": 0.3, "y1": 0.3, "x2": 0.4, "y2": 0.4}},
        {"species": "wild_boar", "confidence": 0.68, "bbox": {"x1": 0.5, "y1": 0.5, "x2": 0.6, "y2": 0.6}},
        {"species": "wild_boar", "confidence": 0.72, "bbox": {"x1": 0.7, "y1": 0.7, "x2": 0.8, "y2": 0.8}},
    ]
    level, reason = WildlifeRiskEngine.evaluate_risk(detections, event_time=datetime(2026, 5, 10, 22, 0)) # night
    assert level in ["MEDIUM", "HIGH"]
    assert "Wild boar" in reason

