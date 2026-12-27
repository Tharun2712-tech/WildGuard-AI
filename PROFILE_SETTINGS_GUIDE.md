# Profile Settings Dashboard - User Guide

## 🎯 Overview

The Profile Settings Dashboard allows users to manage their personal information, notification preferences, secondary emergency contacts, and account security all in one comprehensive interface.

---

## 🌐 Access

**URL:** http://localhost:5173/profile

**Navigation:**
1. Login to WildGuard AI
2. Click "Profile" in the main navigation menu

---

## 📋 Sections

### 1. Personal Information

Manage your basic profile details:

| Field | Description | Example |
|-------|-------------|---------|
| **Username** | Your login username (read-only) | `Adi` |
| **Email** | Your registered email (read-only) | `[email protected]` |
| **Full Name** | Your complete name | `Adithya Kumar` |
| **Phone Number** | Contact number | `+91 9876543210` |
| **Organization** | Your organization/department | `Karnataka Forest Department` |
| **Designation** | Your job title/role | `Wildlife Conservation Officer` |

**How to Update:**
1. Enter information in editable fields
2. Click "Save Profile" button
3. Success notification will confirm the update

---

### 2. Email Notification Settings

Configure how you receive email alerts:

**Options:**

✅ **Enable Email Notifications**
- Master toggle for all email notifications
- When disabled, no emails will be sent

✅ **Primary Email**
- Email address for receiving notifications
- Defaults to your registration email

✅ **Wildlife Detection Alerts**
- Instant alerts when animals are detected
- Includes species, confidence, and image

✅ **Daily Summary Digest**
- Daily recap of all detection events
- Sent every evening

✅ **Weekly Report**
- Comprehensive weekly analytics
- Sent every Monday morning

**Features:**
- **Test Email Button** - Send a test email to verify configuration
- **Save Email Settings** - Persist your preferences

---

### 3. SMS Notification Settings

Configure SMS alerts (requires SMS provider setup):

**Fields:**

| Field | Description |
|-------|-------------|
| **Enable SMS Notifications** | Master toggle for SMS alerts |
| **Country Code** | Phone country code (e.g., +91 for India) |
| **Phone Number** | 10-digit mobile number |
| **SMS Provider** | Twilio, Nexmo, or other (backend config) |

**Features:**
- **Test SMS Button** - Send a test SMS to verify setup
- **Save SMS Settings** - Store your SMS preferences

**Note:** SMS requires backend configuration with Twilio or similar provider. Contact your system administrator if SMS is not working.

---

### 4. Secondary Contact Person

Add an emergency backup contact for critical alerts:

**When to Use:**
- You need a backup contact for critical wildlife alerts
- Multiple people should be notified for high-priority events
- Emergency escalation requirements

**Fields:**

| Field | Description | Options |
|-------|-------------|---------|
| **Enable Secondary Contact** | Activate secondary notifications | Toggle |
| **Contact Name** | Full name of backup person | Text |
| **Relationship** | Their relationship to you | Colleague, Supervisor, Manager, Family, Friend, Other |
| **Email Address** | Their email for notifications | Email |
| **Country Code** | Phone country code | +91, +1, etc. |
| **Phone Number** | Their mobile number | 10 digits |
| **Notify on High Priority Alerts** | Send high-severity alerts | Toggle |
| **Notify on Critical Alerts Only** | Send only critical alerts | Toggle |

**Example Use Case:**
```
Scenario: You're the primary wildlife officer. You want your 
supervisor to be notified only for critical alerts (elephant, 
tiger, leopard).

Configuration:
- Enable: ON
- Name: "Ramesh Kumar"
- Relationship: "Supervisor"  
- Email: "[email protected]"
- Phone: "+91 9988776655"
- Notify on High Priority: OFF
- Notify on Critical Only: ON
```

**Features:**
- **Save Secondary Contact** - Store emergency contact details

---

### 5. Change Password

Update your account password securely:

**Fields:**
- **Current Password** - Your existing password for verification
- **New Password** - Your desired new password (min 3 characters)
- **Confirm New Password** - Re-enter new password to confirm

**Features:**
- **Show/Hide Password Toggles** - Eye icons to reveal passwords
- **Real-time Validation** - Checks password match before submission
- **Secure Update** - Old password required for security

**Password Requirements:**
- Minimum 3 characters (can be configured for production)
- Must match confirmation field
- Current password must be correct

---

## 💾 Saving Changes

**Each section has its own Save button:**

1. **Personal Information** → "Save Profile"
2. **Email Settings** → "Save Email Settings"
3. **SMS Settings** → "Save SMS Settings"
4. **Secondary Contact** → "Save Secondary Contact"
5. **Password Change** → "Change Password"

**Why separate save buttons?**
- Allows you to edit multiple sections without losing work
- Save only what you've changed
- Each section is independent

---

## ✅ Success & Error Messages

**Success Messages** (Green)
- "✓ Profile updated successfully"
- "✓ Email settings saved successfully"
- "✓ SMS settings saved successfully"
- "✓ Secondary contact saved successfully"
- "✓ Password changed successfully"
- "✓ Test email sent successfully"
- "✓ Test SMS sent successfully"

**Error Messages** (Red)
- "Failed to load profile"
- "Failed to update profile"
- "New passwords do not match"
- "Password must be at least 3 characters"
- "Incorrect old password"

---

## 🧪 Testing Features

### Test Email Notifications

1. Configure email settings
2. Enable email notifications
3. Click "Send Test Email"
4. Check your inbox for test message
5. ✅ Success means email is working

