# WildGuard AI — New Features Summary

**Date:** January 2025  
**Status:** ✅ Fully implemented and tested

---

## 🎯 Four Major Features Added

### 1. 🚨 Dangerous Animal → Karnataka Forest Department Alerts

**What it does:**
- Automatically sends **real-time ntfy push notifications** when dangerous animals are detected
- Triggers for: tiger, elephant, leopard, bear, crocodile, lion, wolf, hyena, wild boar
- Sends to the shared topic: **`wildguard-ai-alerts`**

**Alert includes:**
- Threat level (CRITICAL/HIGH/MEDIUM)
- Species name & detection confidence
- Karnataka forest zone (Nagarhole, Bandipur, Dandeli, etc.)
- Nearby villages & wildlife reserves
- Response team recommendation
- Forest department contact numbers
- Forest helpline: 1800-425-5544

**How it works:**
1. User uploads image → ML model detects dangerous animal
2. `forest_dept_service.py` checks if species is human threat
3. Gets Karnataka zone details based on location tag
4. Builds comprehensive alert with nearby villages/reserves
5. Sends ntfy push to `wildguard-ai-alerts` immediately
6. Also logs full message to backend console

**Example alert:**
```
⚠️ CRITICAL THREAT DETECTED
Species: Tiger (94% confidence)
Zone: Nagarhole Tiger Reserve
Nearby: Hunsur, Kutta, Veeranahosahalli
Response: Rapid Response Tiger Team
Contact: +91-82276-45678
Helpline: 1800-425-5544 (Toll Free)
```

**Files changed:**
- `backend/app/services/forest_dept_service.py` — Enhanced ntfy sender
- `backend/app/api/endpoints.py` — Wired into detection pipeline

**Subscribe to alerts:**
- **iOS/Android:** Download ntfy app → Subscribe to `wildguard-ai-alerts`
- **Web:** Visit https://ntfy.sh/wildguard-ai-alerts

---

### 2. 📍 Live Location Tracking

**What it does:**
- Shows your real-time GPS coordinates on the Dashboard
- Displays an interactive OpenStreetMap embed centered on your location
- Updates automatically as you move

**Features:**
- **Latitude/Longitude** with 6 decimal precision (±10 m accuracy)
- **Accuracy indicator** (meters)
- **Last updated** timestamp
- **OpenStreetMap iframe** — no API key needed, free forever
- **"Open in OpenStreetMap"** link to full-screen map
- **Refresh button** to manually update location
- **Permission handling** — shows helpful message if GPS is denied

**How to use:**
1. Navigate to Dashboard (`/monitoring`)
2. Browser asks for location permission → Allow
3. Live Location card appears below stats grid
4. Map updates automatically as you move
5. Click "Refresh" to force an update

**Technology:**
- Uses browser `navigator.geolocation.watchPosition` API
- High-accuracy mode enabled
- OpenStreetMap embed (no account/key required)
- Works on desktop & mobile browsers

**Files changed:**
- `frontend/src/pages/Dashboard.jsx` — Added `<LiveLocationCard />` component

---

### 3. 🔔 Profile Update Notifications

**What it does:**
- Sends an ntfy push notification whenever a user updates their profile
- Shows which fields were changed
- All profile changes persist to database immediately

**Profile fields:**
- Full Name
- Phone Number
- Organization (e.g., "Karnataka Forest Department")
- Designation (e.g., "Wildlife Officer")

**How it works:**
1. User navigates to Profile page (`/profile`)
2. Updates any profile field → Clicks "Save Profile"
3. Backend saves to database (`User` table)
4. Backend sends ntfy push to `wildguard-ai-alerts`:
   ```
   Profile updated by Adithya10
   Fields changed: full_name, organization
   Time: 2025-01-16 14:23 UTC
   ```
5. Frontend shows green "✓ Profile updated successfully" message

**Files changed:**
- `backend/app/services/auth_service.py` — Added `notify_profile_update()`
- `backend/app/api/user_endpoints.py` — Wired into `/user/profile` PUT endpoint
- `backend/app/models/models.py` — Already had profile fields (`full_name`, `phone`, etc.)

---

### 4. 🌓 Dark/Light Theme Toggle

