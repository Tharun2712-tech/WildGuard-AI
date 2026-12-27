"""
WildGuard AI - Wildlife Classifier Training
Uses YOLOv8 classification on the WildGuard Dataset (15 classes, 9084 images)
Saves best model to: d:/WildGuard-AI/models/wildguard_classifier_best.pth
"""

import sys
import shutil
from pathlib import Path

DATASET_ROOT = Path("d:/WildGuard-AI/datasets/WildGuard_Dataset/Dataset")
TRAIN_DIR    = DATASET_ROOT / "train"
VAL_DIR      = DATASET_ROOT / "validation"
TEST_DIR     = DATASET_ROOT / "test"
MODELS_DIR   = Path("d:/WildGuard-AI/models")
MODELS_DIR.mkdir(parents=True, exist_ok=True)

EPOCHS     = 50
BATCH      = 16
IMGSZ      = 224
BASE_MODEL = "yolov8s-cls.pt"   # small classification model

CLASSES = [
    "Armadilles","Bear","Birds","Cow","Crocodile","Deer",
    "Elephant","Goat","Horse","Jaguar","Monkey","Rabbit",
    "Skunk","Tiger","Wild Boar"
]

def count_images(folder: Path) -> int:
    return sum(1 for _ in folder.rglob("*.jpg")) + \
           sum(1 for _ in folder.rglob("*.jpeg")) + \
           sum(1 for _ in folder.rglob("*.png"))

def main():
    print("\n" + "="*70)
    print("  WildGuard AI - Wildlife Classifier Training")
    print("="*70)

    # Verify dataset
    for split, path in [("train", TRAIN_DIR), ("validation", VAL_DIR), ("test", TEST_DIR)]:
        if not path.exists():
            print(f"[ERR]  {split} directory not found: {path}")
            sys.exit(1)
        n = count_images(path)
        print(f"[OK]   {split:12s}: {n:5d} images  ->  {path}")

    print(f"\n[INFO] Classes ({len(CLASSES)}): {', '.join(CLASSES)}")
    print(f"[INFO] Config : {EPOCHS} epochs | batch {BATCH} | img {IMGSZ}px | {BASE_MODEL}")
    print(f"[INFO] Output : {MODELS_DIR}\n")

    try:
        from ultralytics import YOLO
        import torch
        device = "0" if torch.cuda.is_available() else "cpu"
        print(f"[INFO] Device : {'GPU (CUDA)' if device == '0' else 'CPU (no GPU found)'}")
    except ImportError:
        print("[ERR]  ultralytics not installed. Run: pip install ultralytics")
        sys.exit(1)

    print("\n[GO]   Starting training...\n")

    model = YOLO(BASE_MODEL)

    results = model.train(
        data=str(DATASET_ROOT),   # YOLOv8 cls accepts folder with train/val/test subfolders
        epochs=EPOCHS,
        batch=BATCH,
        imgsz=IMGSZ,
        device=device,
        patience=15,
        save=True,
        plots=True,
        workers=2,
        project=str(MODELS_DIR / "runs"),
        name="wildguard_cls",
        exist_ok=True,
        verbose=True,
        optimizer="AdamW",
        lr0=0.001,
        warmup_epochs=3,
    )

    # Locate weights
    best_pt   = MODELS_DIR / "runs" / "wildguard_cls" / "weights" / "best.pt"
    target_pt = MODELS_DIR / "wildguard_classifier_best.pth"

    if best_pt.exists():
        shutil.copy2(best_pt, target_pt)
        shutil.copy2(best_pt, MODELS_DIR / "best.pt")
        print("\n" + "="*70)
        print("  TRAINING COMPLETE")
        print("="*70)
        print(f"\n  Classifier : {target_pt}")
        print(f"  Detection  : {MODELS_DIR / 'best.pt'}")
        print("\n  -> Restart the backend to enable wildlife detection!\n")
    else:
        print(f"\n[ERR] best.pt not found at {best_pt}")
        sys.exit(1)

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\nTraining interrupted by user.")
        sys.exit(1)
