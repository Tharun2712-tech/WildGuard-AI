"""
WildGuard AI - YOLO Model Training Script

Train a custom YOLOv8 model on wildlife dataset.
Supports downloading dataset from Roboflow or using local dataset.

Usage:
    python train_wildlife_model.py --epochs 50 --batch 16 --dataset roboflow
    python train_wildlife_model.py --epochs 100 --batch 32 --dataset local --data-path /path/to/dataset
"""

import sys
import argparse
from pathlib import Path
import os

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent))

from ultralytics import YOLO
from app.core.config import settings


def download_roboflow_dataset(api_key=None):
    """Download wildlife dataset from Roboflow."""
    print("\n📥 Downloading dataset from Roboflow...")
    
    try:
        from roboflow import Roboflow
        
        if not api_key:
            api_key = input("Enter your Roboflow API key: ").strip()
        
        rf = Roboflow(api_key=api_key)
        project = rf.workspace().project("wildguard-ai")
        dataset = project.download("yolov8")
        
        print(f"✅ Dataset downloaded to: {dataset.location}")
        return dataset.location
    except ImportError:
        print("❌ roboflow library not installed. Install with: pip install roboflow")
        return None
    except Exception as e:
        print(f"❌ Error downloading dataset: {e}")
        return None


def validate_local_dataset(dataset_path):
    """Validate local dataset structure."""
    dataset_path = Path(dataset_path)
    
    required_dirs = ["images", "labels"]
    required_splits = ["train", "val", "test"]
    
    print(f"\n🔍 Validating dataset at: {dataset_path}")
    
    for dir_name in required_dirs:
        dir_path = dataset_path / dir_name
        if not dir_path.exists():
            print(f"❌ Missing directory: {dir_path}")
            return False
        
        for split in required_splits:
            split_path = dir_path / split
            if not split_path.exists():
                print(f"⚠️  Warning: {split_path} not found")
            else:
                count = len(list(split_path.glob("*")))
                print(f"✅ {split_path}: {count} files")
    
    # Check for data.yaml
    yaml_path = dataset_path / "data.yaml"
    if not yaml_path.exists():
        print(f"❌ Missing data.yaml at {yaml_path}")
        return False
    
    print(f"✅ Dataset validated successfully!")
    return True


def train_model(dataset_path, epochs=50, batch_size=16, imgsz=640, device=0):
    """Train YOLOv8 model on wildlife dataset."""
    
    print("\n" + "="*70)
    print("🦁 WildGuard AI - Model Training Started")
    print("="*70)
    
    # Check if CUDA available
    try:
        import torch
        if not torch.cuda.is_available() and device != "cpu" and device >= 0:
            print("\n⚠️  CUDA not available. Switching to CPU...")
            device = "cpu"
    except:
        pass
    
    print(f"\n📊 Training Configuration:")
    print(f"   Dataset: {dataset_path}")
    print(f"   Epochs: {epochs}")
    print(f"   Batch Size: {batch_size}")
    print(f"   Image Size: {imgsz}")
    print(f"   Device: {device}")
    if device == "cpu":
        print(f"   ⚠️  Note: CPU training is slow. GPU recommended.")
    
    try:
        # Load base model
        print(f"\n📦 Loading base model: yolov8m.pt")
        model = YOLO("yolov8m.pt")
        
        # Train model
        print(f"\n🚀 Starting training... (this may take a while)")
        print(f"   Logs will be saved to: {settings.MODELS_DIR}/runs/detect")
        
        results = model.train(
            data=str(dataset_path / "data.yaml"),
            epochs=epochs,
            imgsz=imgsz,
            batch=batch_size,
            device=device,
            patience=20,  # Early stopping
            save=True,
            cache=True,
            workers=4,
            project=str(settings.MODELS_DIR),
            name="wildguard_training",
            exist_ok=True,
            verbose=True
        )
        
        # Get best weights
        best_weights = settings.MODELS_DIR / "wildguard_training" / "weights" / "best.pt"
        final_weights = settings.MODELS_DIR / "wildguard_best.pt"
        
        if best_weights.exists():
            print(f"\n✅ Training completed!")
            print(f"   Best weights: {best_weights}")
            print(f"   Copying to: {final_weights}")
            
            import shutil
            shutil.copy(str(best_weights), str(final_weights))
            
            print(f"\n🎉 Model ready at: {final_weights}")
            return True
        else:
            print(f"❌ Best weights not found at {best_weights}")
            return False
            
    except Exception as e:
        print(f"\n❌ Training failed: {e}")
        import traceback
        traceback.print_exc()
        return False


