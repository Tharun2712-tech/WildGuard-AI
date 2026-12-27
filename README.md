# WildGuard AI - Wildlife Intrusion Detection System

<div align="center">

![WildGuard AI Banner](frontend/src/assets/wildlife-hero.png)

**AI-powered wildlife monitoring and intrusion detection for conservation and human-wildlife conflict mitigation**

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.2+-61DAFB?logo=react)](https://react.dev/)
[![YOLOv8](https://img.shields.io/badge/YOLOv8-Ultralytics-blue)](https://docs.ultralytics.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16+-336791?logo=postgresql)](https://www.postgresql.org/)

</div>

---

## 🌟 Features

### 🎯 Core Capabilities
- **Real-time Wildlife Detection** - YOLOv8-powered animal detection with 16 species support
- **Multi-tier Alert System** - Automated alerts via SMS, email, and push notifications
- **Smart Authentication** - OTP-based email verification with admin bypass
- **Rich Analytics Dashboard** - Species tracking, heatmaps, and temporal analysis
- **Event History** - Comprehensive detection logs with image gallery
- **Configurable Alerts** - Per-species confidence thresholds and severity levels

### 🔐 Authentication System
- **Email + OTP Verification** for regular users
- **Admin Bypass** - `[email protected]` registers without OTP
- **JWT Token Authentication** with 24-hour sessions
- **Secure Password Hashing** using bcrypt

### 📊 Supported Species
16 wildlife species with scientifically validated hazard classifications:
- **HIGH**: Elephant, Leopard, Bear, Wild Boar, Tiger, Lion, Wolf, Hyena, Crocodile
- **MEDIUM**: Monkey, Deer, Buffalo, Jackal
- **LOW**: Fox, Rabbit, Peacock

---

## 🚀 Quick Start

### Prerequisites
- **Python 3.10+**
- **Node.js 18+**
- **PostgreSQL 14+** (or SQLite for development)
- **Git**

### 1. Clone Repository
```bash
git clone https://github.com/yourusername/wildguard-ai.git
cd wildguard-ai
```

### 2. Backend Setup

#### Install Dependencies
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

#### Configure Environment
```bash
cp .env.example .env
# Edit .env with your settings:
# - DATABASE_URL (PostgreSQL or SQLite)
# - SMTP credentials for OTP emails
# - NTFY_TOPIC for push notifications
```

#### Setup Database (PostgreSQL)
```bash
# Create PostgreSQL database
createdb wildguard_db

# Run migration
python app/database/postgres_migration.py
```

#### Run Backend
```bash
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend API will be available at: http://localhost:8000

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend will be available at: http://localhost:5173

### 4. Login

**Admin Account (Pre-configured):**
- Username: `Adi`
- Password: `Adi`
- Email: `[email protected]`

**Register New User:**
- Navigate to `/register`
- Fill in username, email, password
- Verify OTP sent to email (admin email bypasses OTP)

---

## 📁 Project Structure

```
WildGuard-AI/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── endpoints.py         # Main API routes
│   │   │   └── auth_endpoints.py    # Authentication endpoints
│   │   ├── core/
│   │   │   └── config.py            # App configuration
│   │   ├── database/
│   │   │   ├── session.py           # DB session management
│   │   │   └── postgres_migration.py # PostgreSQL migration
│   │   ├── models/
│   │   │   └── models.py            # SQLAlchemy models
│   │   ├── services/
│   │   │   ├── auth_service.py      # Authentication logic
│   │   │   ├── detection_service.py # Wildlife detection
│   │   │   ├── alert_service.py     # Alert generation
│   │   │   └── notification_service.py # Notifications
│   │   └── main.py                  # FastAPI application
│   ├── tests/
│   │   └── test_auth.py             # Authentication tests
│   ├── models/
│   │   └── best.pt                  # YOLOv8 trained weights
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Landing.jsx          # Landing page
│   │   │   ├── Login.jsx            # Login page
│   │   │   ├── Register.jsx         # Registration + OTP
│   │   │   ├── Dashboard.jsx        # Main dashboard
│   │   │   ├── Detect.jsx           # Detection interface
│   │   │   ├── Alerts.jsx           # Alert management
│   │   │   ├── EventHistory.jsx     # Detection logs
│   │   │   └── Analytics.jsx        # Analytics dashboard
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── TopBar.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx      # Authentication state
│   │   ├── services/
│   │   │   └── api.js               # API client
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── research_paper/
│   └── WildGuard_IEEE_Paper.html    # IEEE format paper
│
└── README.md
```

---

## 🔧 Configuration

### Database Configuration

**PostgreSQL (Production):**
```env
DATABASE_URL=postgresql://user:password@localhost:5432/wildguard_db
```

**SQLite (Development):**
```env
DATABASE_URL=sqlite:///./wildguard.db
```

### Email Configuration (OTP Verification)

```env
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_FROM_EMAIL=your_email@gmail.com
```

**Gmail Setup:**
1. Enable 2-Factor Authentication
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Use App Password in SMTP_PASSWORD

### Admin Bypass

Admin email does not require OTP verification:
```env
ADMIN_EMAIL=[email protected]
```

---

## 🧪 Testing

### Run Backend Tests
```bash
cd backend
pytest tests/ -v
```

### Test Coverage
- ✅ User registration (regular + admin)
- ✅ OTP verification
- ✅ OTP expiry and resend
- ✅ Login authentication
- ✅ JWT token generation
- ✅ Protected endpoints

---

## 📊 API Documentation

Once backend is running, visit:
- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

### Key Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/verify-otp` - Verify OTP code
- `POST /api/auth/resend-otp` - Resend OTP
- `POST /api/auth/login` - Login (returns JWT)
- `GET /api/auth/me` - Get current user

#### Detection
- `POST /api/detect` - Upload image for detection
- `GET /api/events` - Get detection history
- `GET /api/events/{id}` - Get specific event

#### Alerts
- `GET /api/alerts` - Get active alerts
- `POST /api/alerts/{id}/ack` - Acknowledge alert
- `GET /api/alerts/configs` - Get alert configurations

#### Analytics
- `GET /api/analytics/summary` - Get summary stats
- `GET /api/analytics/species` - Species breakdown
- `GET /api/analytics/timeline` - Temporal data

---

## 🎨 Screenshots

### Landing Page
![Landing](docs/screenshots/landing.png)

### Login & Registration
![Auth](docs/screenshots/auth.png)

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Detection Interface
![Detection](docs/screenshots/detection.png)

### Analytics
![Analytics](docs/screenshots/analytics.png)

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 📧 Contact

**Project Maintainer:** Adithya  
**Email:** [email protected]  
**Organization:** Karnataka Wildlife Monitoring

---

## 🙏 Acknowledgments

- **Ultralytics YOLOv8** - Object detection framework
- **FastAPI** - High-performance backend framework
- **React** - Frontend library
- **PostgreSQL** - Robust database system
- **ntfy.sh** - Push notification service

---

## 📚 Research Paper

A comprehensive IEEE/Elsevier format paper documenting the system architecture, methodology, and results is available at:

**Location:** `research_paper/WildGuard_IEEE_Paper.html`

**Citation:**
```bibtex
@inproceedings{wildguard2024,
  title={WildGuard AI: Real-Time Wildlife Intrusion Detection Using Deep Learning and Multi-Tiered Alert Systems},
  author={Adithya et al.},
  booktitle={Procedia Computer Science},
  year={2024}
}
```

---

<div align="center">

**WildGuard AI** - Protecting Wildlife, Protecting Communities

</div>