### Test SMS Notifications

1. Configure SMS settings with valid phone
2. Enable SMS notifications
3. Click "Send Test SMS"
4. Check your phone for test message
5. ✅ Success means SMS is configured

**Note:** If test SMS fails, SMS provider may not be configured on the backend.

---

## 🔐 Security Best Practices

### Password Management
- Change password regularly
- Use strong passwords in production
- Never share your password
- Use unique passwords for each account

### Contact Information
- Keep email and phone up to date
- Verify secondary contact details
- Test notifications before critical deployments

### Notification Settings
- Enable email for important alerts
- Use SMS for time-critical notifications
- Configure secondary contact for backup

---

## 🎨 UI Features

### Visual Design
- **Dark Theme** - Easy on eyes during night monitoring
- **Section Icons** - Quick visual identification
- **Color Coding** - Green for success, red for errors
- **Toggle Switches** - Intuitive enable/disable controls
- **Form Validation** - Real-time input checking

### Responsive Layout
- **Grid Layout** - Two-column forms for efficiency
- **Mobile Friendly** - Adapts to smaller screens
- **Clear Labels** - Uppercase labels for readability
- **Helpful Placeholders** - Example values in fields

---

## 🔧 Backend API Endpoints

The Profile Settings uses these API endpoints:

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/api/user/settings` | Fetch current settings |
| `PUT` | `/api/user/profile` | Update profile info |
| `PUT` | `/api/user/settings/sms` | Update SMS settings |
| `PUT` | `/api/user/settings/email` | Update email settings |
| `PUT` | `/api/user/settings/secondary-contact` | Update backup contact |
| `POST` | `/api/user/test-sms` | Send test SMS |
| `POST` | `/api/user/test-email` | Send test email |
| `POST` | `/api/auth/change-password` | Change password |

**API Documentation:** http://localhost:8000/docs

---

## 🐛 Troubleshooting

### "Failed to load profile"
**Cause:** Backend connection issue or authentication expired

**Solution:**
1. Refresh the page
2. Check if backend is running
3. Re-login if session expired

---

### "Test SMS failed"
**Cause:** SMS provider not configured

**Solution:**
1. Check backend logs
2. Verify Twilio/SMS provider credentials in backend `.env`
3. Contact system administrator
4. For now, SMS settings are saved but won't send until provider is configured

---

### "Password change failed"
**Cause:** Incorrect current password or new password too weak

**Solution:**
1. Verify you entered correct current password
2. Ensure new password meets requirements (min 3 chars)
3. Check that new password and confirmation match

---

### Changes not saving
**Cause:** Network issue or backend error

**Solution:**
1. Check browser console for errors (F12)
2. Verify backend is running on port 8000
3. Try refreshing page and re-entering changes
4. Check backend logs for error messages

---

## 📱 Real-World Usage Scenarios

### Scenario 1: New User Setup
```
1. Login for first time
2. Navigate to Profile
3. Enter full name: "Priya Sharma"
4. Add phone: "+91 9876543210"
5. Add organization: "Karnataka Wildlife"
6. Add designation: "Wildlife Officer"
7. Click "Save Profile"
8. Enable email notifications
9. Enable SMS notifications
10. Save settings
```

### Scenario 2: Emergency Contact Configuration
```
Wildlife officer going on patrol:
1. Enable secondary contact
2. Add supervisor's details:
   - Name: "Dr. Ramesh Kumar"
   - Email: "[email protected]"
   - Phone: "+91 9988776655"
3. Enable "Notify on Critical Alerts Only"
4. Save secondary contact
5. Test email to verify
```

### Scenario 3: Password Security Update
```
Monthly security routine:
1. Navigate to Change Password section
2. Enter current password
3. Create strong new password
4. Confirm new password
5. Click "Change Password"
6. ✓ Success - password updated
7. Use new password for next login
```

---

## ✨ Advanced Tips

### Tip 1: Use Descriptive Organization Names
Instead of: "Forest Dept"
Use: "Karnataka Forest Department - Bandipur Division"

### Tip 2: Configure Secondary Contact for Off-Hours
Set your colleague as secondary contact when you're off duty

### Tip 3: Test Notifications Regularly
Run test email/SMS monthly to ensure they work

### Tip 4: Keep Contact Info Current
Update phone/email immediately if they change

### Tip 5: Use Strong Passwords
In production, use 12+ character passwords with mixed case and symbols

---

## 📞 Support

**For Technical Issues:**
- Check: http://localhost:8000/docs for API status
- Review: Backend logs in terminal
- Verify: Frontend console (F12 in browser)

**For Configuration Help:**
- Email: [email protected]
- Documentation: `d:\WildGuard-AI\README.md`
- Setup Guide: `d:\WildGuard-AI\SETUP_GUIDE.md`

---

## 🎓 Summary

The Profile Settings Dashboard provides comprehensive user management with:

✅ **5 Main Sections**
- Personal Information
- Email Notifications  
- SMS Notifications
- Secondary Contact
- Password Change

✅ **Key Features**
- Real-time validation
- Test email/SMS functions
- Toggle switches
- Independent save buttons
- Success/error feedback

✅ **Security**
- Password verification
- Encrypted storage
- Session management

✅ **Flexibility**
- Configure only what you need
- Enable/disable features independently
- Support for emergency contacts

---

**Version:** WildGuard AI v2.0.0  
**Last Updated:** Just now  
**Status:** ✅ Fully Operational
