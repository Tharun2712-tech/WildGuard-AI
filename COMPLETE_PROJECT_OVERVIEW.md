# WildGuard AI - Complete Project Overview

## 1. Project Summary

WildGuard AI is an end-to-end wildlife intrusion detection and monitoring platform for:

- Forest and wildlife departments
- Agricultural perimeter teams
- Conservation researchers
- Human-wildlife conflict monitoring

The system accepts images, videos, webcam frames, RTSP/HLS/HTTP live streams, and images from a watched folder. It detects animal regions, identifies the likely species, estimates behavior and risk, stores the event, and generates alerts.

The application uses:

- React 18 and Vite for the frontend
- FastAPI and Uvicorn for the backend
- YOLOv8 for animal-region localization
- MobileNetV3-Small for 15-class wildlife classification
- SQLAlchemy with SQLite or PostgreSQL
- JWT authentication
- ntfy for push notifications
- Optional SMS and email notifications

## 2. System Architecture

```text
Image / Video / Webcam / Live Stream / Watched Folder
                        |
                        v
        React 18 + Vite Frontend - Port 5173
                        |
                        | REST API and JWT
                        v
           FastAPI Backend - Port 8000
                        |
       +----------------+----------------+
       |                                 |
       v                                 v
YOLOv8 Animal Detector             SQLAlchemy Database
       |
       v
YOLO-detected animal crops
       |
       v
MobileNetV3-Small
15-class species classifier
       |
       v
Species, confidence, and bounding boxes
       |
       v
Behavior heuristic + risk engine
       |
       v
Detection event and individual details
       |
       v
Alert rules and notifications
```

## 3. Complete Project Structure

```text
WildGuard-AI/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth_endpoints.py
│   │   │   ├── endpoints.py
│   │   │   └── user_endpoints.py
│   │   ├── auth/
│   │   │   └── auth.py
│   │   ├── core/
│   │   │   └── config.py
│   │   ├── database/
│   │   │   ├── session.py
│   │   │   └── postgres_migration.py
│   │   ├── ml/
│   │   │   ├── detector.py
│   │   │   └── wildguard_classifier.py
│   │   ├── models/
│   │   │   └── models.py
│   │   ├── schemas/
│   │   │   └── schemas.py
│   │   ├── services/
│   │   │   ├── alert_service.py
│   │   │   ├── analytics_service.py
│   │   │   ├── auth_service.py
│   │   │   ├── behavior_service.py
│   │   │   ├── escalation_service.py
│   │   │   ├── folder_scanner.py
│   │   │   ├── forest_dept_service.py
│   │   │   ├── notification_service.py
│   │   │   ├── risk_engine.py
│   │   │   ├── settings_service.py
│   │   │   └── sms_service.py
│   │   └── main.py
│   ├── static/
│   │   ├── audio/
│   │   ├── annotated/
│   │   └── uploads/
│   ├── tests/
│   ├── wildguard.db
│   ├── yolov8n.pt
│   ├── yolov8s.pt
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── dist/
│   └── package.json
│
├── datasets/
│   ├── WildGuard_Dataset/
│   ├── build_pig_dataset.py
│   ├── build_16_animals_dataset.py
│   ├── train_wildguard_classifier.py
│   ├── continue_training.py
│   ├── continue_training_night_vision.py
│   └── dataset documentation
│
├── models/
│   ├── wildguard_classifier_best.pth
│   ├── wildguard_best.pt
│   ├── yolov8m.pt
│   └── training result directories
│
├── ml_training/
│   ├── preprocessing/
│   ├── training/
│   └── evaluation/
│
├── documentation/
├── research_paper/
├── COMPLETE_PROJECT_OVERVIEW.md
├── README.md
├── run_wildguard.bat
└── START_HERE.bat
```

## 4. Frontend

The frontend is a React 18 application served by Vite.

### Frontend Pages

- Introduction page
- Login
- Registration
- Monitoring dashboard
- Detection page
- Event history
- Analytics
- Alerts
- Settings
- Profile settings

### Frontend Responsibilities

- JWT authentication state
- Protected routes
- Image and video upload
- Drag-and-drop input
- Webcam capture
- Live-stream configuration
- Detection result visualization
- Annotated image display
- Detection timeline
- Alert acknowledgement
- Analytics charts
- Theme and animation components

