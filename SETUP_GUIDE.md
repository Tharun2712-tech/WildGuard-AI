# WildGuard AI - Complete Setup Guide

This guide walks you through setting up WildGuard AI from scratch, including PostgreSQL database, email configuration for OTP, and running both backend and frontend.

---

## 📋 Prerequisites

Before starting, ensure you have:

- **Python 3.10 or higher**
- **Node.js 18 or higher**
- **PostgreSQL 14 or higher** (or use SQLite for quick testing)
- **Git**
- **Gmail account** (for OTP email sending)

---

## 🗄️ Part 1: PostgreSQL Database Setup

### Option A: Install PostgreSQL

#### Windows
```bash
# Download installer from https://www.postgresql.org/download/windows/
# Run installer and remember the password you set for 'postgres' user
```

#### macOS
```bash
brew install postgresql@16
brew services start postgresql@16
```

#### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

### Option B: Use SQLite (Development Only)

Skip PostgreSQL setup and use SQLite by setting in `.env`:
```env
DATABASE_URL=sqlite:///./wildguard.db
```

### Create PostgreSQL Database

```bash
# Login to PostgreSQL
psql -U postgres

# Create database and user
CREATE DATABASE wildguard_db;
CREATE USER wildguard_user WITH ENCRYPTED PASSWORD 'wildguard_pass';
GRANT ALL PRIVILEGES ON DATABASE wildguard_db TO wildguard_user;
\q
```

---

## 📧 Part 2: Gmail SMTP Setup (for OTP Emails)

### Step 1: Enable 2-Factor Authentication

1. Go to https://myaccount.google.com/security
2. Under "How you sign in to Google", click **2-Step Verification**
3. Follow the prompts to enable 2FA

### Step 2: Generate App Password

1. Go to https://myaccount.google.com/apppasswords
2. Select **App**: Mail
3. Select **Device**: Other (Custom name) → Enter "WildGuard AI"
4. Click **Generate**
5. **Copy the 16-character password** (remove spaces)

You'll use this in the `.env` file as `SMTP_PASSWORD`

---

## 🔧 Part 3: Backend Setup

### 1. Clone Repository

```bash
git clone https://github.com/yourusername/wildguard-ai.git
cd wildguard-ai/backend
```

### 2. Create Virtual Environment

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate

# macOS/Linux:
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create `.env` file in `backend/` directory:

```bash
cp .env.example .env
```

Edit `.env` with your settings:

```env
# Database (choose one)
# PostgreSQL:
DATABASE_URL=postgresql://wildguard_user:wildguard_pass@localhost:5432/wildguard_db

# OR SQLite (for development):
# DATABASE_URL=sqlite:///./wildguard.db

# Email Configuration (for OTP)
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your_email@gmail.com
SMTP_PASSWORD=your_16_char_app_password_from_step2
SMTP_FROM_EMAIL=your_email@gmail.com

# Admin bypass email (no OTP required)
ADMIN_EMAIL=[email protected]

# Push Notifications (optional)
ENABLE_PUSH_NOTIFICATIONS=true
NTFY_SERVER_URL=https://ntfy.sh
NTFY_TOPIC=wildguard-alerts-yourname

# JWT Secret (generate with: openssl rand -hex 32)
SECRET_KEY=your-secret-key-here
```

### 5. Run Database Migration

**For PostgreSQL:**
```bash
python app/database/postgres_migration.py
```

**For SQLite:**
```bash
# SQLite database will be auto-created on first run
python -c "from app.main import app"
```

### 6. Download YOLOv8 Model

If you don't have a custom-trained model, download pretrained YOLOv8:

```bash
# This will auto-download on first detection
# Or manually download:
mkdir -p models
# Place your trained model at: models/best.pt
```

### 7. Start Backend Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Backend is now running at:** http://localhost:8000

**API Documentation:** http://localhost:8000/docs

---

## 🎨 Part 4: Frontend Setup

### 1. Navigate to Frontend Directory

```bash
cd ../frontend  # From backend directory
# Or from project root:
cd wildguard-ai/frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Vite Proxy

Ensure `vite.config.js` has the correct backend proxy:

```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true
      }
    }
  }
})
```

### 4. Start Frontend Dev Server

```bash
npm run dev
```

**Frontend is now running at:** http://localhost:5173

---

## ✅ Part 5: Testing the System

### 1. Access the Application

Open your browser and go to: http://localhost:5173

### 2. Test Admin Login (No OTP)

Click "Sign In" and use admin credentials:
- **Username:** `Adi`
- **Password:** `Adi`
- **Email:** `[email protected]`

✅ Admin should login immediately without OTP verification

### 3. Test Regular User Registration

1. Click "Create Account" or navigate to `/register`
2. Fill in registration form:
   - **Username:** `testuser`
   - **Email:** `your_actual_email@gmail.com` (use your real email to test OTP)
   - **Password:** `test123`
   - **Confirm Password:** `test123`
3. Click "Create Account"
4. **Check your email** for 6-digit OTP code
5. Enter OTP in verification page
6. Click "Verify Email"
7. ✅ You should be redirected to login page

### 4. Test Regular User Login

After verifying OTP:
1. Go to `/login`
2. Enter username and password
3. Click "Sign In"
4. ✅ You should be redirected to dashboard

### 5. Test Wildlife Detection

1. Navigate to "Detection" page (`/detect`)
2. Upload a wildlife image
3. Click "Detect Wildlife"
4. ✅ You should see detection results with bounding boxes

---

## 🧪 Part 6: Running Tests

### Backend Tests

```bash
cd backend
pytest tests/ -v
```

**Expected Output:**
```
test_auth.py::TestRegistration::test_register_regular_user_requires_otp PASSED
test_auth.py::TestRegistration::test_register_admin_no_otp_required PASSED
test_auth.py::TestOTPVerification::test_verify_otp_success PASSED
test_auth.py::TestLogin::test_login_success_admin PASSED
...
```

---

## 🔧 Part 7: Troubleshooting

### Backend won't start

**Error:** `ModuleNotFoundError: No module named 'app'`

**Solution:**
```bash
# Ensure you're in backend directory
cd backend

