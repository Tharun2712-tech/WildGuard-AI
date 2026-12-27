import cv2
import numpy as np

from app.ml.detector import WildlifeDetector


class FakeBox:
    def __init__(self, class_id, confidence, coordinates):
        self.cls = [class_id]
        self.conf = [confidence]
        self.xyxy = [np.asarray(coordinates)]


class FakeDetectionResult:
    def __init__(self, boxes):
        self.boxes = boxes


class FakeObjectDetector:
    names = {14: "bird", 20: "elephant", 15: "cat", 0: "person"}

    def __init__(self):
        self.predict_arguments = None

    def predict(self, source, **kwargs):
        self.predict_arguments = kwargs
        return [
            FakeDetectionResult([
                FakeBox(20, 0.9, [10, 10, 40, 50]),
                FakeBox(14, 0.95, [50, 5, 95, 75]),
                FakeBox(15, 0.8, [5, 60, 25, 90]),
                FakeBox(0, 0.99, [1, 1, 20, 20]),
            ])
        ]


class FakeSpeciesClassifier:
    def predict_image(self, image, top_k):
        assert top_k == 1
        species_by_crop_width = {
            30: ("Elephant", 0.95, "HIGH"),
            45: ("Deer", 0.9, "MEDIUM"),
            20: ("Cat", 0.4, "LOW"),
        }
        species, confidence, severity = species_by_crop_width[image.width]
        return [{"species": species, "confidence": confidence, "severity": severity}]


def test_detect_classifies_every_animal_crop_and_ignores_non_animals(tmp_path):
    image_path = tmp_path / "wildlife.jpg"
    annotated_path = tmp_path / "annotated.jpg"
    assert cv2.imwrite(str(image_path), np.zeros((100, 120, 3), dtype=np.uint8))

    detector = WildlifeDetector.__new__(WildlifeDetector)
    detector.object_detector = FakeObjectDetector()
    detector.animal_class_ids = [14, 20, 15]
    detector.model = FakeSpeciesClassifier()

    detections = detector.detect(image_path, annotated_path, conf_threshold=0.35)

    assert [item["species"] for item in detections] == ["elephant", "deer"]
    assert [item["bbox"] for item in detections] == [
        {"x1": 10, "y1": 10, "x2": 40, "y2": 50},
        {"x1": 50, "y1": 5, "x2": 95, "y2": 75},
    ]
    assert detector.object_detector.predict_arguments == {
        "conf": 0.35,
        "classes": [14, 20, 15],
        "verbose": False,
    }
    assert annotated_path.exists()
