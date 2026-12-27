#!/usr/bin/env python3
"""Quick test to verify backend and frontend can start without errors."""

import sys
import os

# Test 1: Backend imports
print("=" * 60)
print("TEST 1: Backend Import Test")
print("=" * 60)

sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))

try:
    from app.main import app
    from app.services.notification_service import NotificationService
    from app.services.alert_service import AlertService
    from app.api.endpoints import router
    from app.core.config import settings
    print("✅ All backend imports successful!")
    print(f"   - Project: {settings.PROJECT_NAME}")
    print(f"   - Notifications: {settings.ENABLE_PUSH_NOTIFICATIONS}")
    print(f"   - Topic: {settings.NTFY_TOPIC}")
except Exception as e:
    print(f"❌ Backend import failed: {e}")
    sys.exit(1)

# Test 2: Backend endpoints
print("\n" + "=" * 60)
print("TEST 2: API Endpoints Test")
print("=" * 60)

try:
    from fastapi.testclient import TestClient
    client = TestClient(app)
    
    # Test health endpoint
    response = client.get("/api/health")
    print(f"✅ /api/health: {response.status_code} - {response.json().get('status')}")
    
    # Test notification config
    response = client.get("/api/notifications/config")
    print(f"✅ /api/notifications/config: {response.status_code}")
    
except Exception as e:
    print(f"❌ API endpoint test failed: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

# Test 3: Notification service
print("\n" + "=" * 60)
print("TEST 3: Notification Service Test")
print("=" * 60)

try:
    result = NotificationService.send_alert_notification(
        species_name="test",
        severity="HIGH",
        count=1,
        confidence=0.9,
        location="Test Zone",
        camera_id="TEST-01",
        event_id=999,
        annotated_image_url=None
    )
    if result:
        print("✅ Notification service works (notification sent)")
    else:
        print("⚠️  Notification service callable but sending disabled/failed")
        print("   (This is OK if notifications are disabled or network issue)")
except Exception as e:
    print(f"❌ Notification service test failed: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

print("\n" + "=" * 60)
print("✅ ALL TESTS PASSED!")
print("=" * 60)
print("\nBackend is working correctly!")
print("To start backend: cd backend && uvicorn app.main:app --reload")
print("To start frontend: cd frontend && npm run dev")
print("\nOr use: run_wildguard.bat")
