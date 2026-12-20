from rest_framework import serializers

from .models import Testimonial


class TestimonialSerializer(
    serializers.ModelSerializer
):

    display_name = serializers.SerializerMethodField()

    class Meta:
        model = Testimonial

        fields = [
            "id",
            "display_name",
            "feature",
            "rating",
            "comment",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "display_name",
            "created_at",
            "updated_at",
        ]

    def get_display_name(self, obj):
        first_name = obj.user.first_name.strip()

        return first_name or "FoodKindl Member"

    def validate_comment(self, value):
        value = value.strip()

        if len(value) < 10:
            raise serializers.ValidationError(
                "Please write at least 10 characters."
            )

        return value