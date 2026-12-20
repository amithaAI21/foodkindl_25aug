from django.conf import settings
from django.core.validators import (
    MinValueValidator,
    MaxValueValidator,
)
from django.db import models


class FeatureExperience(models.Model):

    FEATURE_CHOICES = [
        ("cook_together", "Cook Together"),
        ("dine_out", "Dine Out"),
        ("food_walk", "Food Walk"),
        ("ai_kitchen", "AI Kitchen"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="feature_experiences",
    )

    feature = models.CharField(
        max_length=30,
        choices=FEATURE_CHOICES,
    )

    completed_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "feature"],
                name="unique_user_feature_experience",
            )
        ]

    def __str__(self):
        return f"{self.user} - {self.feature}"


class Testimonial(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="testimonials",
    )

    feature = models.CharField(
        max_length=30,
        choices=FeatureExperience.FEATURE_CHOICES,
    )

    rating = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5),
        ]
    )

    comment = models.CharField(max_length=500)

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ["-created_at"]

        constraints = [
            models.UniqueConstraint(
                fields=["user", "feature"],
                name="unique_user_feature_testimonial",
            )
        ]

    def __str__(self):
        return (
            f"{self.user} - "
            f"{self.feature} - "
            f"{self.rating}/5"
        )