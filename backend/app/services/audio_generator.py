"""
Audio Generator for WildGuard Alerts
Generates text-to-speech audio files for each animal detection
"""
from pathlib import Path
from typing import Dict
import logging

logger = logging.getLogger(__name__)

# Audio announcements for each animal from Wildguard Dataset (15 classes)
ANIMAL_AUDIO_MESSAGES = {
    "armadilles": "Alert! Armadillo has entered your farmland",
    "bear": "DANGER! Bear has entered your farmland. Evacuate immediately!",
    "birds": "Alert! Birds detected in your farmland",
    "cow": "Alert! Cow has entered your farmland",
    "crocodile": "DANGER! Crocodile detected near your farmland. Stay away from water!",
    "deer": "Alert! Deer has entered your farmland",
    "elephant": "CRITICAL DANGER! Elephant has entered your farmland. Evacuate the area now!",
    "goat": "Alert! Goat has entered your farmland",
    "horse": "Alert! Horse has entered your farmland",
    "jaguar": "DANGER! Jaguar detected near your farmland. Take immediate action!",
    "monkey": "Alert! Monkey has entered your farmland",
    "rabbit": "Alert! Rabbit detected in your farmland",
    "skunk": "Alert! Skunk has entered your farmland",
    "tiger": "CRITICAL DANGER! Tiger has entered your farmland. Evacuate immediately!",
    "wild_boar": "Warning! Wild Boar has entered your farmland. Use caution!",
    "wild boar": "Warning! Wild Boar has entered your farmland. Use caution!",
}


class AudioGenerator:
    """Generate audio alerts using Google Text-to-Speech or custom audio files"""
    
    def __init__(self, audio_dir: Path):
        self.audio_dir = audio_dir
        self.audio_dir.mkdir(parents=True, exist_ok=True)
        self.base_url = "http://127.0.0.1:8000/static/audio"
        
    def get_audio_url(self, species_name: str) -> str:
        """
        Get the audio URL for a species announcement.
        Uses locally generated MP3 files for faster loading.
        Falls back to Google TTS if local file doesn't exist.
        """
        species_lower = species_name.lower().replace('_', ' ')
        species_filename = species_lower.replace(' ', '_')
        
        # Check if local audio file exists
        local_audio_file = self.audio_dir / f"{species_filename}_alert.mp3"
        
        if local_audio_file.exists():
            # Return local URL (served by FastAPI static files)
            return f"{self.base_url}/{species_filename}_alert.mp3"
        else:
            # Fallback to Google TTS (online)
            message = ANIMAL_AUDIO_MESSAGES.get(species_lower, f"Alert! {species_name} detected")
            import urllib.parse
            encoded_message = urllib.parse.quote(message)
            tts_url = f"https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q={encoded_message}"
            return tts_url
    
    def get_audio_message(self, species_name: str) -> str:
        """Get the text message for a species"""
        species_lower = species_name.lower().replace('_', ' ')
        return ANIMAL_AUDIO_MESSAGES.get(species_lower, f"Alert! {species_name} detected")


# Singleton instance
_audio_generator = None

def get_audio_generator() -> AudioGenerator:
    """Get or create the audio generator instance"""
    global _audio_generator
    if _audio_generator is None:
        from app.core.config import settings
        audio_dir = settings.BASE_DIR / "static" / "audio"
        _audio_generator = AudioGenerator(audio_dir)
    return _audio_generator
