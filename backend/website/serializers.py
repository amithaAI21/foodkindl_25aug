from rest_framework import serializers

from .models import (
    WaitlistEntry,
    Feedback,
    HomepageVideo,
    LearnShareContent,
)


# ============================================================
# WAITLIST SERIALIZER
# ============================================================

class WaitlistEntrySerializer(
    serializers.ModelSerializer
):

    class Meta:

        model = WaitlistEntry

        fields = (
            "id",
            "full_name",
            "email",
            "city",
            "created_at",
        )

        read_only_fields = (
            "id",
            "created_at",
        )


# ============================================================
# FEEDBACK SERIALIZER
# ============================================================

class FeedbackSerializer(
    serializers.ModelSerializer
):

    class Meta:

        model = Feedback

        fields = (
            "id",
            "name",
            "email",
            "feedback_type",
            "rating",
            "message",
            "created_at",
        )

        read_only_fields = (
            "id",
            "created_at",
        )


# ============================================================
# HOMEPAGE VIDEO SERIALIZER
# ============================================================

class HomepageVideoSerializer(
    serializers.ModelSerializer
):

    class Meta:

        model = HomepageVideo

        fields = (
            "id",
            "title",
            "video_url",
            "poster_url",
            "updated_at",
        )

        read_only_fields = fields


# ============================================================
# LEARN & SHARE SERIALIZER
# ============================================================

class LearnShareContentSerializer(
    serializers.ModelSerializer
):

    class Meta:

        model = LearnShareContent

        fields = (
            "id",
            "title",
            "description",
            "content_type",
            "video_url",
            "image_url",
            "poster_url",
            "source_name",
            "source_url",
            "display_order",
            "updated_at",
        )

        read_only_fields = fields