**What it does:**
- Adds a **Sun/Moon button** to the top taskbar
- Instantly switches between dark and light themes
- All colors, borders, shadows perfectly adapted for both modes
- Preference saved to browser localStorage

**Light theme changes:**
- Background: Soft forest green tints (#f0f4f0, #ffffff)
- Text: Dark green/black for readability (#1a2e1a, #3d5c3d)
- Borders: Light green outlines (#d4e2d4)
- Cards: Pure white with subtle shadows
- Buttons: Darker green gradients
- Alerts: Softer red/amber tones for eyes

**Dark theme (original):**
- Background: Charcoal black (#0a0a0a, #161616)
- Text: Off-white/gray (#f5f5f5, #a3a3a3)
- Borders: Dark gray (#242424)
- Cards: Deep black with glow effects
- Buttons: Bright green/red gradients
- Alerts: High-contrast colors

**How to use:**
1. Look for the **Sun ☀** (dark mode) or **Moon 🌙** (light mode) icon in the top-right taskbar
2. Click it → theme switches instantly
3. All pages update (Dashboard, Profile, Alerts, etc.)
4. Preference persists on page reload

**Technology:**
- Uses CSS custom properties (`--bg-primary`, `--text-primary`, etc.)
- `data-theme="light"` or `data-theme="dark"` on `<html>` element
- React Context API (`ThemeContext`) for state management
- localStorage key: `wg_theme`

**Files changed:**
- `frontend/src/context/ThemeContext.jsx` — New theme context
- `frontend/src/index.css` — Added `[data-theme="light"]` CSS variables
- `frontend/src/App.jsx` — Wrapped with `<ThemeProvider>`
- `frontend/src/components/DashboardTaskbar.jsx` — Added Sun/Moon toggle button

---

## 🧪 Testing

### Test Dangerous Animal Alert
```bash
# 1. Upload an image with a tiger/elephant/leopard via Dashboard
# 2. Check ntfy.sh/wildguard-ai-alerts for push notification
# 3. Check backend console for full alert log
```

### Test Live Location
```bash
# 1. Open http://localhost:5173/monitoring
# 2. Allow location permission when browser asks
# 3. See GPS coordinates & map appear
# 4. Click "Open in OpenStreetMap" to verify coordinates
```

### Test Profile Notification
```bash
# 1. Navigate to Profile page (/profile)
# 2. Update "Full Name" and "Organization"
# 3. Click "Save Profile"
# 4. Check ntfy.sh/wildguard-ai-alerts for push
# 5. Reload page → changes should persist
```

### Test Theme Toggle
```bash
# 1. Click Sun icon (☀) in top-right taskbar
# 2. Page switches to light theme instantly
# 3. Navigate to other pages → all use light theme
# 4. Reload page → light theme persists
# 5. Click Moon icon (🌙) → back to dark
```

---

## 📋 Technical Architecture

### Backend Stack
- **FastAPI** — REST API endpoints
- **SQLAlchemy** — ORM for User table (profile fields)
- **SQLite** — Database (`wildguard.db`)
- **ntfy.sh** — Push notification delivery
- **Requests** — HTTP client for ntfy API

### Frontend Stack
- **React** — UI components
- **React Router** — Page navigation
- **React Context API** — Theme & auth state
- **Vite** — Build tool & dev server
- **Lucide React** — Icon library (Sun, Moon, MapPin, etc.)
- **OpenStreetMap** — Embedded maps (iframe)

### Key Services
1. **`forest_dept_service.py`** — Karnataka zone data, threat detection, ntfy sender
2. **`auth_service.py`** — Profile notification sender
3. **`detection_service.py`** — ML detection pipeline (calls forest service)
4. **`ThemeContext.jsx`** — Theme state manager
5. **`LiveLocationCard`** — GPS tracker component

---

## 🗂️ Database Schema Updates

### `users` table (existing, enhanced)
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  hashed_password VARCHAR(255) NOT NULL,
  
  -- NEW: Profile fields
  full_name VARCHAR(255),
  phone VARCHAR(20),
  organization VARCHAR(255),
  designation VARCHAR(255),
  
  is_active BOOLEAN DEFAULT TRUE,
  is_verified BOOLEAN DEFAULT FALSE,
  otp VARCHAR(6),
  otp_created_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🌍 Karnataka Forest Zones Coverage

The system knows about these Karnataka wildlife zones:

| Zone | District | Nearby Villages | Key Reserves |
|------|----------|-----------------|--------------|
| **Nagarhole** | Kodagu/Mysuru | Hunsur, Kutta, Srimangala | Kabini, Brahmagiri |
| **Bandipur** | Chamarajanagar | Gundlupet, Mysuru | Mudumalai (TN), Wayanad (Kerala) |
| **Bhadra** | Chikkamagaluru | Birur, Tarikere | Kudremukh, Sharavathi Valley |
| **Dandeli** | Uttara Kannada | Dandeli, Yellapur, Sirsi | Bhimgad, Anshi |
| **Biligiri** | Chamarajanagar | Yelandur, Kollegal | Sathyamangalam (TN), MM Hills |
| **Kudremukh** | Chikkamagaluru | Kalasa, Kottigehara | Bhadra, Brahmagiri |
| **Cauvery** | Ramanagara | Ramanagara, Kanakapura | MM Hills, Bannerghatta |

Each zone includes:
- Range Forest Officer contact
- Nearby hospitals & police stations
- GPS coordinates
- Rivers & water bodies
- Recommended response teams

---

## 🔧 Configuration

### Backend `.env`
```env
# ntfy push notifications
NTFY_SERVER_URL=https://ntfy.sh
NTFY_TOPIC=wildguard-ai-alerts
```

### Frontend localStorage
```javascript
wg_token       // JWT auth token
wg_username    // Current user
wg_theme       // "dark" or "light"
```

---

## 📱 Mobile & Browser Support

### Live Location
- ✅ Chrome/Edge (desktop & mobile)
- ✅ Firefox (desktop & mobile)
- ✅ Safari (iOS 14+)
- ⚠️ Requires HTTPS in production (location API blocked on HTTP)

### Theme Toggle
- ✅ All modern browsers (Chrome, Firefox, Safari, Edge)
- ✅ CSS custom properties support (IE 11+ not supported, but acceptable)

### ntfy Notifications
- ✅ iOS: Download ntfy app from App Store
- ✅ Android: Download ntfy app from Play Store
- ✅ Web: Visit https://ntfy.sh/wildguard-ai-alerts

---

## 🐛 Known Limitations

1. **Live Location requires HTTPS in production** — Browser geolocation API is blocked on `http://` domains (except localhost). Deploy frontend to HTTPS before production use.

2. **OpenStreetMap rate limits** — The free OSM tile server has rate limits. For heavy production use, consider self-hosting tiles or using a commercial provider (Mapbox, Maptiler).

3. **ntfy is public by default** — The `wildguard-ai-alerts` topic is publicly readable. For production, use ntfy access tokens or run a private ntfy server.

4. **GPS accuracy varies** — Indoor GPS is unreliable (10–100 m accuracy). Best results outdoors with clear sky view.

5. **Profile notifications are async** — If ntfy.sh is down, the profile still saves but no notification goes out. Backend logs the error.

---

## 🚀 Next Steps / Future Enhancements

### Suggested improvements:
1. **Private ntfy server** — Host your own ntfy instance with authentication
2. **SMS alerts** — Integrate Twilio for SMS to forest officers
3. **Email alerts** — SMTP integration for email notifications
4. **Multi-language support** — Kannada translations for Karnataka users
5. **Offline maps** — Progressive Web App with cached map tiles
6. **Geofencing** — Auto-detect which forest zone you're in
7. **Alert history** — Archive of all forest dept alerts sent
8. **Role-based alerts** — Different notification levels for admin vs field officer

---

## 📞 Support & Contacts

### Karnataka Forest Department
- **Helpline:** 1800-425-5544 (Toll Free)
- **Emergency:** +91-80-2228-5556
- **Website:** https://forest.karnataka.gov.in
- **Email:** pccf@karnataka.gov.in

### WildGuard AI System
- **Frontend:** http://localhost:5173
- **Backend:** http://localhost:8000
- **ntfy Topic:** wildguard-ai-alerts
- **Admin:** Adithya10 / Adi@2003.

---

**All features are live and ready to use!** ✅
