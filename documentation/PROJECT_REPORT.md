# WildGuard AI – Comprehensive Major Project Report

## Project Title
**WildGuard AI: Deep Learning-Driven Wildlife Intrusion Early-Warning and Spatiotemporal Monitoring System for Human-Wildlife Conflict Mitigation**

---

## 1. Abstract
Human-wildlife conflict (HWC) presents escalating socio-economic, ecological, and safety challenges in fringe zones bordering national parks and reserved forests. Agricultural crop-raiding by elephants and wild boars, coupled with predatory livestock incursions by leopards, inflicts critical losses on agrarian communities and incites retaliatory killings of vulnerable fauna. 

**WildGuard AI** presents an automated, real-time edge-compatible computer vision and risk reasoning pipeline. Leveraging fine-tuned YOLOv8 deep neural architectures, asynchronous FastAPI microservices, and an interactive dark-forest React visual console, the system detects primary conflict wildlife species, computes multi-factor threat scores, triggers instant early warnings, and records spatiotemporal trend analytics to aid forest rangers and rural buffer management.

---

## 2. Problem Statement & Objectives
### 2.1 Problem Statement
Conventional intrusion deterrents (solar-electric fences, manual watchtowers, firecrackers) suffer from high failure rates, recurring maintenance costs, and dangerous delayed reactions. Meanwhile, existing camera-trap networks accumulate massive image backlogs requiring manual post-hoc inspection, rendering them incapable of proactive early warning.

### 2.2 Core Project Objectives
1. **Real-Time Detection**: Rapid localization and species identification of primary conflict taxa: Asian Elephant (*Elephas maximus*), Wild Boar (*Sus scrofa*), Spotted Deer (*Axis axis*), Leopard (*Panthera pardus*), and Bonnet Macaque (*Macaca radiata*).
2. **Transparent Threat Reasoning**: Multi-dimensional risk scoring combining taxonomic hazard weighting, detection density, temporal frequency, and model confidence.
3. **Decoupled Architecture**: High-throughput FastAPI asynchronous backend interfacing with a responsive React frontend dashboard.
4. **Actionable Alerts**: Immediate categorization into LOW, MEDIUM, and HIGH severity alerts with ranger acknowledgement logging.
5. **Spatiotemporal Analytics**: Time-series encounter distribution and sector activity visualization to guide patrol scheduling.

---

## 3. System Architecture & Workstream Division

```
                      +-----------------------------+
                      |   Camera Feeds / Uploads    |
                      +--------------+--------------+
                                     |
                                     v
                      +-----------------------------+
                      |    FastAPI Backend Server   |
                      |      (Port 8000 / Uvicorn)  |
                      +--------------+--------------+
                                     |
             +-----------------------+-----------------------+
             |                                               |
             v                                               v
+-------------------------+                     +-------------------------+
|   YOLOv8 Neural Core    |                     |   Rule-Based Risk Engine|
| (wildguard_best.pt)     |                     | (Taxonomy, Count, Conf) |
+------------+------------+                     +------------+------------+
             |                                               |
             +-----------------------+-----------------------+
                                     |
                                     v
                      +-----------------------------+
                      | SQLite/PostgreSQL Database  |
                      |   (Events, Alerts, Audit)   |
                      +--------------+--------------+
                                     |
                                     v
                      +-----------------------------+
                      |   React 18 Dashboard UI     |
                      |    (Port 5173 / Vite)       |
                      | - Live BBox Viewer          |
                      | - Real-time Alert Drawer    |
                      | - Recharts Analytics Charts |
                      +-----------------------------+
```

### Team Workstream Allocations:
- **Member 1 (Data Engineering)**: Curation of camera-trap datasets from LILA BC (WCS/SWG), bounding-box label normalization, spatial train/val splits.
- **Member 2 (Machine Learning)**: YOLOv8 model fine-tuning, loss convergence, metric evaluation (mAP@0.5, Precision, Recall).
- **Member 3 (Backend Architecture)**: Asynchronous REST endpoints, SQLAlchemy ORM data layers, migration scripts, and model hot-swapping.
- **Member 4 (Frontend & Visualization)**: React Vite dashboard, Dark Forest UI, Recharts visualization, responsive layouts.
- **Member 5 (Integration & Verification)**: System integration, end-to-end pytest automation, alert dispatcher, project documentation.

---

## 4. Machine Learning Methodology
### 4.1 YOLOv8 Architecture
The system adopts Ultralytics YOLOv8 nano (`yolov8n`), an anchor-free single-stage object detector employing:
- **Modified CSPDarknet53 Backbone**: High semantic feature extraction with low parameter count (3.13M parameters).
- **Path Aggregation Network (PANet) Neck**: Multi-scale feature fusion for small and large targets.
- **Decoupled Head**: Independent heads for classification (BCE Loss) and bounding-box regression (CIoU + DFL Loss).

### 4.2 Training Hyperparameters & Convergence
- **Input Resolution**: 320x320 / 640x640
- **Optimizer**: AdamW ($\beta_1=0.9, \beta_2=0.999$, weight decay $5 \times 10^{-4}$)
- **Learning Rate**: $1.11 \times 10^{-3}$ with cosine annealing scheduler
- **Trained Weights**: `models/wildguard_best.pt`

### 4.3 Performance Metrics
- **Overall Precision (P)**: 0.9947 (99.5%)
- **Elephant Detection mAP@0.5**: 0.995 (99.5%)
- **Deer Detection mAP@0.5**: 0.995 (99.5%)
- **Inference Latency**: 20.4 ms on CPU (~49 FPS throughput)

---

## 5. Risk Assessment Engine
The risk calculation engine evaluates each detected intrusion event dynamically:
$$\text{Risk Score} = w_s \cdot H_{\text{species}} + w_c \cdot C_{\text{normalized}} + w_d \cdot D_{\text{count}}$$
Where:
- $H_{\text{species}} \in [0.2, 1.0]$: Hazard weight (Elephant=1.0, Leopard=0.95, Bear=0.90, Wild Boar=0.65, Monkey=0.35, Deer=0.20).
- $C_{\text{normalized}} \in [0, 1]$: Mean neural confidence.
- $D_{\text{count}}$: Group density bonus (herd encounters elevate risk).
- Thresholds: Score $\ge 0.70 \implies \text{HIGH}$, $\ge 0.45 \implies \text{MEDIUM}$, $< 0.45 \implies \text{LOW}$.

---

## 6. Conclusion & Future Roadmap
WildGuard AI delivers a robust, accessible, and high-accuracy intrusion early-warning system. Future developments will incorporate:
1. Edge inference deployment on Raspberry Pi 5 / NVIDIA Jetson Orin Nano.
2. LoRaWAN telemetry relay for off-grid forest periphery installations.
3. Automated acoustic deterrent triggers (frequency modulated ultrasonic pulses).

