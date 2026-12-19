"""Restricted local short-video analysis. Requires ffmpeg, ffprobe and faster-whisper."""
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
from functools import lru_cache

MAX_SECONDS = 20
MAX_BYTES = 15 * 1024 * 1024
FPS = 2

def _run(args, timeout=60):
    return subprocess.run(args, capture_output=True, check=True, timeout=timeout).stdout

@lru_cache(maxsize=1)
def _whisper():
    from faster_whisper import WhisperModel
    return WhisperModel(os.getenv("FOODKINDL_WHISPER_MODEL", "small"),
                        device="cpu", compute_type="int8")

def prepare_video(field, directory):
    root = Path(directory)
    video = root / "video.bin"
    with field.storage.open(field.name, "rb") as source, video.open("wb") as dest:
        header = source.read(16)
        if not (header[4:8] == b"ftyp" or header[:4] == b"\x1a\x45\xdf\xa3"):
            raise ValueError("Unsupported container")
        dest.write(header)
        remaining = MAX_BYTES - len(header)
        while chunk := source.read(min(65536, remaining + 1)):
            if len(chunk) > remaining:
                raise ValueError("Video too large")
            dest.write(chunk)
            remaining -= len(chunk)
    ffmpeg = shutil.which("ffmpeg")
    ffprobe = shutil.which("ffprobe")
    if not ffmpeg or not ffprobe:
        raise ValueError("FFmpeg and FFprobe not installed")
    # Protocol allowlist plus known MP4/WebM signature prevents arbitrary URL input.
    data = json.loads(_run([ffprobe, "-v", "error", "-protocol_whitelist", "file,pipe",
                           "-show_streams", "-show_format", "-of", "json", str(video)], 30))
    duration = float(data["format"]["duration"])
    streams = data["streams"]
    visual = [s for s in streams if s.get("codec_type") == "video"]
    audio = [s for s in streams if s.get("codec_type") == "audio"]
    if (not math.isfinite(duration) or not 0 < duration <= MAX_SECONDS or len(visual) != 1
            or len(audio) > 1 or int(visual[0]["width"])*int(visual[0]["height"]) > 3840*2160):
        raise ValueError("Video beyond automatic moderation limits")
    _run([ffmpeg, "-nostdin", "-v", "error", "-protocol_whitelist", "file,pipe",
          "-i", str(video), "-map", "0:v:0", "-an", "-vf", f"fps={FPS},scale=640:640:force_original_aspect_ratio=decrease",
          "-frames:v", str(MAX_SECONDS*FPS+1), str(root/"frame-%04d.jpg")], 90)
    frames = sorted(root.glob("frame-*.jpg"))
    if not frames or len(frames) < max(1, math.floor(duration*FPS)-1):
        raise ValueError("Incomplete frame extraction")
    transcript = ""
    if audio:
        wav = root/"audio.wav"
        _run([ffmpeg, "-nostdin", "-v", "error", "-protocol_whitelist", "file,pipe",
              "-i", str(video), "-map", "0:a:0", "-ac", "1", "-ar", "16000",
              str(wav)], 60)
        segments, info = _whisper().transcribe(str(wav), beam_size=1, vad_filter=True)
        transcript = " ".join(s.text.strip() for s in segments).strip()
        # An audio track with no recognised speech may still contain music,
        # non-speech audio or unintelligible speech. Do not auto-approve it.
        if not transcript or getattr(info, "language_probability", 0) < 0.75:
            raise ValueError("Audio could not be confidently transcribed")
    return frames, transcript