The frontend uses:

- React Router
- Axios
- Recharts
- Lucide icons
- Motion animation components
- Vite proxying for `/api` and `/static`

## 5. Backend

The backend is a FastAPI application started by Uvicorn.

Primary responsibilities:

- Authentication and authorization
- Database management
- Image and video processing
- Animal object detection
- Species classification
- Behavior analysis
- Risk assessment
- Event persistence
- Alert generation
- Push, SMS, and email notifications
- Folder scanning
- Live-stream frame capture
- Static image serving

The default database is SQLite:

```text
sqlite:///./wildguard.db
```

PostgreSQL is supported through the `DATABASE_URL` environment variable.

## 6. Database Models

### Users

Stores:

- Username
- Email
- Hashed password
- Verification state
- Account activation state
- Full name
- Phone
- Organization
- Designation
- OTP and OTP creation time
- Creation and update timestamps

### Species

Stores:

- Species name
- Scientific name
- Hazard level
- Description

### Detection Events

Stores:

- Associated user
- Original filename
- Original image path
- Annotated image path
- Timestamp
- Detection count
- Overall risk level
- Risk explanation
- Location
- Camera ID
- Primary species
- Primary confidence
- Model version

### Detection Details

Stores:

- Event ID
- Species name
- Confidence
- Estimated behavior
- Bounding-box coordinates

### Alerts

Stores:

- Event ID
- Species
- Severity
- Message
- Acknowledgement state
- Acknowledgement metadata
- Escalation information
- Creation timestamp

### Alert Configurations

Stores:

- Species
- Minimum confidence
- Minimum detection count
- Severity
- Enabled state
- Escalation settings

### System Settings

Stores key-value configuration for notification and system services.

### Notification Logs

Stores notification type, recipient, message, delivery status, and errors.

## 7. Authentication

The authentication system supports:

- Username/password login
- JWT tokens
- 24-hour token expiration
- bcrypt password hashing
- Six-digit OTP registration
- Ten-minute OTP expiration
- OTP resend
- Password changes
- Admin account bypass
- Protected routes

The admin username is `Adithya10`.

Regular user registration creates a local unverified user and sends an OTP to a shared ntfy topic. The user must verify the OTP before login.

The system also maintains a local registered-users JSON file for registration records.

## 8. Detection Pipeline

### Stage 1: Animal Object Detection

The active object detector is YOLOv8s:

```text
backend/yolov8s.pt
```

The detector is configured for COCO animal classes such as:

- Bird
- Cat
- Dog
- Horse
- Sheep
- Cow
- Elephant
- Bear
- Zebra
- Giraffe

### Stage 2: Animal Crop Extraction

For every YOLO bounding box:

1. Coordinates are validated.
2. The animal region is cropped from the source image.
3. The crop is converted to RGB format.
4. The crop is passed to the species classifier.

### Stage 3: 15-Class Wildlife Classification

The custom classifier is:

```text
MobileNetV3-Small
models/wildguard_classifier_best.pth
```

Classification performs:

1. Resize to 224 × 224 pixels.
2. Convert to a tensor.
3. Normalize using ImageNet mean and standard deviation.
4. Run a forward pass.
5. Apply softmax.
6. Select the highest-confidence species.

Final confidence combines YOLO object confidence with MobileNet species confidence:

```text
Final confidence =
YOLO object confidence × MobileNet species confidence
```

### Stage 4: Behavior Classification

The behavior service uses image-analysis heuristics based on:

- Blur and sharpness
- Edge density
- Brightness
- Blue/red color ratios
- Lower-image brightness

Estimated behaviors:

- Grazing
- Charging
- Running
- Resting
- Standing
- Drinking
- Unknown

This is a heuristic service, not a trained behavior-recognition model.

### Stage 5: Risk Assessment

The rule-based risk engine produces:

- LOW
- MEDIUM
- HIGH

Risk is determined using:

- Species hazard level
- Species hazard weight
- Detection count
- Herd or pack size
- Nighttime detection
- Charging behavior

Nighttime detections receive an increased severity multiplier because they occur between 18:00 and 06:00.

### Stage 6: Alert Rules

The alert service applies per-species configuration:

- Minimum confidence
- Minimum count
- Severity
- Enabled or disabled state

An alert is created only when:

```text
species count >= minimum count
AND
maximum species confidence >= minimum confidence
```

## 9. Active Wildlife Classes

The custom 15-class classifier supports:

1. Armadilles
2. Bear
3. Birds
4. Cow
5. Crocodile
6. Deer
7. Elephant
8. Goat
9. Horse
10. Jaguar
11. Monkey
12. Rabbit
13. Skunk
14. Tiger
15. Wild Boar

The database also contains an older or expanded 16-species catalog, including leopard, lion, wolf, hyena, buffalo, jackal, fox, and peacock. These species are not all represented by the current 15-class classifier.

## 10. Dataset Information

### Primary Active Dataset

Name:

```text
WildGuard Dataset
```

Location:

```text
Wildguard Dataset/Dataset/
datasets/WildGuard_Dataset/Dataset/
```

It contains 9,084 image files organized as folders.

| Split | Image Count |
|---|---:|
| Training | 7,262 |
| Validation | 923 |
| Test | 899 |
| Total | 9,084 |

The approximate split ratio is 80% training, 10% validation, and 10% test.

### Class Distribution

| Class | Total Images |
|---|---:|
| Armadilles | 1,196 |
| Horse | 1,055 |
| Jaguar | 898 |
| Elephant | 798 |
| Rabbit | 778 |
| Deer | 726 |
| Skunk | 645 |
| Wild Boar | 581 |
| Bear | 511 |
| Tiger | 431 |
| Cow | 395 |
| Goat | 297 |
| Monkey | 284 |
| Crocodile | 254 |
| Birds | 235 |

### Dataset Format

```text
train/<class>/<images>
validation/<class>/<images>
test/<class>/<images>
```

This is a classification dataset. It does not contain bounding-box annotations for the MobileNet classifier.

### Dataset Augmentation

Training augmentation includes:

- Resize to 224 × 224
- Random horizontal flip
- Random rotation up to 15 degrees
- Random brightness adjustment
- Random contrast adjustment
- Tensor conversion
- ImageNet normalization

Validation and test images use:

- Resize
- Tensor conversion
- ImageNet normalization

### Related Dataset Sources

The repository documents additional or experimental datasets:

- WCS Camera Traps
- SWG Camera Traps
- COCO
- Open Images V6
- Pig-detection dataset
- 16-animal dataset

These sources are mainly:

- Pretrained/fallback sources
- Planned dataset sources
- Experimental object-detection datasets
- Historical project work

The verified active classifier dataset is the 9,084-image WildGuard Dataset.

## 11. Model Training

### MobileNetV3 Training

Training configuration:

- Architecture: MobileNetV3-Small
- Initial weights: ImageNet pretrained weights
- Input size: 224 × 224
- Batch size: 16
- Learning rate: 0.001
- Optimizer: Adam
- Loss: CrossEntropyLoss
- Scheduler: ReduceLROnPlateau
- Device: CPU or CUDA, depending on availability
- Number of workers: 4

The classification head is replaced with a 15-output linear layer.

### Training Metrics

Project documentation reports:

- Initial validation accuracy: approximately 83%
- Accuracy after 10 epochs: approximately 88.84%
- Best reported validation accuracy: approximately 89.6%
- Training checkpoint: epoch 14
- Initial training sessions: 20 completed epochs
- Night-vision training: planned for epochs 21–30

Night-vision support is not fully verified unless the updated checkpoint and test results have been validated.

### YOLO Training

Separate YOLO scripts exist for:

- Pig detection
- 16-animal detection
- Quick training
- YOLOv2-style experiments
- COCO-to-YOLO conversion
- Model evaluation

The active application primarily uses a pretrained YOLOv8s model for animal detection and the custom MobileNet model for species classification.

## 12. Input Workflows

### Image Workflow

1. User uploads or selects an image.
2. The backend validates the extension.
3. Files above 100 MB are rejected.
4. The original image is stored in `static/uploads`.
5. YOLO detects animal regions.
6. MobileNet identifies species.
7. Behavior is estimated.
8. Risk is evaluated.
9. Detection details are stored.
10. Alerts and notifications are generated.
11. An annotated image is returned.

Supported image formats:

- JPG
- JPEG
- PNG
- WEBP
- BMP

### Video Workflow

