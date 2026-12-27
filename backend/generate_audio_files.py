"""
Generate local MP3 audio files for each animal alert
Uses Google TTS to download and save audio files locally
"""
import requests
from pathlib import Path
from app.services.audio_generator import ANIMAL_AUDIO_MESSAGES
from app.core.config import settings
import urllib.parse

# Create audio directory
audio_dir = settings.BASE_DIR / "static" / "audio"
audio_dir.mkdir(parents=True, exist_ok=True)

print("=" * 70)
print("  GENERATING WILDGUARD AUDIO ALERT FILES")
print("=" * 70)
print(f"Output directory: {audio_dir}")
print(f"Total animals: {len(ANIMAL_AUDIO_MESSAGES)}")
print("=" * 70)

success_count = 0
failed_count = 0

for animal, message in ANIMAL_AUDIO_MESSAGES.items():
    print(f"\nGenerating audio for: {animal}")
    print(f"Message: {message}")
    
    # Generate TTS URL
    encoded_message = urllib.parse.quote(message)
    tts_url = f"https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q={encoded_message}"
    
    # Output filename
    output_file = audio_dir / f"{animal.replace(' ', '_')}_alert.mp3"
    
    try:
        # Download audio from Google TTS
        response = requests.get(tts_url, headers={'User-Agent': 'Mozilla/5.0'}, timeout=10)
        
        if response.status_code == 200:
            # Save to file
            with open(output_file, 'wb') as f:
                f.write(response.content)
            
            file_size = output_file.stat().st_size
            print(f"✅ Saved: {output_file.name} ({file_size} bytes)")
            success_count += 1
        else:
            print(f"❌ Failed: HTTP {response.status_code}")
            failed_count += 1
            
    except Exception as e:
        print(f"❌ Error: {e}")
        failed_count += 1

print("\n" + "=" * 70)
print(f"  GENERATION COMPLETE")
print("=" * 70)
print(f"✅ Success: {success_count}/{len(ANIMAL_AUDIO_MESSAGES)}")
print(f"❌ Failed: {failed_count}/{len(ANIMAL_AUDIO_MESSAGES)}")
print(f"\nAudio files location: {audio_dir}")
print("=" * 70)

# List all generated files
print("\nGenerated audio files:")
for audio_file in sorted(audio_dir.glob("*.mp3")):
    size_kb = audio_file.stat().st_size / 1024
    print(f"  - {audio_file.name} ({size_kb:.1f} KB)")
