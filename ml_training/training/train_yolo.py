"""
YOLO Wildlife Intrusion Detection Training Pipeline
==================================================
Academic Script for Member 2 (Machine Learning Engineer):
Executes fine-tuning of YOLOv8 model on the curated wildlife dataset.
Logs training metrics and copies best.pt to the models/ directory.
"""

import os
import shutil
import argparse
from pathlib import Path
from ultralytics import YOLO

def parse_args():
    parser = argparse.ArgumentParser(description="Train YOLOv8 on Wildlife Intrusion Dataset")
    parser.add_argument("--data", type=str, default="../../datasets/data.yaml", help="Path to data.yaml")
    parser.add_argument("--model", type=str, default="yolov8n.pt", help="Pretrained baseline model (yolov8n.pt or yolov8s.pt)")
    parser.add_argument("--epochs", type=int, default=50, help="Number of training epochs")
    parser.add_argument("--batch", type=int, default=16, help="Batch size")
    parser.add_argument("--imgsz", type=int, default=640, help="Image resolution size")
    parser.add_argument("--device", type=str, default="", help="Device: '0' for GPU, 'cpu' for CPU")
    parser.add_argument("--project", type=str, default="runs/train", help="Run directory")
    parser.add_argument("--name", type=str, default="wildguard_yolo", help="Experiment name")
    return parser.parse_args()

def train(args):
    data_path = Path(args.data).resolve()
    print("=" * 60)
    print(" WILDGUARD AI: YOLOv8 FINE-TUNING PIPELINE")
    print("=" * 60)
    print(f"Data YAML: {data_path}")
    print(f"Base Model: {args.model}")
    print(f"Epochs: {args.epochs} | Batch Size: {args.batch} | Img Size: {args.imgsz}")

    # Initialize model
    model = YOLO(args.model)

    # Train
    results = model.train(
        data=str(data_path),
        epochs=args.epochs,
        batch=args.batch,
        imgsz=args.imgsz,
        device=args.device if args.device else None,
        project=args.project,
        name=args.name,
        save=True,
        plots=True,
        workers=2
    )

    # Copy best weights to models/ folder
    best_weights_src = Path(results.save_dir) / "weights" / "best.pt" if hasattr(results, "save_dir") else (Path(args.project) / args.name / "weights" / "best.pt")
    if not best_weights_src.exists():
        fallback_check = Path(args.project) / args.name / "weights" / "best.pt"
        if fallback_check.exists():
            best_weights_src = fallback_check

    dest_models_dir = Path(__file__).resolve().parent.parent.parent / "models"
    dest_models_dir.mkdir(parents=True, exist_ok=True)
    best_weights_dst = dest_models_dir / "wildguard_best.pt"

    if best_weights_src.exists():
        shutil.copy2(best_weights_src, best_weights_dst)
        print("=" * 60)
        print(f"[SUCCESS] Trained weights deployed to: {best_weights_dst}")
        print("The backend will now automatically pick up this custom model!")
        print("=" * 60)
    else:
        print(f"[NOTE] Check training logs in {best_weights_src}")

if __name__ == "__main__":
    args = parse_args()
    train(args)

