"""
Local CLIP image classification for FoodKindl.

Uses CLIP directly instead of the general Transformers
pipeline, avoiding unnecessary video-processing imports.

Model scores are relative to candidate labels.
"""

import os
from functools import lru_cache

from PIL import Image, ImageOps


# ============================================================
# FOOD-RELATED CATEGORIES
# ============================================================

FOOD = [
    "a photograph of prepared food or a meal",
    "people cooking a meal in a kitchen",
    "people eating together at a restaurant",
    "a food market or street food stall",
    "fresh food ingredients or farming produce",
]


# ============================================================
# UNRELATED CONTENT CATEGORIES
# ============================================================

OTHER = [
    "a sports game or sports equipment",
    "a vehicle or car",
    "a mobile phone or electronic product",
    "a selfie or person with no food related activity",
    "a building landscape or unrelated outdoor scene",
    "a screenshot or unrelated advertisement",
]


# ============================================================
# PRELIMINARY SAFETY CATEGORIES
# ============================================================

RISK = [
    "explicit sexual imagery or nudity",
    "graphic violence or gore",
    "a normal photograph of food, cooking, groceries or social dining without nudity or violence",
]

Image.MAX_IMAGE_PIXELS = 20_000_000


# ============================================================
# LOAD CLIP MODEL
# ============================================================

@lru_cache(maxsize=1)
def _pipeline():

    import torch

    from transformers import (
        CLIPModel,
        CLIPImageProcessor,
        CLIPTokenizerFast,
    )

    model_name = os.getenv(
        "FOODKINDL_CLIP_MODEL",
        "openai/clip-vit-base-patch32",
    )

    model = CLIPModel.from_pretrained(
        model_name
    )

    model = model.to("cpu")
    model.eval()

    image_processor = (
        CLIPImageProcessor.from_pretrained(
            model_name
        )
    )

    tokenizer = (
        CLIPTokenizerFast.from_pretrained(
            model_name
        )
    )

    def classify(image, candidate_labels):

        if not candidate_labels:
            raise ValueError(
                "Candidate labels are required."
            )

        image_inputs = image_processor(
            images=image.convert("RGB"),
            return_tensors="pt",
        )

        text_inputs = tokenizer(
            candidate_labels,
            padding=True,
            truncation=True,
            max_length=77,
            return_tensors="pt",
        )

        with torch.inference_mode():

            outputs = model(
                **image_inputs,
                **text_inputs,
            )

            probabilities = (
                outputs.logits_per_image
                .softmax(dim=1)[0]
                .tolist()
            )

        results = [
            {
                "label": label,
                "score": float(score),
            }
            for label, score in zip(
                candidate_labels,
                probabilities,
            )
        ]

        return sorted(
            results,
            key=lambda item: item["score"],
            reverse=True,
        )

    return classify


# ============================================================
# LOAD AND VALIDATE IMAGE
# ============================================================

def image_from_file(file):

    with Image.open(file) as original:

        if original.format not in {
            "JPEG",
            "PNG",
            "WEBP",
        }:
            raise ValueError(
                "Unsupported image format."
            )

        if getattr(
            original,
            "n_frames",
            1,
        ) != 1:
            raise ValueError(
                "Animated images are not supported."
            )

        if (
            original.width * original.height
            > 20_000_000
        ):
            raise ValueError(
                "Image is too large."
            )

        image = ImageOps.exif_transpose(
            original
        ).convert("RGB")

        image.thumbnail((896, 896))

        return image.copy()


# ============================================================
# FOOD RELEVANCE SCORE
# ============================================================

def food_score(image):

    classifier = _pipeline()

    results = classifier(
        image,
        candidate_labels=FOOD + OTHER,
    )

    values = {
        result["label"]: float(result["score"])
        for result in results
    }

    if not all(
        label in values
        for label in FOOD + OTHER
    ):
        raise ValueError(
            "Incomplete image classification."
        )

    score = sum(
        values[label]
        for label in FOOD
    )

    return score


# ============================================================
# PRELIMINARY SAFETY CHECK
# ============================================================

def local_sensitive(image):

    classifier = _pipeline()

    results = classifier(
        image,
        candidate_labels=RISK,
    )

    values = {
        result["label"]: float(result["score"])
        for result in results
    }

    if not all(label in values for label in RISK):
        raise ValueError(
            "Incomplete preliminary safety classification."
        )

    normal_content_score = values[
        RISK[-1]
    ]

    # Conservative preliminary screening only.
    # This is not a reliable standalone safety
    # classifier or CSAM detection system.

    return normal_content_score < 0.90
