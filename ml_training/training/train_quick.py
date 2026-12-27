"""
WildGuard Quick 5-Epoch Training
==================================
Fine-tunes on the v3 dataset for 5 epochs only.
Resumes from existing partial weights if available.
Deploys to models/wildguard_best.pt on completion.
"""

import shutil
from pathlib import Path
from ultralytics import YOLO

DATASET_YAML  = Path(__file__).resolve().parent.parent.parent / "datasets" / "wildlife_subset_v3" / "data_v3.yaml"
DEPLOY_PATH   = Path(__file__).resolve().parent.parent.parent / "models" / "wildguard_best.pt"
PARTIAL_WEIGHTS = Path(__file__).resolve().parent / "runs" / "train_v2" / "wildguard_v2" / "weights" / "last.pt"
RUN_DIR       = Path(__file__).resolve().parent / "runs" / "quick5"

def train():
    print("=" * 60)
    print(" WILDGUARD QUICK 5-EPOCH TRAINING")
    print("=" * 60)

    # Use partial weights if they exist (saves restarting from scratch)
    if PARTIAL_WEIGHTS.exists():
        start_model = str(PARTIAL_WEIGHTS)
        print(f"Resuming from: {start_model}")
    else:
        start_model = "yolov8s.pt"
        print(f"Starting fresh from: {start_model}")

    model = YOLO(start_model)

    results = model.train(
        data=str(DATASET_YAML),
        epochs=5,
        batch=8,
        imgsz=640,
        device=None,
        project=str(RUN_DIR),
        name="run",
        exist_ok=True,
        save=True,
        plots=False,
        workers=2,
        # Augmentation
        mosaic=1.0,
        fliplr=0.5,
        hsv_h=0.02,
        hsv_s=0.75,
        hsv_v=0.45,
        degrees=10.0,
        scale=0.5,
        lr0=0.001,
        patience=5,
        verbose=True,
    )

    # Deploy
    best_src = RUN_DIR / "run" / "weights" / "best.pt"
    if not best_src.exists():
        candidates = list(RUN_DIR.rglob("best.pt"))
        if candidates:
            best_src = candidates[0]

    DEPLOY_PATH.parent.mkdir(parents=True, exist_ok=True)

    if best_src.exists():
        shutil.copy2(best_src, DEPLOY_PATH)
        print("=" * 60)
        print(f"[SUCCESS] Deployed to: {DEPLOY_PATH}")
        print("=" * 60)
    else:
        print(f"[ERROR] best.pt not found at {best_src}")

if __name__ == "__main__":
    train()