# Reinstall dependencies
pip install -r requirements.txt

# Run from backend directory
uvicorn app.main:app --reload
```

---

### Database connection error

**Error:** `sqlalchemy.exc.OperationalError: could not connect to server`

**Solution:**
```bash
# Check PostgreSQL is running
# Windows:
pg_ctl status

# macOS:
brew services list | grep postgresql

# Linux:
sudo systemctl status postgresql

# Restart PostgreSQL if needed
# macOS:
brew services restart postgresql

# Linux:
sudo systemctl restart postgresql
```

---

### OTP email not received

**Problem:** OTP not arriving in inbox

**Checklist:**
1. ✅ Check spam/junk folder
2. ✅ Verify SMTP credentials in `.env`
3. ✅ Confirm App Password is correct (not regular Gmail password)
4. ✅ Check backend logs for email send errors

**Check logs:**
```bash
# Backend terminal should show:
✓ OTP email sent to user@example.com
# Or if failed:
✗ Failed to send OTP email: [error message]
```

**Development Mode:**
If email fails, check backend logs for OTP code:
```
[DEV MODE] OTP for user@example.com: 123456
```

---

### Frontend API errors

**Error:** `Failed to fetch` or `Network Error`

**Solution:**
```bash
# 1. Verify backend is running on port 8000
curl http://localhost:8000/api/health

# 2. Check vite.config.js proxy settings
# 3. Restart frontend dev server
npm run dev
```

---

### Permission denied errors (macOS/Linux)

**Error:** `Permission denied` when running Python or npm

**Solution:**
```bash
# Fix Python permissions
chmod +x venv/bin/activate

# Fix npm permissions (avoid using sudo with npm)
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
export PATH=~/.npm-global/bin:$PATH
```

---

## 🚀 Part 8: Production Deployment

### Backend Production

```bash
# Install gunicorn
pip install gunicorn

# Run with gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000
```

### Frontend Production Build

```bash
cd frontend
npm run build

# Output will be in dist/ directory
# Serve with nginx, Apache, or any static file server
```

### Environment Variables for Production

Update `.env` with production values:
```env
DATABASE_URL=postgresql://user:pass@production-db-host:5432/wildguard_db
SECRET_KEY=<generate-secure-32-byte-key>
DEBUG=false
ADMIN_EMAIL=[email protected]
```

---

## 📊 Part 9: Monitoring & Logs

### View Backend Logs

```bash
# Backend terminal shows real-time logs
# Look for:
✓ User registered: username / email
✓ OTP email sent to email
✓ User verified: username
✓ Login successful: username
```

### Database Queries

```bash
# PostgreSQL
psql -U wildguard_user -d wildguard_db

# Check users
SELECT id, username, email, is_verified FROM users;

# Check detection events
SELECT id, detected_species, confidence, detected_at FROM detection_events LIMIT 10;
```

---

## 🎓 Part 10: Next Steps

1. **Train Custom YOLOv8 Model**
   - Collect wildlife images
   - Annotate using LabelImg or Roboflow
   - Train with `train_wildlife_model.py`
   - Replace `models/best.pt` with your trained weights

2. **Configure Alert Rules**
   - Navigate to Settings → Alert Configuration
   - Adjust confidence thresholds per species
   - Enable/disable specific species alerts

3. **Setup Push Notifications**
   - Create unique NTFY topic at https://ntfy.sh
   - Update `.env` with your topic name
   - Test notifications from Settings page

4. **Review Analytics**
   - View detection patterns in Analytics dashboard
   - Export data for research or reporting

---

## 📚 Additional Resources

- **FastAPI Documentation:** https://fastapi.tiangolo.com/
- **React Documentation:** https://react.dev/
- **YOLOv8 Docs:** https://docs.ultralytics.com/
- **PostgreSQL Guide:** https://www.postgresql.org/docs/
- **Vite Documentation:** https://vitejs.dev/

---

## 🆘 Support

If you encounter issues:

1. Check troubleshooting section above
2. Review backend logs for error messages
3. Verify all prerequisites are installed
4. Check GitHub Issues: https://github.com/yourusername/wildguard-ai/issues
5. Contact: [email protected]

---

**Setup Complete! 🎉**

You now have a fully functional WildGuard AI system with:
- ✅ PostgreSQL database with seeded data
- ✅ OTP email verification working
- ✅ Admin bypass configured
- ✅ Frontend and backend connected
- ✅ Wildlife detection ready

Happy wildlife monitoring! 🦁🐘🐅