1. The video is stored in the uploads directory.
2. OpenCV reads frames.
3. Frames are sampled once per second.
4. Every frame is sent through the detector.
5. Species detections are combined across frames.
6. The frame with the largest number of detections is selected.
7. A timestamped detection timeline is generated.
8. Temporary extracted frames are deleted.

Supported video formats:

- MP4
- AVI
- MOV
- WEBM
- MKV
- FLV
- WMV

### Webcam Workflow

1. The browser requests camera permissions.
2. The browser captures a JPEG frame.
3. The frame is uploaded to `/api/detect`.
4. The same image workflow is used.

### Live-Stream Workflow

Supported stream types:

- RTSP
- RTSPS
- HLS
- HTTP
- HTTPS

The backend captures a frame and converts it to JPEG before running detection.

### Folder-Scanning Workflow

1. The user provides a folder path.
2. A background thread starts watching the folder.
3. Images are checked at the configured interval.
4. New supported images are copied to uploads.
5. Detection is executed.
6. Events and alerts are created.
7. Already processed files are ignored.

## 13. API Endpoints

All backend routes use `/api`.

### Authentication

```text
POST /api/auth/register
POST /api/auth/verify-otp
POST /api/auth/resend-otp
POST /api/auth/login
GET  /api/auth/me
POST /api/auth/change-password
POST /api/auth/logout
```

### System and Models

```text
GET  /api/health
GET  /api/model/info
POST /api/model/reload
POST /api/detect
POST /api/detect/stream/frame
```

### Events

```text
GET    /api/events
GET    /api/events/{event_id}
DELETE /api/events/{event_id}
```

### Analytics

```text
GET /api/analytics/summary
GET /api/analytics/species
GET /api/analytics/timeline
```

### Alerts

```text
GET  /api/alerts
POST /api/alerts/{alert_id}/ack
GET  /api/alerts/configs
POST /api/alerts/configure
GET  /api/escalations
```

### Notifications

```text
POST /api/notifications/test
GET  /api/notifications/config
```

### Folder Scanner

```text
POST /api/scanner/start
POST /api/scanner/stop
GET  /api/scanner/status
```

### Settings

```text
GET  /api/settings/all
POST /api/settings/sms
POST /api/settings/email
POST /api/settings/escalation
POST /api/settings/email/test
POST /api/settings/sms/test
```

## 14. Notification System

### ntfy Push Notifications

Default ntfy topic:

```text
wildguard-ai-alerts
```

Severity behavior:

| Severity | Priority | Sound |
|---|---|---|
| HIGH | urgent | alarm |
| MEDIUM | high | warning |
| LOW | default | default |

High-severity notifications use a three-second vibration pattern.

Medium-severity notifications use a pulsing vibration pattern.

Notifications contain:

- Species
- Detection count
- Confidence
- Location
- Camera ID
- Event ID
- Risk severity
- Action guidance
- Annotated image attachment when available

### SMS

SMS configuration supports:

- Enabled or disabled state
- Recipient phone
- Carrier configuration
- Test delivery

Delivery implementation depends on the configured external service.

### Email

Email configuration supports:

- SMTP account
- SMTP password
- Recipient email
- Severity filtering
- Test delivery
- Optional annotated image attachment

### Forest Department Notification

The forest department service provides:

- Species mapping
- Severity
- Confidence
- Location
- Camera ID
- Event ID
- Simulated district and village routing

This implementation is primarily a demonstration and does not replace an official forest-department dispatch system.

## 15. Analytics

The analytics service provides:

- Total event count
- Total detected animal count
- High-risk event count
- Medium-risk event count
- Low-risk event count
- Active alert count
- Species distribution
- Species percentages
- Hazard levels
- Daily detection totals
- Daily high-risk totals

The analytics service aggregates SQLAlchemy records in the database.

## 16. Configuration

Important environment settings include:

```text
DATABASE_URL
SECRET_KEY
ADMIN_EMAIL
SMTP_SERVER
SMTP_PORT
SMTP_USERNAME
SMTP_PASSWORD
SMTP_FROM_EMAIL
ENABLE_PUSH_NOTIFICATIONS
NTFY_SERVER_URL
NTFY_TOPIC
DEFAULT_CONFIDENCE
```

The default frontend URL is:

```text
http://127.0.0.1:5173
```

The default backend URL is:

```text
http://127.0.0.1:8000
```

