"""
Quick Demo Training - Uses COCO128 dataset for testing
This trains a small model on minimal data for quick demonstration.
Perfect for testing the pipeline without large dataset.

Usage:
    python quick_train_demo.py
"""

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))

from ultralytics import YOLO
from app.core.config import settings


def train_demo():
    """Train on COCO128 dataset for quick demo."""
    
    print("\n" + "="*70)
    print("🦁 WildGuard AI - Quick Demo Training")
    print("="*70)
    
    print("\n📥 Downloading COCO128 dataset (small demo dataset)...")
    print("   This is ~47 MB - will download automatically")
    
    try:
        # Load YOLOv8 small model
        model = YOLO("yolov8s.pt")
        
        print("\n🚀 Starting demo training...")
        print("   Duration: 3-5 minutes")
        print("   Dataset: COCO128 (128 images)")
        print("   Epochs: 3 (quick demo)")
        
        # Train on COCO128
        results = model.train(
            data="coco128.yaml",
            epochs=3,
            imgsz=640,
            batch=8,
            device="cpu",  # Use CPU if no GPU available
            project=str(settings.MODELS_DIR),
            name="demo_training",
            exist_ok=True,
            verbose=True
        )
        
        # Copy best weights
        best_weights = settings.MODELS_DIR / "demo_training" / "weights" / "best.pt"
        final_weights = settings.MODELS_DIR / "wildguard_best.pt"
        
        if best_weights.exists():
            print(f"\n✅ Demo training completed!")
            print(f"   Best weights: {best_weights}")
            
            import shutil
            shutil.copy(str(best_weights), str(final_weights))
            
            print(f"\n🎉 Model saved to: {final_weights}")
            print(f"\n💡 Next steps:")
            print(f"   1. Restart backend to load new model")
            print(f"   2. Test with real wildlife images")
            print(f"   3. For production: use train_wildlife_model.py with full dataset")
            
            return True
        else:
            print(f"❌ Best weights not found")
            return False
            
    except Exception as e:
        print(f"\n❌ Training failed: {e}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == "__main__":
    try:
        success = train_demo()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        print("\n\n⚠️  Training interrupted")
        sys.exit(1)
