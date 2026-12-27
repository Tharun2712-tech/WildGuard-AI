#!/usr/bin/env python3
"""
Quick test script to send a notification without starting the full backend.
This helps verify your phone setup is working correctly.
"""

import sys
import os

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))

from app.services.notification_service import NotificationService

def main():
    print("=" * 60)
    print("WildGuard AI - Notification Test")
    print("=" * 60)
    print()
    print("This will send a test notification to your phone.")
    print("Make sure you have:")
    print("  1. Installed the 'ntfy' app on your phone")
    print("  2. Subscribed to topic: wildguard-ai-alerts")
    print("  3. Enabled notifications in your phone settings")
    print()
    input("Press Enter to send test notification...")
    print()
    
    print("📤 Sending test notification...")
    result = NotificationService.send_alert_notification(
        species_name="elephant",
        severity="HIGH",
        count=2,
        confidence=0.89,
        location="Test Perimeter Zone",
        camera_id="TEST-CAM-01",
        event_id=999,
        annotated_image_url=None
    )
    
    print()
    if result:
        print("✅ SUCCESS! Notification sent successfully!")
        print()
        print("Check your phone - you should see the notification now.")
        print()
        print("📱 Notification details:")
        print("   Title: [HIGH ALERT] 2 Elephants Detected")
        print("   Message: Wildlife detection at Test Perimeter Zone")
        print("   Topic: wildguard-ai-alerts")
        print()
    else:
        print("❌ FAILED! Notification could not be sent.")
        print()
        print("Troubleshooting:")
        print("  1. Check your internet connection")
        print("  2. Verify ntfy.sh server is accessible")
        print("  3. Check backend logs for error details")
        print()
    
    print("=" * 60)
    print()
    print("For full setup instructions, see: PHONE_NOTIFICATION_SETUP.md")
    print()

if __name__ == "__main__":
    main()
