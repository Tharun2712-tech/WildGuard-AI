# WildGuard AI - ML Model Training Status

**Status:** ⚠️ **TRAINING NOT STARTED** (Epochs Pending)  
**Impact:** Detection features disabled (Auth features working)  
**Priority:** Optional (System functional without ML model)

---

## 📊 Current Status

| Component | Status | Notes |
|-----------|--------|-------|
| **YOLOv8 Training** | ⏸️ NOT STARTED | No epochs completed |
| **Trained Model** | ❌ NOT FOUND | models/best.pt missing |
| **Base Model** | ✅ Available | Can auto-download yolov8n.pt |
| **Dataset** | ✅ Available | Images ready for training |
| **Training Script** | ✅ Ready | train_wildlife_model.py exists |
| **Detection API** | 🔴 DISABLED | Waiting for trained model |
| **Auth System** | ✅ WORKING | Independent of ML model |
| **Profile Dashboard** | ✅ WORKING | Independent of ML model |

---

## 🎯 What "Epochs Pending" Means

**Simple Answer:** The ML model hasn't been trained yet. No training has started.

**Technical Details:**
- An "epoch" is one complete pass through the training dataset
- Typical training: 50-100 epochs for good accuracy
- Status: 0 epochs completed (training never started)
- This is **normal** for initial setup!

---

## ⚠️ Why Detection is Disabled

The backend logs show:
```
[WildGuard] ⚠ Could not load main API router: 
WildGuard classifier not found at D:\WildGuard-AI\backend\models\wildguard_classifier_best.pth
[WildGuard] ⚠ Authentication endpoints only - detection features disabled
```

**Reason:** No trained model exists at `models/best.pt`

**Impact:**
- ❌ Cannot detect animals in images
- ❌ Detection API endpoints disabled
- ✅ Authentication works perfectly
- ✅ Profile settings work perfectly
- ✅ User management works perfectly

---

## 🔄 How to Train the Model

### Prerequisites

1. **Dataset Required:**
   - Wildlife images (elephant, tiger, leopard, etc.)
   - YOLO format annotations (.txt files)
   - Recommended: 500+ images per species
   - Current dataset location: `d:\WildGuard-AI\datasets\` or `d:\WildGuard-AI\Wildguard Dataset\`

2. **Hardware:**
   - GPU with CUDA (highly recommended)
   - 8GB+ RAM
   - 10GB+ free disk space

3. **Software:**
   - Python 3.10+
   - PyTorch with CUDA
   - Ultralytics YOLOv8

### Training Command

```bash
# Navigate to backend
cd d:\WildGuard-AI\backend

# Option 1: Default training (50 epochs)
python train_wildlife_model.py

# Option 2: Custom epochs and batch size
python train_wildlife_model.py --epochs 100 --batch 16

# Option 3: Quick test (10 epochs)
python train_wildlife_model.py --epochs 10 --batch 8
```

### Training Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| `--epochs` | 50 | Number of training iterations |
| `--batch` | 16 | Images processed per step |
| `--imgsz` | 640 | Input image size |
| `--data` | auto | Dataset YAML path |

---

## ⏱️ Training Time Estimates

| Dataset Size | Epochs | Hardware | Time |
|--------------|--------|----------|------|
| 100 images | 50 | GPU (CUDA) | ~10 minutes |
| 500 images | 50 | GPU (CUDA) | ~30 minutes |
| 1000 images | 100 | GPU (CUDA) | ~1 hour |
| 5000 images | 100 | GPU (CUDA) | ~3 hours |
| 100 images | 50 | CPU only | ~1 hour |
| 1000 images | 100 | CPU only | ~8 hours |

**Note:** GPU training is 10-20x faster than CPU

---

## 📂 Dataset Structure

Expected directory structure:

```
WildGuard-AI/
├── datasets/
│   ├── images/
│   │   ├── train/
│   │   │   ├── elephant_001.jpg
│   │   │   ├── tiger_001.jpg
│   │   │   └── ...
│   │   ├── val/
│   │   │   ├── elephant_002.jpg
│   │   │   └── ...
│   │   └── test/
│   │       └── ...
│   ├── labels/
│   │   ├── train/
│   │   │   ├── elephant_001.txt
│   │   │   ├── tiger_001.txt
│   │   │   └── ...
│   │   ├── val/
│   │   └── test/
│   └── data.yaml
```

### data.yaml Format

```yaml
# Dataset configuration
path: D:/WildGuard-AI/datasets
train: images/train
val: images/val
test: images/test

# Classes
nc: 16  # number of classes
names: 
  - elephant
  - leopard
  - bear
  - wild_boar
  - monkey
  - deer
  - tiger
  - lion
  - wolf
  - hyena
  - crocodile
  - buffalo
  - jackal
  - fox
  - rabbit
  - peacock
```

---

## 🎓 Training Process

### What Happens During Training

```
1. Load Dataset
   └─ Read images and labels
   └─ Split into train/val/test

2. Download Base Model
   └─ YOLOv8n pretrained weights
   └─ ~6MB download

3. Training Loop (per epoch)
   ├─ Forward pass: predict animal locations
   ├─ Calculate loss: compare predictions vs labels
   ├─ Backward pass: adjust model weights
   └─ Validation: test on val set

4. Save Best Model
   └─ Save model with best validation accuracy
   └─ Output: models/best.pt

