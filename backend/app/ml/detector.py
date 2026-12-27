from pathlib import Path
from typing import Dict, List, Any, Optional
import cv2
from PIL import Image
from ultralytics import YOLO

from app.core.config import settings
from app.ml.wildguard_classifier import CLASS_COLORS, WildGuardClassifier

ANIMAL_DETECTOR_CLASSES = {
    "bird", "cat", "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra", "giraffe",
}

class WildlifeDetector:
    """Detect animal instances, then classify each crop with the WildGuard model."""

    def __init__(self):
        self.model = None
        self.object_detector = None
        self.animal_class_ids: List[int] = []
        self.is_custom_model = False
        self.active_model_name = ""
        self._load_model()

    def _load_model(self):
        """Load both the animal object detector and WildGuard species classifier."""
        classifier_path = settings.ROOT_DIR / "models" / "wildguard_classifier_best.pth"
        detector_path = settings.ROOT_DIR / "backend" / "yolov8s.pt"
        if not classifier_path.exists():
            raise FileNotFoundError(f"WildGuard classifier not found at {classifier_path}")
        if not detector_path.exists():
            raise FileNotFoundError(f"Animal object detector not found at {detector_path}")

        print(f"[WildGuard Detector] Loading WildGuard classifier from: {classifier_path}")
        self.model = WildGuardClassifier(model_path=classifier_path, device="cpu")
        self.object_detector = YOLO(str(detector_path))
        self.animal_class_ids = [
            int(class_id)
            for class_id, class_name in self.object_detector.names.items()
            if class_name.lower() in ANIMAL_DETECTOR_CLASSES
        ]
        if not self.animal_class_ids:
            raise ValueError(f"No supported animal classes found in detector: {detector_path}")

        self.is_custom_model = True
        self.active_model_name = f"{detector_path.name} + {classifier_path.name}"
        print(
            f"[WildGuard Detector] Loaded {len(self.animal_class_ids)} animal classes "
            f"and {len(self.model.classes)} WildGuard species classes"
        )

    def get_model_info(self) -> Dict[str, Any]:
        """Returns metadata regarding active model weights, status, and supported species."""
        if self.model:
            model_info = self.model.get_model_info()
            model_info.update({
                "model_name": "WildGuard animal detector and species classifier",
                "architecture": "YOLOv8s + MobileNetV3-Small",
                "object_detector": self.active_model_name.split(" + ")[0],
                "class_count": len(self.model.classes),
                "classes_supported": self.model.classes,
            })
            return model_info

        return {
            "model_name": "No model loaded",
            "is_custom_trained": False,
            "classes": []
        }

    def detect(
        self,
        image_path: Path,
        annotated_output_path: Path,
        conf_threshold: Optional[float] = None
    ) -> List[Dict[str, Any]]:
        """
        Detect animal instances, classify each crop, and save an annotated image.
        """
        if self.model is None or self.object_detector is None:
            self._load_model()

        threshold = conf_threshold if conf_threshold is not None else settings.DEFAULT_CONFIDENCE_THRESHOLD
        image = cv2.imread(str(image_path))
        if image is None:
            raise ValueError(f"Could not load image: {image_path}")
        image_height, image_width = image.shape[:2]

        results = self.object_detector.predict(
            str(image_path),
            conf=threshold,
            classes=self.animal_class_ids,
            verbose=False,
        )
        if not results:
            raise RuntimeError(f"Object detector returned no results for {image_path}")

        detections = []
        for box in results[0].boxes:
            class_id = int(box.cls[0])
            detector_species = self.object_detector.names[class_id].lower()
            if detector_species not in ANIMAL_DETECTOR_CLASSES:
                continue

            x1, y1, x2, y2 = (int(value) for value in box.xyxy[0].tolist())
            x1 = max(0, min(x1, image_width))
            y1 = max(0, min(y1, image_height))
            x2 = max(0, min(x2, image_width))
            y2 = max(0, min(y2, image_height))
            if x2 <= x1 or y2 <= y1:
                continue

            crop = Image.fromarray(cv2.cvtColor(image[y1:y2, x1:x2], cv2.COLOR_BGR2RGB))
            species_predictions = self.model.predict_image(crop, top_k=1)
            if not species_predictions:
                continue

            prediction = species_predictions[0]
            confidence = round(float(box.conf[0]) * prediction["confidence"], 4)
            if confidence < threshold:
                continue

            detection = {
                "species": prediction["species"].lower().replace(" ", "_"),
                "confidence": confidence,
                "severity": prediction["severity"],
                "bbox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2},
            }
            detections.append(detection)

            color = CLASS_COLORS.get(prediction["species"].lower(), CLASS_COLORS["default"])
            cv2.rectangle(image, (x1, y1), (x2, y2), color, 2)
            label = f"{prediction['species']} {confidence * 100:.1f}%"
            label_y = max(18, y1 - 8)
            cv2.putText(
                image, label, (x1, label_y), cv2.FONT_HERSHEY_SIMPLEX,
                0.55, color, 2, cv2.LINE_AA,
            )

        if not cv2.imwrite(str(annotated_output_path), image):
            raise OSError(f"Could not save annotated image: {annotated_output_path}")

        return detections

# Global singleton detector instance
detector_instance = WildlifeDetector()

