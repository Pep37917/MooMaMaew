"""Upload checks for pronunciation audio."""
from pathlib import Path

from django.core.exceptions import ValidationError

AUDIO_EXTENSIONS = {".mp3", ".m4a", ".aac", ".wav", ".ogg", ".oga", ".webm"}
AUDIO_MAX_BYTES = 5 * 1024 * 1024

# First bytes of each format; a renamed .exe or .html won't match any of these.
_SIGNATURES = (b"ID3", b"\xff\xfb", b"\xff\xf3", b"\xff\xf2", b"\xff\xf1", b"\xff\xf9",  # mp3 / aac (ADTS)
               b"RIFF", b"OggS", b"\x1a\x45\xdf\xa3")                                       # wav, ogg, webm


def validate_audio(f):
    ext = Path(f.name).suffix.lower()
    if ext not in AUDIO_EXTENSIONS:
        raise ValidationError(f"Unsupported file type {ext or '(none)'}. Use one of: {', '.join(sorted(AUDIO_EXTENSIONS))}.")
    if f.size > AUDIO_MAX_BYTES:
        raise ValidationError(f"File is {f.size // 1024} KB; the limit is {AUDIO_MAX_BYTES // 1024 // 1024} MB.")
    head = f.read(12)
    f.seek(0)
    is_mp4 = head[4:8] == b"ftyp"  # m4a / aac in an MP4 container
    if not (is_mp4 or head.startswith(_SIGNATURES)):
        raise ValidationError("This doesn't look like an audio file.")
