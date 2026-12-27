# WildGuard Custom Audio Alert System

## Overview
WildGuard now has **custom voice announcements** for each animal detected! When an animal enters your farmland, you'll hear a **spoken alert** like:

> 🔊 **"CRITICAL DANGER! Elephant has entered your farmland. Evacuate the area now!"**

## How It Works

### Audio Generation
- Uses **Google Translate Text-to-Speech API** (free, no API key needed)
- Generates natural-sounding voice announcements
- Real-time audio streaming to your phone via ntfy

### Audio Messages for Each Animal

#### 🚨 HIGH DANGER (Critical Animals)
1. **Elephant**: *"CRITICAL DANGER! Elephant has entered your farmland. Evacuate the area now!"*
2. **Bear**: *"DANGER! Bear has entered your farmland. Evacuate immediately!"*
3. **Tiger**: *"CRITICAL DANGER! Tiger has entered your farmland. Evacuate immediately!"*
4. **Jaguar**: *"DANGER! Jaguar detected near your farmland. Take immediate action!"*
5. **Crocodile**: *"DANGER! Crocodile detected near your farmland. Stay away from water!"*

#### ⚠️ MEDIUM ALERT (Moderate Risk)
6. **Wild Boar**: *"Warning! Wild Boar has entered your farmland. Use caution!"*
7. **Monkey**: *"Alert! Monkey has entered your farmland"*

#### ℹ️ LOW ALERT (Low Risk)
8. **Deer**: *"Alert! Deer has entered your farmland"*
9. **Rabbit**: *"Alert! Rabbit detected in your farmland"*
10. **Birds**: *"Alert! Birds detected in your farmland"*
11. **Cow**: *"Alert! Cow has entered your farmland"*
12. **Goat**: *"Alert! Goat has entered your farmland"*
13. **Horse**: *"Alert! Horse has entered your farmland"*
14. **Skunk**: *"Alert! Skunk has entered your farmland"*
15. **Armadillo**: *"Alert! Armadillo has entered your farmland"*

## Complete Alert Experience

### When an Elephant is Detected:
1. 📱 **Push Notification**: "[HIGH] 1 Elephant entering field boundary!"
2. 🔊 **Voice Audio**: "CRITICAL DANGER! Elephant has entered your farmland. Evacuate the area now!"
3. 📳 **Vibration**: 3-second long continuous buzz
4. 🚨 **Priority**: Urgent (bypasses Do Not Disturb)
5. 🖼️ **Image**: Annotated detection image attached
6. 📍 **Details**: Location, camera, confidence, time

### When a Rabbit is Detected:
1. 📱 **Push Notification**: "[LOW] 1 Rabbit in crop field!"
2. 🔊 **Voice Audio**: "Alert! Rabbit detected in your farmland"
3. 📳 **Vibration**: Standard phone vibration
4. ℹ️ **Priority**: Normal
5. 🖼️ **Image**: Annotated detection image

## Technical Details

### Audio URL Format
```
https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=YOUR_MESSAGE
```

### ntfy Sound Header
```python
headers["Sound"] = "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=CRITICAL%20DANGER!%20Elephant%20has%20entered%20your%20farmland"
```

### Code Files
- **Audio Generator**: `backend/app/services/audio_generator.py`
- **Notification Service**: `backend/app/services/notification_service.py`
- **Audio Directory**: `backend/static/audio/`

## Customization

### Change Audio Messages
Edit `backend/app/services/audio_generator.py`:

```python
ANIMAL_AUDIO_MESSAGES = {
    "elephant": "Your custom message here",
    # ... other animals
}
```

### Change Voice Language
Modify the TTS URL to use a different language:
- English: `tl=en`
- Hindi: `tl=hi`
- Spanish: `tl=es`
- Telugu: `tl=te`

Example for Hindi:
```python
tts_url = f"https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=hi&q={encoded_message}"
```

### Add Custom Audio Files (Advanced)
Instead of TTS, you can use your own MP3/WAV files:

1. Record audio files for each animal
2. Save them in `backend/static/audio/`
3. Update the `get_audio_url()` function to return:
   ```python
   return f"{self.base_url}/{species_name}_alert.mp3"
   ```

## Testing

### Test via API
```bash
curl -X POST http://127.0.0.1:8000/api/notifications/test
```

This will send a test alert with:
- Voice: "CRITICAL DANGER! Elephant has entered your farmland..."
- 3-second vibration
- Elephant emoji and image

### Test via Frontend
1. Upload an elephant image
2. Wait for detection
3. Check your phone's ntfy app
4. You should hear the voice announcement!

## Phone Setup Requirements

### ntfy App Settings
1. Install ntfy app (Android/iOS)
2. Subscribe to: `wildguard-ai-alerts`
3. Enable notifications ✅
4. Enable sound ✅
5. Set volume to audible level 🔊
6. For HIGH alerts: Allow ntfy to override Do Not Disturb

### Troubleshooting
- **No sound?** Check phone volume and ntfy sound settings
- **No audio?** Ensure internet connection (audio streams from Google)
- **Garbled audio?** Google TTS may have rate limits, try again
- **Audio in wrong language?** Check the `tl=` parameter in audio_generator.py

## Benefits

✅ **Instant Recognition**: Know exactly which animal was detected
✅ **Urgency Level**: Voice tone matches threat level (calm for rabbit, urgent for elephant)
✅ **Accessibility**: Works even if you can't look at the screen
✅ **Multi-language Support**: Can be changed to local language
✅ **No Configuration**: Works out of the box with Google TTS

## Example Audio URLs

**Elephant:**
```
https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=CRITICAL%20DANGER!%20Elephant%20has%20entered%20your%20farmland.%20Evacuate%20the%20area%20now!
```

**Rabbit:**
```
https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=Alert!%20Rabbit%20detected%20in%20your%20farmland
```

You can test these URLs directly in a browser to hear the audio!

## Status
✅ **System Active**
- Backend running with audio support
- 15 animal-specific voice messages configured
- Google TTS integration working
- ntfy audio delivery enabled

**Next Upload Test**: Try uploading an elephant or tiger image to hear the custom audio alert! 🐘🔊
