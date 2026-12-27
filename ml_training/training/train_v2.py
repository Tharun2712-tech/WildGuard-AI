"""
WildGuard v2 Training Pipeline
================================
Trains YOLOv8s (small — better than nano for small datasets)
on the new properly-labeled diverse wildlife dataset.
Deploys best.pt to models/wildguard_best.pt on completion.
"""

import shutil
from pathlib import Path
from ultralytics import YOLO

DATASET_YAML = Path(__file__).resolve().parent.parent.parent / "datasets" / "wildlife_subset_v3" / "data_v3.yaml"
DEPLOY_PATH  = Path(__file__).resolve().parent.parent.parent / "models" / "wildguard_best.pt"
RUN_DIR      = Path(__file__).resolve().parent / "runs" / "train_v2"

def train():
    print("=" * 60)
    print(" WILDGUARD AI v2: YOLOv8s TRAINING PIPELINE")
    print("=" * 60)
    print(f"Dataset: {DATASET_YAML}")
    print(f"Deploy:  {DEPLOY_PATH}")

    if not DATASET_YAML.exists():
        print(f"[ERROR] Dataset YAML not found: {DATASET_YAML}")
        print("Run datasets/build_proper_dataset.py first.")
        return

    # Use YOLOv8s — better capacity than nano, still fast on CPU
    model = YOLO("yolov8s.pt")

    results = model.train(
        data=str(DATASET_YAML),
        epochs=80,
        batch=8,            # smaller batch for small dataset
        imgsz=640,
        device=None,        # auto CPU/GPU
        project=str(RUN_DIR),
        name="wildguard_v2",
        exist_ok=True,
        save=True,
        plots=True,
        workers=2,
        # Augmentation — heavy to compensate for small dataset
        mosaic=1.0,
        mixup=0.1,
        flipud=0.1,
        fliplr=0.5,
        hsv_h=0.02,
        hsv_s=0.75,
        hsv_v=0.45,
        degrees=10.0,
        translate=0.15,
        scale=0.6,
        # LR
        lr0=0.005,
        lrf=0.01,
        warmup_epochs=5,
        patience=30,        # early stop if no improvement
        cos_lr=True,
    )

    # Deploy best weights
    best_src = RUN_DIR / "wildguard_v2" / "weights" / "best.pt"
    if not best_src.exists():
        # fallback search
        candidates = list(RUN_DIR.rglob("best.pt"))
        if candidates:
            best_src = candidates[0]

    DEPLOY_PATH.parent.mkdir(parents=True, exist_ok=True)

    if best_src.exists():
        shutil.copy2(best_src, DEPLOY_PATH)
        print("=" * 60)
        print(f"[SUCCESS] Model deployed to: {DEPLOY_PATH}")
        print("Restart the backend (or it will auto-reload) to use the new model.")
        print("=" * 60)
    else:
        print(f"[WARNING] best.pt not found at {best_src}")

if __name__ == "__main__":
    train()
