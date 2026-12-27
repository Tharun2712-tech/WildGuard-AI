# WildGuard Notification Vibration Guide

## Updated Vibration Patterns

### HIGH Severity Alerts (Dangerous Animals)
**Animals**: Elephant, Bear, Tiger, Jaguar, Crocodile, Lion, Rhino, Hippo, Cheetah, Leopard

**Vibration Pattern**: 
- **3 second continuous long buzz** (3000ms)
- Pattern: `0,3000` (wait 0ms, vibrate 3000ms)

**Sound**: `alarm` (plays even on silent mode)

**Priority**: `urgent` (bypasses Do Not Disturb on ntfy app)

**Visual**: 🐘 🐻 🐅 🦁 🐊 with rotating light emoji


### MEDIUM Severity Alerts (Moderate Risk)
**Animals**: Wild Boar, Wolf, Monkey, Buffalo, Jackal, Zebra, Giraffe, Snake, Gorilla

**Vibration Pattern**: 
- **Pulsing 5-burst pattern over 3 seconds**
- Pattern: `0,500,100,500,100,500,100,500,100,500`
- (5 vibrations of 500ms each, with 100ms gaps)

**Sound**: `warning` (distinct warning tone)

**Priority**: `high` (pops up immediately)

**Visual**: 🐗 🐺 🐒 with warning emoji


### LOW Severity Alerts (Low Risk)
**Animals**: Deer, Rabbit, Monkey, Fox, Birds, Peacock

**Vibration Pattern**: 
- **Standard phone vibration** (default from ntfy app)

**Sound**: `default` (normal notification)

**Priority**: `default` (normal notification)

**Visual**: 🦌 🐇 🦚 with bell emoji


## Technical Details

### Vibration Format
The `X-Vibration` header uses Android vibration pattern format:
- Comma-separated milliseconds
- Format: `wait,vibrate,wait,vibrate,wait,vibrate...`
- Example: `0,3000` = wait 0ms, then vibrate for 3000ms (3 seconds)
- Example: `0,500,100,500` = wait 0ms, vibrate 500ms, wait 100ms, vibrate 500ms

### Testing
To test the notification:
```bash
curl -X POST http://127.0.0.1:8000/api/notifications/test
```

Or from the frontend:
- Navigate to Settings → Notifications
- Click "Test Notification"
- Check your phone (make sure ntfy app is installed and subscribed to `wildguard-ai-alerts`)

### ntfy App Setup
1. Install ntfy app (Android/iOS)
2. Subscribe to topic: `wildguard-ai-alerts`
3. Enable notifications and vibration in app settings
4. For HIGH alerts: Allow ntfy to override Do Not Disturb
5. Test using the backend API

## Configuration File
Updated in: `backend/app/services/notification_service.py`

Changes made:
- Added `X-Vibration` header for HIGH severity: `0,3000` (3 second buzz)
- Added `X-Vibration` header for MEDIUM severity: pulsing 5-burst pattern
- LOW severity uses default phone vibration

## Notification Flow
1. Wildlife detected by camera/upload
2. Backend classifies species and determines severity
3. If severity is HIGH or MEDIUM:
   - Create notification with appropriate vibration pattern
   - Send to ntfy.sh server
   - ntfy delivers to subscribed phones
   - Phone vibrates according to pattern + plays sound

## Notes
- Vibration only works on mobile devices (Android/iOS)
- Desktop/web ntfy won't vibrate
- User must have vibration enabled in phone settings
- ntfy app must have notification permissions
- HIGH priority can override silent/DND mode (if user enables in ntfy app settings)