def validate_model(model_path, dataset_path):
    """Validate trained model on test set."""
    
    print(f"\n{'='*70}")
    print("🧪 Validating Model")
    print("="*70)
    
    try:
        model = YOLO(str(model_path))
        
        print(f"\n📊 Running validation on test set...")
        results = model.val(
            data=str(dataset_path / "data.yaml"),
            project=str(settings.MODELS_DIR),
            name="validation",
            exist_ok=True
        )
        
        print(f"\n✅ Validation Results:")
        print(f"   mAP50: {results.box.map50:.3f}")
        print(f"   mAP50-95: {results.box.map:.3f}")
        
        return True
    except Exception as e:
        print(f"\n❌ Validation failed: {e}")
        return False


def quick_test(model_path, image_path):
    """Quick test on single image."""
    
    print(f"\n{'='*70}")
    print("🧪 Quick Test on Sample Image")
    print("="*70)
    
    image_path = Path(image_path)
    if not image_path.exists():
        print(f"❌ Image not found: {image_path}")
        return False
    
    try:
        model = YOLO(str(model_path))
        print(f"\n🔍 Running inference on: {image_path}")
        
        results = model.predict(
            source=str(image_path),
            conf=0.35,
            save=True,
            project=str(settings.MODELS_DIR),
            name="test_inference"
        )
        
        print(f"\n✅ Inference complete!")
        for result in results:
            if len(result.boxes) > 0:
                print(f"   Detections: {len(result.boxes)}")
                for box in result.boxes:
                    print(f"      - {result.names[int(box.cls)]} ({float(box.conf):.2%})")
            else:
                print(f"   No detections found")
        
        return True
    except Exception as e:
        print(f"\n❌ Test failed: {e}")
        return False


def main():
    parser = argparse.ArgumentParser(
        description="Train YOLOv8 model for wildlife detection"
    )
    
    parser.add_argument(
        "--epochs",
        type=int,
        default=50,
        help="Number of training epochs (default: 50)"
    )
    parser.add_argument(
        "--batch",
        type=int,
        default=16,
        help="Batch size (default: 16)"
    )
    parser.add_argument(
        "--imgsz",
        type=int,
        default=640,
        help="Image size (default: 640)"
    )
    parser.add_argument(
        "--dataset",
        choices=["roboflow", "local"],
        default="roboflow",
        help="Dataset source (default: roboflow)"
    )
    parser.add_argument(
        "--data-path",
        type=str,
        help="Path to local dataset (required if dataset=local)"
    )
    parser.add_argument(
        "--device",
        type=int,
        default=0,
        help="Device index (0 for GPU:0, -1 for CPU)"
    )
    parser.add_argument(
        "--roboflow-key",
        type=str,
        help="Roboflow API key"
    )
    parser.add_argument(
        "--validate",
        action="store_true",
        help="Validate model after training"
    )
    parser.add_argument(
        "--test-image",
        type=str,
        help="Path to test image for quick inference"
    )
    
    args = parser.parse_args()
    
    # Determine dataset path
    if args.dataset == "roboflow":
        dataset_path = download_roboflow_dataset(args.roboflow_key)
        if not dataset_path:
            print("\n❌ Failed to download dataset. Exiting.")
            return False
    else:
        if not args.data_path:
            print("\n❌ --data-path required when using local dataset")
            return False
        dataset_path = args.data_path
    
    # Validate dataset
    if not validate_local_dataset(dataset_path):
        print("\n❌ Dataset validation failed. Exiting.")
        return False
    
    # Train model
    success = train_model(
        dataset_path,
        epochs=args.epochs,
        batch_size=args.batch,
        imgsz=args.imgsz,
        device=args.device
    )
    
    if not success:
        return False
    
    # Validate if requested
    if args.validate:
        validate_model(settings.CUSTOM_MODEL_PATH, dataset_path)
    
    # Test on image if provided
    if args.test_image:
        quick_test(settings.CUSTOM_MODEL_PATH, args.test_image)
    
    print(f"\n{'='*70}")
    print("✅ Training Complete!")
    print(f"{'='*70}")
    print(f"\n📍 Model saved to: {settings.CUSTOM_MODEL_PATH}")
    print(f"\n💡 Tips:")
    print(f"   1. Model will auto-load on next backend restart")
    print(f"   2. Check logs in: {settings.MODELS_DIR}/wildguard_training")
    print(f"   3. Use tensorboard to visualize: tensorboard --logdir {settings.MODELS_DIR}")
    
    return True


if __name__ == "__main__":
    try:
        success = main()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        print("\n\n⚠️  Training interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Fatal error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
