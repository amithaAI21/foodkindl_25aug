"""Queued food relevance + free OpenAI safety checks. Fail closed on errors."""
import base64
import io
import logging
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4

import requests
from django.db import transaction
from django.utils import timezone
from .models import Post
from .local_content_rules import classify_text, classify_reply, RISK
from .image_classifier import image_from_file, food_score, local_sensitive
from .video_moderation import prepare_video

logger = logging.getLogger(__name__)
QUEUED = "Queued for automated review."
WORKING = "Automatic review in progress."
PENDING = Post.ModerationStatus.PENDING
PUBLISHED = Post.ModerationStatus.PUBLISHED
REJECTED = Post.ModerationStatus.REJECTED
MAX_TEXT = 12000

def _safe(text=None, image=None):
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise ValueError("OpenAI API key missing")
    inputs = []
    if text:
        if len(text) > MAX_TEXT:
            raise ValueError("Text exceeds automatic review limit")
        inputs.append({"type": "text", "text": text})
    if image is not None:
        with io.BytesIO() as buffer:
            image.save(buffer, "JPEG", quality=88)
            encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
        inputs.append({"type": "image_url", "image_url": {"url": "data:image/jpeg;base64," + encoded}})
    if not inputs:
        return True
    response = requests.post("https://api.openai.com/v1/moderations",
        headers={"Authorization": "Bearer " + key},
        json={"model": "omni-moderation-latest", "input": inputs},
        timeout=(5, 25), allow_redirects=False)
    if response.status_code != 200:
        raise ValueError("Safety API HTTP " + str(response.status_code))
    results = response.json()["results"]
    if len(results) != 1 or type(results[0].get("flagged")) is not bool:
        raise ValueError("Incomplete safety result")
    return not results[0]["flagged"]

def _check_image(image):
    # Never submit known or suspected sexual abuse imagery to the moderation API.
    # A local CLIP pre-screen is NOT a CSAM detector; uncertain content is withheld.
    if local_sensitive(image):
        return None, None
    if not _safe(image=image):
        return False, None
    return True, food_score(image)

def evaluate(post):
    caption = "\n".join((post.title or "", post.text or ""))
    if post.image_url or post.video_url or post.image_blob_key or post.video_blob_key:
        return PENDING, None, "Legacy Netlify media needs a trusted immutable upload route or admin review."
    image_field = post.moderation_image or post.image
    video_field = post.moderation_video or post.video
    if image_field and video_field:
        return PENDING, None, "Multiple media files need review."

    # Reject clearly unrelated images before any external safety API call
    # or food-specific normal-image screen. Nothing is published here.
    # This does not bypass safety checks for images that may be published.
    image = None
    score = None
    if image_field:
        with image_field.storage.open(image_field.name, "rb") as source:
            image = image_from_file(source)
        score = food_score(image)
        if score < 0.25:
            return REJECTED, round(score * 100), (
                "FoodKindl is exclusively for food-related content. "
                "Please upload a photo of food, cooking, dining or food experiences."
            )

    if caption and not _safe(text=caption):
        return REJECTED, None, "Content flagged by safety checks."
    if RISK.search(caption):
        return PENDING, None, "Sensitive or promotional caption requires review."
    if image_field:
        # Retain the same safety gate and final API screening.
        if local_sensitive(image):
            return PENDING, None, "Upload food related contents."
        if not _safe(image=image):
            return REJECTED, None, "Image flagged by safety checks."
        value = round(score * 100)
        if score >= 0.85:
            return PUBLISHED, value, "Food image and safety checks passed."
        return PENDING, value, "Image food relevance is uncertain."
    if video_field:
        if os.getenv("FOODKINDL_AUTO_PUBLISH_VIDEO", "0") != "1":
            return PENDING, None, "Video auto-publishing is disabled; enable after staging tests."
        with TemporaryDirectory(prefix="foodkindl-") as temp:
            frames, transcript = prepare_video(video_field, temp)
            if transcript and not _safe(text=transcript):
                return REJECTED, None, "Video speech flagged by safety checks."
            scores = []
            for frame in frames:
                with frame.open("rb") as source:
                    result, score = _check_image(image_from_file(source))
                if result is False:
                    return REJECTED, None, "Video frame flagged by safety checks."
                if result is None:
                    return PENDING, None, "A video frame requires manual safety review."
                scores.append(score)
            fraction = sum(s >= 0.80 for s in scores)/len(scores)
            average = round(sum(scores)/len(scores)*100)
            if fraction >= 0.80 and min(scores) >= 0.40:
                return PUBLISHED, average, "Sampled video frames and audio checks passed."
            if max(scores) < 0.25:
                return REJECTED, average, "Sampled video frames appear unrelated to food."
            return PENDING, average, "Video food relevance is uncertain."
    if post.post_type in {"image", "video"}:
        return PENDING, None, "Media unavailable for review."
    return classify_text(caption)

