"""
Behavior Classification Service
Classifies animal behavior using image analysis heuristics.
"""
import cv2
import numpy as np
from pathlib import Path
from typing import Dict

BEHAVIOR_ICONS = {
    "grazing":  "🌿",
    "charging": "⚡",
    "running":  "🏃",
    "resting":  "😴",
    "standing": "🧍",
    "drinking": "💧",
    "unknown":  "❓",
}

BEHAVIOR_THREAT = {
    "charging": "HIGH",
    "running":  "MEDIUM",
    "grazing":  "LOW",
    "resting":  "LOW",
    "standing": "LOW",
    "drinking": "LOW",
    "unknown":  "LOW",
}


def classify_behavior(image_path: Path, species: str = "") -> Dict:
    try:
        img = cv2.imread(str(image_path))
        if img is None:
            return _unknown()

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        h, w = img.shape[:2]

        blur_score   = cv2.Laplacian(gray, cv2.CV_64F).var()
        brightness   = float(np.mean(gray))
        edges        = cv2.Canny(gray, 50, 150)
        edge_density = float(np.sum(edges > 0)) / (h * w)
        b, g, r      = cv2.split(img)
        blue_ratio   = float(np.mean(b)) / (float(np.mean(r)) + 1)
        lower_bright = float(np.mean(gray[h//2:, :]))

        if blur_score < 50 and edge_density > 0.15:
            behavior, confidence = "charging", 0.72
        elif blur_score < 150 and edge_density > 0.10:
            behavior, confidence = "running", 0.65
        elif blue_ratio > 1.4 and edge_density < 0.08:
            behavior, confidence = "drinking", 0.68
        elif brightness < 80 and blur_score > 300:
            behavior, confidence = "resting", 0.63
        elif lower_bright > 100 and edge_density < 0.07 and blur_score > 400:
            behavior, confidence = "grazing", 0.70
        elif blur_score > 200 and edge_density < 0.09:
            behavior, confidence = "standing", 0.64
        else:
            behavior, confidence = "grazing", 0.55

        return {
            "behavior":     behavior,
            "confidence":   round(confidence, 2),
            "icon":         BEHAVIOR_ICONS.get(behavior, "❓"),
            "threat_level": BEHAVIOR_THREAT.get(behavior, "LOW"),
        }
    except Exception:
        return _unknown()


def _unknown() -> Dict:
    return {"behavior": "unknown", "confidence": 0.0, "icon": "❓", "threat_level": "LOW"}
