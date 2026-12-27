"""
WildGuard Classifier - PyTorch MobileNetV3 for 15 wildlife classes
Trained on the Wildguard Dataset with 9,084 images
"""
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
from pathlib import Path
from typing import Dict, List, Any, Tuple
import cv2
import numpy as np

# 15 classes from Wildguard Dataset
WILDGUARD_CLASSES = [
    "Armadilles", "Bear", "Birds", "Cow", "Crocodile", "Deer", "Elephant",
    "Goat", "Horse", "Jaguar", "Monkey", "Rabbit", "Skunk", "Tiger", "Wild Boar"
]

# Severity mapping for alert system
SPECIES_SEVERITY = {
    "elephant": "HIGH",
    "bear": "HIGH",
    "tiger": "HIGH",
    "jaguar": "HIGH",
    "crocodile": "HIGH",
    "wild boar": "HIGH",
    "monkey": "MEDIUM",
    "deer": "MEDIUM",
    "armadilles": "LOW",
    "cow": "LOW",
    "goat": "LOW",
    "horse": "LOW",
    "birds": "LOW",
    "rabbit": "LOW",
    "skunk": "LOW",
}

# Color palette for visualization (BGR format for OpenCV)
CLASS_COLORS = {
    "elephant": (0, 0, 220),      # Crimson Red (High Danger)
    "bear": (0, 0, 200),          # Dark Red
    "tiger": (0, 0, 200),         # Dark Red
    "jaguar": (0, 69, 255),       # Orange-Red
    "crocodile": (0, 0, 200),     # Dark Red
    "wild boar": (0, 165, 255),   # Deep Orange
    "monkey": (0, 215, 255),      # Amber/Yellow
    "deer": (60, 179, 113),       # Medium Sea Green (Low Danger)
    "cow": (144, 238, 144),       # Light Green
    "default": (0, 255, 127)      # Spring Green
}


class WildGuardClassifier:
    """MobileNetV3-based classifier for WildGuard 15-class wildlife detection"""
    
    def __init__(self, model_path: Path, device: str = "cpu"):
        self.device = device
        self.model_path = model_path
        self.model = None
        self.classes = WILDGUARD_CLASSES
        self.transform = self._get_transform()
        self._load_model()
    
    def _get_transform(self):
        """Image preprocessing pipeline matching training configuration"""
        return transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
        ])
    
    def _load_model(self):
        """Load the trained MobileNetV3 model from checkpoint"""
        print(f"[WildGuard Classifier] Loading model from: {self.model_path}")
        
        # Initialize model architecture
        self.model = models.mobilenet_v3_small(weights=None)
        self.model.classifier[3] = nn.Linear(
            self.model.classifier[3].in_features, 
            len(self.classes)
        )
        
        # Load trained weights
        checkpoint = torch.load(self.model_path, map_location=self.device)
        
        # Handle checkpoint format (can be dict with metadata or direct state_dict)
        if isinstance(checkpoint, dict) and 'model_state_dict' in checkpoint:
            self.model.load_state_dict(checkpoint['model_state_dict'])
            epoch = checkpoint.get('epoch', 'unknown')
            val_acc = checkpoint.get('val_acc', 0)
            print(f"[WildGuard Classifier] Loaded from epoch {epoch}, val_acc: {val_acc:.2f}%")
        else:
            self.model.load_state_dict(checkpoint)
        
        self.model = self.model.to(self.device)
        self.model.eval()
        print(f"[WildGuard Classifier] Model loaded successfully on {self.device}")
    
    def predict(self, image_path: Path, top_k: int = 3) -> List[Dict[str, Any]]:
        """
        Classify the image and return top-k predictions with confidence scores
        
        Args:
            image_path: Path to input image
            top_k: Number of top predictions to return
            
        Returns:
            List of dicts with 'species', 'confidence', 'severity'
        """
        with Image.open(image_path) as image:
            return self.predict_image(image, top_k=top_k)

    def predict_image(self, image: Image.Image, top_k: int = 3) -> List[Dict[str, Any]]:
        """Classify an in-memory image, such as a detected animal crop."""
        img_tensor = self.transform(image.convert('RGB')).unsqueeze(0).to(self.device)
        
        # Inference
        with torch.no_grad():
            outputs = self.model(img_tensor)
            probabilities = torch.nn.functional.softmax(outputs, dim=1)
        
        # Get top-k predictions
        top_probs, top_indices = torch.topk(probabilities[0], k=min(top_k, len(self.classes)))
        
        predictions = []
        for prob, idx in zip(top_probs, top_indices):
            class_name = self.classes[idx.item()]
            confidence = prob.item()
            species_lower = class_name.lower()
            
            predictions.append({
                "species": class_name,
                "confidence": round(confidence, 4),
                "severity": SPECIES_SEVERITY.get(species_lower, "LOW")
            })
        
        return predictions
    
    def annotate_image(
        self,
        image_path: Path,
        output_path: Path,
        predictions: List[Dict[str, Any]],
        is_video_frame: bool = False
    ):
        """
        Create annotated image with prediction overlay showing all detected animals.
        """
        img_bgr = cv2.imread(str(image_path))
        if img_bgr is None:
            raise ValueError(f"Could not load image: {image_path}")

        img_h, img_w = img_bgr.shape[:2]
        annotated = img_bgr.copy()
        overlay   = annotated.copy()

        # Panel height scales with number of detections
        panel_h = 50 + (len(predictions) * 38)
        panel_w = min(560, img_w - 10)
        cv2.rectangle(overlay, (10, 10), (panel_w, panel_h), (0, 0, 0), -1)
        cv2.addWeighted(overlay, 0.65, annotated, 0.35, 0, annotated)

        # Header title
        header = "VIDEO - All Animals Detected" if is_video_frame else "WildGuard Detection Results"
        cv2.putText(annotated, header, (20, 38),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.72, (255, 255, 255), 2, cv2.LINE_AA)

        # Each prediction row
        y_offset = 72
        for i, pred in enumerate(predictions):
            species  = pred['species']
            conf     = pred['confidence']
            severity = pred['severity']

            species_lower = species.lower()
            color = CLASS_COLORS.get(species_lower, CLASS_COLORS["default"])

            # Rank
            cv2.putText(annotated, f"#{i+1}:", (20, y_offset),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 200, 200), 1, cv2.LINE_AA)

            # Species + confidence
            cv2.putText(annotated, f"{species} - {conf*100:.1f}%", (65, y_offset),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.62, color, 2, cv2.LINE_AA)

            # Severity badge
            severity_colors = {"HIGH": (0, 0, 255), "MEDIUM": (0, 165, 255), "LOW": (0, 200, 0)}
            sv_color = severity_colors.get(severity, (200, 200, 200))
            cv2.putText(annotated, f"[{severity}]", (370, y_offset),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.52, sv_color, 2, cv2.LINE_AA)

            y_offset += 38

        # Total count badge bottom-right
        count_text = f"Total: {len(predictions)} animal(s)"
        cv2.putText(annotated, count_text, (img_w - 220, img_h - 15),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.55, (200, 200, 200), 1, cv2.LINE_AA)

        cv2.imwrite(str(output_path), annotated)
    
    def get_model_info(self) -> Dict[str, Any]:
        """Return model metadata"""
        return {
            "model_name": "WildGuard MobileNetV3 Classifier",
            "model_path": str(self.model_path),
            "architecture": "MobileNetV3-Small",
            "num_classes": len(self.classes),
            "classes": self.classes,
            "device": str(self.device),
            "is_custom_trained": True
        }


