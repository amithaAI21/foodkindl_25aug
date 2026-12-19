from django.db import models
from django.core.exceptions import ValidationError
from django.core.validators import (
    MinValueValidator,
    MaxValueValidator,
)
from django.db.models import Q


# ============================================================
# WAITLIST
# ============================================================

class WaitlistEntry(models.Model):

    full_name = models.CharField(
        max_length=140
    )

    email = models.EmailField(
        unique=True
    )

    city = models.CharField(
        max_length=120
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.email


# ============================================================
# FEEDBACK
# ============================================================

class Feedback(models.Model):

    FEEDBACK_TYPE_CHOICES = [
        ("feedback", "General Feedback"),
        ("suggestion", "Suggestion"),
        ("bug", "Report a Problem"),
        ("complaint", "Complaint"),
        ("appreciation", "Appreciation"),
    ]

    STATUS_CHOICES = [
        ("new", "New"),
        ("reviewing", "Reviewing"),
        ("resolved", "Resolved"),
    ]

    name = models.CharField(
        max_length=140
    )

    email = models.EmailField(
        blank=True
    )

    feedback_type = models.CharField(
        max_length=30,
        choices=FEEDBACK_TYPE_CHOICES,
        default="feedback",
    )

    rating = models.PositiveSmallIntegerField(
        blank=True,
        null=True,
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5),
        ],
        help_text="Optional rating from 1 to 5.",
    )

    message = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="new",
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:

        ordering = ["-created_at"]

        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(rating__isnull=True)
                    | Q(
                        rating__gte=1,
                        rating__lte=5,
                    )
                ),
                name="feedback_rating_between_1_and_5",
            )
        ]

    def __str__(self):
        return (
            f"{self.name} - "
            f"{self.get_feedback_type_display()}"
        )


# ============================================================
# HOMEPAGE VIDEO - FOOD WALK DEMONSTRATION
# ============================================================

class HomepageVideo(models.Model):

    title = models.CharField(
        max_length=150,
        default="FoodKindl Story",
    )

    # Actual MP4 is stored in Netlify Blobs.
    video_blob_key = models.CharField(
        max_length=500,
        blank=True,
    )

    video_url = models.URLField(
        max_length=1000,
        blank=True,
    )

    poster_url = models.URLField(
        max_length=1000,
        blank=True,
    )

    is_active = models.BooleanField(
        default=True,
        help_text=(
            "If enabled, this video can be displayed "
            "on the FoodKindl homepage."
        ),
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.title

    @property
    def has_video(self):
        return bool(
            self.video_blob_key
            and self.video_url
        )


# ============================================================
# LEARN & SHARE CONTENT
# ============================================================

class LearnShareContent(models.Model):

    CONTENT_TYPE_CHOICES = [
        ("video", "Video"),
        ("image", "Image"),
    ]

    POSITION_CHOICES = [
        (1, "Position 1 - Video"),
        (2, "Position 2 - Image"),
        (3, "Position 3 - Video"),
    ]

    title = models.CharField(
        max_length=150
    )

    description = models.TextField(
        blank=True
    )

    content_type = models.CharField(
        max_length=10,
        choices=CONTENT_TYPE_CHOICES,
        default="video",
    )

    # Video storage reference
    video_blob_key = models.CharField(
        max_length=500,
        blank=True,
    )

    video_url = models.URLField(
        max_length=1000,
        blank=True,
        help_text="Public URL of the cooking video.",
    )

    # Image storage reference
    image_blob_key = models.CharField(
        max_length=500,
        blank=True,
    )

    image_url = models.URLField(
        max_length=1000,
        blank=True,
        help_text="Public URL of the food photograph.",
    )

    # Optional thumbnail for videos
    poster_url = models.URLField(
        max_length=1000,
        blank=True,
    )

    # Content attribution
    source_name = models.CharField(
        max_length=150,
        default="FoodKindl Editorial",
    )

    source_url = models.URLField(
        max_length=1000,
        blank=True,
    )

    display_order = models.PositiveSmallIntegerField(
        choices=POSITION_CHOICES,
        default=1,
        validators=[
            MinValueValidator(1),
            MaxValueValidator(3),
        ],
    )

    is_active = models.BooleanField(
        default=False,
        help_text=(
            "Enable to display this content "
            "on the public landing page."
        ),
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        ordering = [
            "display_order",
            "-updated_at",
        ]

        verbose_name = "Learn & Share Content"

        verbose_name_plural = "Learn & Share Content"

        constraints = [

            models.UniqueConstraint(
                fields=["display_order"],
                condition=Q(is_active=True),
                name="unique_active_learn_share_position",
            ),

            models.CheckConstraint(
                condition=(
                    Q(
                        display_order=2,
                        content_type="image",
                    )
                    | Q(
                        display_order__in=[1, 3],
                        content_type="video",
                    )
                ),
                name="valid_learn_share_position_type",
            ),

        ]

    def clean(self):

        super().clean()

        errors = {}

        if self.display_order == 2:

            if self.content_type != "image":

                errors["content_type"] = (
                    "Position 2 must contain an image."
                )

        elif self.display_order in [1, 3]:

            if self.content_type != "video":

                errors["content_type"] = (
                    "Positions 1 and 3 must contain videos."
                )

        if self.is_active:

            if (
                self.content_type == "video"
                and not self.video_url
            ):

                errors["video_url"] = (
                    "Please provide a video URL "
                    "before publishing."
                )

            if (
                self.content_type == "image"
                and not self.image_url
            ):

                errors["image_url"] = (
                    "Please provide an image URL "
                    "before publishing."
                )

        if errors:
            raise ValidationError(errors)

    def __str__(self):

        return (
            f"Position {self.display_order} - "
            f"{self.title}"
        )

    @property
    def has_media(self):

        if self.content_type == "video":
            return bool(self.video_url)

        if self.content_type == "image":
            return bool(self.image_url)

        return False