def _promote_locked(post):
    """Copy reviewed bytes to the configured public storage with a random name.
    Caller must own DB row lock. Do not publish unverified remote URLs automatically.
    """
    # Quarantined files are never linked from the public API.
    old = []
    for private_name, public_name in (("moderation_image","image"), ("moderation_video","video")):
        source = getattr(post, private_name)
        if not source:
            continue
        target = getattr(post, public_name)
        suffix = Path(source.name).suffix.lower()
        if suffix not in {".jpg", ".jpeg", ".png", ".webp", ".mp4", ".webm", ".mov"}:
            raise ValueError("Unsupported media extension")
        with source.storage.open(source.name, "rb") as data:
            target.save(uuid4().hex + suffix, data, save=False)
        old.append((source.storage, source.name))
        setattr(post, private_name, "")
    for storage, name in old:
        transaction.on_commit(lambda s=storage, n=name: _cleanup(s, n))

def _cleanup(storage, name):
    try:
        storage.delete(name)
    except Exception:
        logger.warning("Private media cleanup failed")

def finish_review(post, state, score, reason):
    with transaction.atomic():
        current = Post.objects.select_for_update().filter(
            pk=post.pk, moderation_revision=post.moderation_revision,
            moderation_status=PENDING, moderation_reason=WORKING,
        ).first()
        if current is None:
            return False
        if state == PUBLISHED:
            if os.getenv("FOODKINDL_AUTO_PUBLISH", "0") != "1":
                state, reason = PENDING, "Checks passed; automatic publishing is disabled."
            else:
                _promote_locked(current)
        current.moderation_status = state
        current.moderation_score = score
        current.moderation_reason = reason
        current.moderated_at = timezone.now()
        current.save(update_fields=["image", "video", "moderation_image", "moderation_video",
                                    "moderation_status", "moderation_score", "moderation_reason", "moderated_at"])
        return True

def moderate_post(post):
    try:
        state, score, reason = evaluate(post)
        return finish_review(post, state, score, reason)
    except Exception as exc:
        # Keep credentials, actual media URLs and provider response bodies out of logs.
        detail = str(exc) if isinstance(exc, ValueError) and str(exc).startswith("Safety API HTTP ") else type(exc).__name__
        logger.warning("Post %s automatic moderation deferred (%s)", post.pk, detail)
        return finish_review(post, PENDING, None, "Automatic review incomplete. Check worker logs or retry.")

def moderate_repost(message):
    # Avoid disruptive remote/API dependencies in repost interactions; conservative rules.
    return classify_reply(message)

def approve_manually(post_id):
    with transaction.atomic():
        post = Post.objects.select_for_update().get(pk=post_id)
        _promote_locked(post)
        post.moderation_status = PUBLISHED
        post.moderation_reason = "Manually approved by admin."
        post.moderation_revision = uuid4()
        post.moderated_at = timezone.now()
        post.save(update_fields=["image", "video", "moderation_image", "moderation_video",
                                 "moderation_status", "moderation_reason", "moderation_revision", "moderated_at"])
