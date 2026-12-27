"""
Enhanced wildlife detection service using YOLOv8
Supports image and video detection with confidence thresholds
"""
import os
import cv2
import numpy as np
from pathlib import Path
from ultralytics import YOLO
from datetime import datetime
from typing import List, Dict, Tuple
import logging

logger = logging.getLogger(__name__)

# Model paths
MODEL_DIR = Path("models")
DEFAULT_MODEL = MODEL_DIR / "best.pt"
FALLBACK_MODEL = Path("yolov8n.pt")  # Pretrained COCO model for testing


class WildlifeDetector:
    """Wildlife detection using YOLOv8"""
    
    def __init__(self, model_path: str = None, confidence: float = 0.25):
        """
        Initialize detector with model
        
        Args:
            model_path: Path to YOLOv8 model weights
            confidence: Minimum confidence threshold (0.0 - 1.0)
        """
        self.confidence = confidence
        self.model_path = model_path or str(DEFAULT_MODEL)
        
        # Try to load custom model, fallback to pretrained
        if not os.path.exists(self.model_path):
            logger.warning(f"Custom model not found at {self.model_path}")
            if os.path.exists(str(FALLBACK_MODEL)):
                logger.info(f"Using fallback model: {FALLBACK_MODEL}")
                self.model_path = str(FALLBACK_MODEL)
            else:
                logger.info("Downloading YOLOv8n pretrained model...")
                self.model_path = "yolov8n.pt"
        
        # Load model
        try:
            self.model = YOLO(self.model_path)
            logger.info(f"✓ Loaded model: {self.model_path}")
            logger.info(f"✓ Model classes: {self.model.names}")
        except Exception as e:
            logger.error(f"✗ Failed to load model: {e}")
            raise
    
    def detect_image(self, image_path: str) -> Dict:
        """
        Detect wildlife in a single image
        
        Args:
            image_path: Path to input image
            
        Returns:
            Detection results dictionary
        """
        try:
            # Run inference
            results = self.model(image_path, conf=self.confidence, verbose=False)
            result = results[0]
            
            # Parse detections
            detections = []
            boxes = result.boxes
            
            for i, box in enumerate(boxes):
                cls_id = int(box.cls[0])
                confidence = float(box.conf[0])
                bbox = box.xyxy[0].tolist()  # [x1, y1, x2, y2]
                class_name = self.model.names[cls_id]
                
                detections.append({
                    "class_id": cls_id,
                    "class_name": class_name,
                    "confidence": round(confidence, 3),
                    "bbox": {
                        "x1": int(bbox[0]),
                        "y1": int(bbox[1]),
                        "x2": int(bbox[2]),
                        "y2": int(bbox[3])
                    }
                })
            
            # Group detections by class
            species_counts = {}
            for det in detections:
                name = det["class_name"]
                species_counts[name] = species_counts.get(name, 0) + 1
            
            return {
                "success": True,
                "image_path": image_path,
                "detections": detections,
                "species_counts": species_counts,
                "total_detections": len(detections),
                "detected_at": datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Detection error on {image_path}: {e}")
            return {
                "success": False,
                "error": str(e),
                "image_path": image_path
            }
    
    def detect_batch(self, image_paths: List[str]) -> List[Dict]:
        """
        Detect wildlife in multiple images
        
        Args:
            image_paths: List of image paths
            
        Returns:
            List of detection results
        """
        results = []
        for img_path in image_paths:
            result = self.detect_image(img_path)
            results.append(result)
        return results
    
    def detect_video(self, video_path: str, output_path: str = None, frame_skip: int = 1) -> Dict:
        """
        Detect wildlife in video
        
        Args:
            video_path: Path to input video
            output_path: Path to save annotated video (optional)
            frame_skip: Process every Nth frame (1 = process all frames)
            
        Returns:
            Detection statistics
        """
        try:
            cap = cv2.VideoCapture(video_path)
            fps = int(cap.get(cv2.CAP_PROP_FPS))
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            
            # Video writer for output
            if output_path:
                fourcc = cv2.VideoWriter_fourcc(*'mp4v')
                out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))
            
            frame_count = 0
            detections_summary = []
            
            while cap.isOpened():
                ret, frame = cap.read()
                if not ret:
                    break
                
                # Process frame
                if frame_count % frame_skip == 0:
                    # Run detection
                    results = self.model(frame, conf=self.confidence, verbose=False)
                    result = results[0]
                    
                    # Annotate frame
                    annotated_frame = result.plot()
                    
                    # Extract detections
                    for box in result.boxes:
                        cls_id = int(box.cls[0])
                        confidence = float(box.conf[0])
                        class_name = self.model.names[cls_id]
                        
                        detections_summary.append({
                            "frame": frame_count,
                            "class_name": class_name,
                            "confidence": confidence,
                            "timestamp": frame_count / fps
                        })
                    
                    if output_path:
                        out.write(annotated_frame)
                
                frame_count += 1
            
            cap.release()
            if output_path:
                out.release()
            
            # Summarize detections
            species_counts = {}
            for det in detections_summary:
                name = det["class_name"]
                species_counts[name] = species_counts.get(name, 0) + 1
            
            return {
                "success": True,
                "video_path": video_path,
                "total_frames": total_frames,
                "processed_frames": frame_count // frame_skip,
                "detections": detections_summary,
                "species_counts": species_counts,
                "output_path": output_path
            }
            
        except Exception as e:
            logger.error(f"Video detection error on {video_path}: {e}")
            return {
                "success": False,
                "error": str(e),
                "video_path": video_path
            }
    
    def annotate_image(self, image_path: str, output_path: str) -> str:
        """
        Detect and save annotated image with bounding boxes
        
        Args:
            image_path: Path to input image
            output_path: Path to save annotated image
            
        Returns:
            Path to annotated image
        """
        try:
            results = self.model(image_path, conf=self.confidence, verbose=False)
            result = results[0]
            
            # Plot results
            annotated_img = result.plot()
            
            # Save
            cv2.imwrite(output_path, annotated_img)
            logger.info(f"✓ Saved annotated image: {output_path}")
            
            return output_path
            
        except Exception as e:
            logger.error(f"Annotation error on {image_path}: {e}")
            raise


# Global detector instance
_detector: WildlifeDetector = None


def get_detector() -> WildlifeDetector:
    """Get or create global detector instance"""
    global _detector
    if _detector is None:
        _detector = WildlifeDetector()
    return _detector


def detect_wildlife(image_path: str, confidence: float = 0.25) -> Dict:
    """
    Convenience function for wildlife detection
    
    Args:
        image_path: Path to image
        confidence: Minimum confidence threshold
        
    Returns:
        Detection results
    """
    detector = get_detector()
    detector.confidence = confidence
    return detector.detect_image(image_path)
