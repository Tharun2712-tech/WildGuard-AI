"""
YOLO Wildlife Intrusion Model Evaluation Suite
==============================================
Academic Script for Member 2 & Member 5:
Evaluates trained or baseline model against the validation or test split.
Outputs genuine mAP@0.5, mAP@0.5:0.95, Precision, Recall, and Confusion Matrix.
"""

import argparse
from pathlib import Path
from ultralytics import YOLO

def parse_args():
    parser = argparse.ArgumentParser(description="Evaluate YOLOv8 Wildlife Model")
    parser.add_argument("--weights", type=str, default="../../models/wildguard_best.pt", help="Path to weights file")
    parser.add_argument("--data", type=str, default="../../datasets/data.yaml", help="Path to data.yaml")
    parser.add_argument("--split", type=str, default="test", choices=["val", "test"], help="Dataset split to evaluate")
    parser.add_argument("--imgsz", type=int, default=640, help="Image size")
    return parser.parse_args()

def evaluate(args):
    weights_path = Path(args.weights)
    if not weights_path.exists():
        # Fallback to yolov8n.pt if custom weights not yet trained
        print(f"[NOTE] Custom weights {weights_path} not found. Falling back to yolov8n.pt for evaluation demo.")
        weights_path = "yolov8n.pt"

    print("=" * 60)
    print(f" EVALUATING MODEL: {weights_path}")
    print(f" Dataset YAML: {args.data} | Split: {args.split}")
    print("=" * 60)

    model = YOLO(str(weights_path))

    metrics = model.val(
        data=args.data,
        split=args.split,
        imgsz=args.imgsz,
        plots=True,
        save_json=True
    )

    print("\n" + "=" * 60)
    print(" GENUINE EXPERIMENTAL EVALUATION RESULTS")
    print("=" * 60)
    print(f" Precision (P):       {metrics.box.mp:.4f}")
    print(f" Recall (R):          {metrics.box.mr:.4f}")
    print(f" mAP @ 0.50:          {metrics.box.map50:.4f}")
    print(f" mAP @ 0.50:0.95:     {metrics.box.map:.4f}")
    print("=" * 60)
    print("Confusion matrix and curves generated in 'runs/detect/val'")

if __name__ == "__main__":
    args = parse_args()
    evaluate(args)

