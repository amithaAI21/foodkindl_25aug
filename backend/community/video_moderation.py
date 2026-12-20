
"""Restricted local video analysis."""

import json
import math
import os
import shutil
import subprocess

from pathlib import Path
from functools import lru_cache


MAX_SECONDS = 50
MAX_BYTES = 15 * 1024 * 1024
FPS = 2


def _run(args, timeout=60):
    try:
        result = subprocess.run(
            args,
            capture_output=True,
            check=True,
            timeout=timeout,
        )
        return result.stdout

    except subprocess.TimeoutExpired:
        raise ValueError("VIDEO_PROCESSING_TIMEOUT") from None

    except subprocess.CalledProcessError:
        raise ValueError("VIDEO_DECODING_FAILED") from None


@lru_cache(maxsize=1)
def _whisper():
    from faster_whisper import WhisperModel

    return WhisperModel(
        os.getenv("FOODKINDL_WHISPER_MODEL", "small"),
        device="cpu",
        compute_type="int8",
    )


def prepare_video(field, directory):

    ffmpeg = shutil.which("ffmpeg")
    ffprobe = shutil.which("ffprobe")

    if not ffmpeg or not ffprobe:
        raise ValueError("FFMPEG_NOT_INSTALLED")

    root = Path(directory)
    video = root / "video.bin"

    # Copy private uploaded video to temporary storage.
    with field.storage.open(field.name, "rb") as source:
        with video.open("wb") as dest:

            header = source.read(16)

            if not (
                header[4:8] == b"ftyp"
                or header[:4] == b"\x1a\x45\xdf\xa3"
            ):
                raise ValueError("UNSUPPORTED_VIDEO_CONTAINER")

            dest.write(header)

            remaining = MAX_BYTES - len(header)

            while chunk := source.read(
                min(65536, remaining + 1)
            ):
                if len(chunk) > remaining:
                    raise ValueError("VIDEO_TOO_LARGE")

                dest.write(chunk)
                remaining -= len(chunk)

    # Inspect video metadata.
    data = json.loads(
        _run(
            [
                ffprobe,
                "-v", "error",
                "-protocol_whitelist", "file,pipe",
                "-show_streams",
                "-show_format",
                "-of", "json",
                str(video),
            ],
            timeout=30,
        )
    )

    try:
        duration = float(data["format"]["duration"])
    except (KeyError, ValueError, TypeError):
        raise ValueError("VIDEO_DURATION_UNAVAILABLE") from None

    if not math.isfinite(duration) or duration <= 0:
        raise ValueError("INVALID_VIDEO_DURATION")

    if duration >= MAX_SECONDS:
        raise ValueError("VIDEO_DURATION_LIMIT_EXCEEDED")

    streams = data.get("streams", [])

    visual = [
        s for s in streams
        if s.get("codec_type") == "video"
    ]

    audio = [
        s for s in streams
        if s.get("codec_type") == "audio"
    ]

    if len(visual) != 1 or len(audio) > 1:
        raise ValueError("UNSUPPORTED_VIDEO_STREAMS")

    width = int(visual[0]["width"])
    height = int(visual[0]["height"])

    if (
        width <= 0
        or height <= 0
        or width * height > 3840 * 2160
    ):
        raise ValueError("VIDEO_RESOLUTION_LIMIT_EXCEEDED")

    # Extract frames for food relevance and safety checks.
    _run(
        [
            ffmpeg,
            "-nostdin",
            "-v", "error",
            "-protocol_whitelist", "file,pipe",
            "-i", str(video),
            "-map", "0:v:0",
            "-an",
            "-vf",
            f"fps={FPS},scale=640:640:"
            "force_original_aspect_ratio=decrease",
            "-frames:v", str(MAX_SECONDS * FPS + 1),
            str(root / "frame-%04d.jpg"),
        ],
        timeout=90,
    )

    frames = sorted(root.glob("frame-*.jpg"))

    minimum_frames = max(
        1, math.floor(duration * FPS) - 1
    )

    if not frames or len(frames) < minimum_frames:
        raise ValueError("INCOMPLETE_FRAME_EXTRACTION")

    transcript = ""

    # Transcribe audio when an audio stream is present.
    if audio:

        wav = root / "audio.wav"

        _run(
            [
                ffmpeg,
                "-nostdin",
                "-v", "error",
                "-protocol_whitelist", "file,pipe",
                "-i", str(video),
                "-map", "0:a:0",
                "-ac", "1",
                "-ar", "16000",
                str(wav),
            ],
            timeout=60,
        )

        segments, info = _whisper().transcribe(
            str(wav),
            beam_size=1,
            vad_filter=True,
        )

        transcript = " ".join(
            segment.text.strip()
            for segment in segments
        ).strip()

        confidence = getattr(
            info, "language_probability", 0
        )

        if not transcript or confidence < 0.75:
            raise ValueError("AUDIO_TRANSCRIPTION_UNCERTAIN")

    return frames, transcript
