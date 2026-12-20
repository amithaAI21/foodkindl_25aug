from django.contrib import admin

from .models import Testimonial, FeatureExperience


@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):

    list_display = (
        "user",
        "feature",
        "rating",
        "short_comment",
        "created_at",
    )

    list_filter = (
        "feature",
        "rating",
        "created_at",
    )

    search_fields = (
        "user__username",
        "user__email",
        "comment",
    )

    readonly_fields = (
        "user",
        "feature",
        "rating",
        "comment",
        "created_at",
        "updated_at",
    )

    ordering = ("-created_at",)

    def has_add_permission(self, request):
        return False

    @admin.display(description="Experience")
    def short_comment(self, obj):
        return obj.comment[:70]


@admin.register(FeatureExperience)
class FeatureExperienceAdmin(admin.ModelAdmin):

    list_display = (
        "user",
        "feature",
        "completed_at",
    )

    list_filter = (
        "feature",
        "completed_at",
    )

    search_fields = (
        "user__username",
        "user__email",
    )

    readonly_fields = (
        "user",
        "feature",
        "completed_at",
    )

    def has_add_permission(self, request):
        return False