5. Generate Metrics
   └─ Confusion matrix
   └─ Precision/Recall curves
   └─ mAP (mean Average Precision)
```

### Training Output Example

```
Epoch   GPU Mem  box_loss  cls_loss  dfl_loss  Instances   Size
  0/50     1.5G     1.234     2.567     1.890        45      640
  1/50     1.5G     1.123     2.345     1.789        48      640
  2/50     1.5G     1.045     2.234     1.678        52      640
  ...
 50/50     1.5G     0.456     0.789     0.567        50      640

Results saved to: runs/detect/train/
Best model saved: models/best.pt
```

---

## ✅ Post-Training Steps

### 1. Verify Model

```bash
# Check model file exists
ls models/best.pt

# Test inference
python -c "from ultralytics import YOLO; model = YOLO('models/best.pt'); model.predict('test_image.jpg')"
```

### 2. Restart Backend

```bash
# Stop current backend (Ctrl+C)
# Start again
cd backend
python -m uvicorn app.main:app --reload
```

**Expected Output:**
```
[WildGuard] ✓ ML model loaded: models/best.pt
[WildGuard] ✓ Detection API enabled
INFO: Uvicorn running on http://0.0.0.0:8000
```

### 3. Test Detection API

```bash
# Upload test image
curl -X POST http://localhost:8000/api/detect \
  -H "Authorization: Bearer <your_token>" \
  -F "file=@test_elephant.jpg"
```

**Expected Response:**
```json
{
  "success": true,
  "detections": [
    {
      "class": "elephant",
      "confidence": 0.89,
      "bbox": {"x1": 100, "y1": 50, "x2": 400, "y2": 300}
    }
  ]
}
```

---

## 📈 Model Performance Metrics

After training, evaluate your model:

| Metric | Good | Excellent | Description |
|--------|------|-----------|-------------|
| **mAP@0.5** | >0.70 | >0.85 | Detection accuracy at 50% overlap |
| **mAP@0.5:0.95** | >0.50 | >0.70 | Accuracy across multiple overlaps |
| **Precision** | >0.75 | >0.90 | Correct detections / total detections |
| **Recall** | >0.70 | >0.85 | Found animals / total animals |
| **Inference Speed** | <100ms | <50ms | Time per image (GPU) |

---

## 🐛 Common Training Issues

### Issue 1: Out of Memory
**Error:** `CUDA out of memory`

**Solution:**
```bash
# Reduce batch size
python train_wildlife_model.py --batch 8

# Or reduce image size
python train_wildlife_model.py --imgsz 416
```

---

### Issue 2: No CUDA/GPU Found
**Warning:** `CUDA not available, using CPU`

**Solution:**
1. Install CUDA Toolkit: https://developer.nvidia.com/cuda-downloads
2. Install PyTorch with CUDA:
   ```bash
   pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
   ```

---

### Issue 3: Dataset Not Found
**Error:** `Dataset not found at: datasets/`

**Solution:**
1. Check dataset path in `data.yaml`
2. Verify images exist in `images/train/`
3. Verify labels exist in `labels/train/`

---

### Issue 4: Poor Accuracy
**Result:** mAP < 0.50

**Solutions:**
- Increase epochs: `--epochs 100`
- More training data (500+ images per class)
- Better image quality
- Accurate labels
- Data augmentation (auto-enabled)

---

## 🎯 Training Priority

### When to Train the Model

**Train NOW if:**
- ✅ You need wildlife detection features
- ✅ You have labeled dataset ready
- ✅ You have GPU available
- ✅ You want complete system functionality

**Train LATER if:**
- ✅ You only need auth/profile features
- ✅ Dataset preparation in progress
- ✅ Testing authentication first
- ✅ No GPU available yet

**Current Recommendation:**  
⚠️ **Training is OPTIONAL**  
The system is fully functional for user management without the ML model.

---

## 📝 Training Checklist

Before starting training:

- [ ] Dataset prepared (images + labels)
- [ ] data.yaml configured
- [ ] GPU with CUDA installed (recommended)
- [ ] PyTorch with CUDA installed
- [ ] 10GB+ free disk space
- [ ] Python dependencies installed
- [ ] Backend stopped (to free GPU memory)

---

## 🎓 Summary

**Current Status:**
- ⚠️ No training has started (0 epochs completed)
- ❌ No trained model exists
- ✅ Training script is ready
- ✅ Dataset may be available
- ✅ System works without ML model

**To Enable Detection Features:**
1. Prepare labeled dataset
2. Run `python train_wildlife_model.py`
3. Wait for training (10 min - 5 hours)
4. Restart backend
5. Test detection API

**Without Training:**
- ✅ Full authentication system
- ✅ Profile settings dashboard
- ✅ User management
- ✅ Database operations
- ❌ Wildlife detection (disabled)

---

## 🆘 Support

**For Training Help:**
- YOLOv8 Docs: https://docs.ultralytics.com/
- Dataset Labeling: https://www.makesense.ai/
- CUDA Setup: https://developer.nvidia.com/cuda-toolkit

**For System Help:**
- Main README: `d:\WildGuard-AI\README.md`
- Debug Report: `d:\WildGuard-AI\DEBUG_REPORT.md`

---

**Training Status:** ⚠️ **PENDING** (Not Started)  
**System Status:** ✅ **OPERATIONAL** (Auth features working)  
**Action Required:** Train model only if detection needed