## 17. Running the Project

### Backend

```powershell
cd D:\WildGuard-AI\backend
.\venv\Scripts\activate
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Swagger API documentation:

```text
http://127.0.0.1:8000/docs
```

ReDoc API documentation:

```text
http://127.0.0.1:8000/redoc
```

### Frontend

```powershell
cd D:\WildGuard-AI\frontend
npm install
npm run dev
```

### Windows Launcher

The repository provides:

- `run_wildguard.bat`
- `START_HERE.bat`

These launch or coordinate the backend and frontend processes.

## 18. Testing

The project contains frontend motion and page test scripts:

- Motion primitives
- Dashboard
- Detection page
- Settings and profile
- Authentication
- Phase 9 validation

The backend contains pytest configuration and test files for authentication and notification behavior.

Recommended verification:

1. Test backend `/api/health`.
2. Test frontend login.
3. Upload an elephant image.
4. Upload a deer or monkey image.
5. Test multiple species.
6. Test a video.
7. Test webcam capture.
8. Test RTSP/HLS/HTTP capture.
9. Verify event persistence.
10. Verify alert acknowledgement.
11. Verify analytics totals.
12. Verify ntfy delivery.
13. Verify optional SMS and email delivery.

## 19. Current Known State

Several repository areas contain overlapping or legacy implementations:

- The README may describe 16 production classes, while the active classifier has 15 classes.
- The database seeds an expanded species catalog, but it is not identical to the classifier catalog.
- Some documentation describes a YOLO-only pipeline, while the active pipeline uses YOLO plus MobileNet.
- Night-vision training is planned or not fully verified.
- Forest-department routing is mainly a demonstration service.
- Push notifications remain disabled unless configured.
- SMS and email require external credentials.
- Behavior detection is heuristic rather than trained.
- COCO and external camera-trap datasets are mainly documented or experimental sources.
- The 9,084-image WildGuard Dataset is the verified active classification dataset.

## 20. Research and Academic Overview

The project can be described academically as:

> An end-to-end wildlife intrusion detection platform combining a lightweight object-localization model, a fine-tuned 15-class image classifier, rule-based risk assessment, behavior heuristics, event management, and multi-channel notification.

Suitable research contributions include:

- YOLO-MobileNet hybrid detection architecture
- CPU-oriented wildlife image classification
- 15-class domain-specific dataset
- Explainable species and risk information
- Nighttime risk escalation
- Video timeline generation
- Multi-modal input support
- Multi-channel alert delivery
- Detection event analytics

Claims of accuracy, latency, and field performance should be supported by:

- Confusion matrices
- Test-set evaluation
- Per-class precision and recall
- Real-world field testing
- False-positive and false-negative measurements
- Hardware benchmark records

## 21. Important Project Files

- `README.md`
- `backend/app/main.py`
- `backend/app/api/endpoints.py`
- `backend/app/api/auth_endpoints.py`
- `backend/app/ml/detector.py`
- `backend/app/ml/wildguard_classifier.py`
- `backend/app/models/models.py`
- `backend/app/services/risk_engine.py`
- `backend/app/services/alert_service.py`
- `backend/app/services/notification_service.py`
- `frontend/src/App.jsx`
- `frontend/src/pages/Detect.jsx`
- `frontend/src/services/api.js`
- `datasets/train_wildguard_classifier.py`
- `datasets/continue_training_night_vision.py`
- `PROJECT_STATUS.md`
- `FULL_PROJECT_INFO_FOR_IEEE.md`
- `WildGuard_IEEE_Paper.html`

## 22. Final Summary

WildGuard AI is a complete wildlife-monitoring prototype with a React frontend, FastAPI backend, YOLO and MobileNet computer vision pipeline, SQLAlchemy database, risk engine, analytics, alert management, and push/SMS/email notification support.

Its strongest implemented elements are:

- 15-class custom wildlife classification
- YOLO animal-region localization
- Image and video analysis
- Webcam and live-stream support
- Detection event storage
- Species, behavior, confidence, and risk information
- ntfy push alerts
- Dashboard, history, analytics, and settings pages

Before final deployment, the project should validate:

- Cross-dataset test performance
- Night-vision model performance
- Real-camera video latency
- Notification credentials
- Database consistency
- Species catalog alignment
- Production security settings
- Official forest-department integration
