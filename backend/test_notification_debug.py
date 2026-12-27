"""
Debug script to test notification with custom audio
"""
import sys
import logging

# Setup logging to see detailed output
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

from app.services.notification_service import NotificationService
from app.services.audio_generator import get_audio_generator
from app.core.config import settings

print("=" * 70)
print("  WILDGUARD NOTIFICATION DEBUG TEST")
print("=" * 70)
print(f"ntfy server: {settings.NTFY_SERVER_URL}")
print(f"ntfy topic: {settings.NTFY_TOPIC}")
print(f"Notifications enabled: {settings.ENABLE_PUSH_NOTIFICATIONS}")
print(f"Notification severities: {settings.NOTIFICATION_SEVERITIES}")
print("=" * 70)

# Test audio generator
print("\n1. Testing Audio Generator:")
audio_gen = get_audio_generator()

test_animals = ["elephant", "tiger", "rabbit", "wild_boar"]
for animal in test_animals:
    url = audio_gen.get_audio_url(animal)
    msg = audio_gen.get_audio_message(animal)
    print(f"\n{animal.upper()}:")
    print(f"  Message: {msg}")
    print(f"  Audio URL: {url[:100]}...")

# Test notification sending
print("\n" + "=" * 70)
print("2. Sending Test Notification (Elephant):")
print("=" * 70)

result = NotificationService.send_alert_notification(
    species_name="elephant",
    severity="HIGH",
    count=1,
    confidence=0.95,
    location="Test Location - Main Field",
    camera_id="CAM-TEST-01",
    event_id=999,
    annotated_image_url=None
)

print(f"\nNotification sent: {result}")
print("\n" + "=" * 70)
print("Check your phone's ntfy app for the notification!")
print("You should hear: 'CRITICAL DANGER! Elephant has entered your farmland...'")
print("=" * 70)

# Test with Rabbit (LOW severity)
print("\n3. Sending Test Notification (Rabbit - LOW severity):")
print("=" * 70)

result2 = NotificationService.send_alert_notification(
    species_name="rabbit",
    severity="LOW",
    count=1,
    confidence=0.88,
    location="Test Location - Vegetable Patch",
    camera_id="CAM-TEST-02",
    event_id=1000,
    annotated_image_url=None
)

print(f"\nNotification sent: {result2}")
print("\n" + "=" * 70)
print("Check your phone again!")
print("You should hear: 'Alert! Rabbit detected in your farmland'")
print("=" * 70)
