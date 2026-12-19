# from django.contrib import admin

# from .models import (
#     FoodListing,
#     Invitation,
#     Post,
#     PostComment,
#     PostReaction,
#     PostView,
#     SavedPost,
#     SharedPost,
# )


# @admin.register(Post)
# class PostAdmin(admin.ModelAdmin):
#     list_display = (
#         "id",
#         "author",
#         "post_type",
#         "title",
#         "location_name",
#         "created_at",
#     )

#     list_filter = (
#         "post_type",
#         "created_at",
#     )

#     search_fields = (
#         "title",
#         "text",
#         "author__email",
#         "location_name",
#     )

#     readonly_fields = (
#         "created_at",
#     )


# @admin.register(PostReaction)
# class PostReactionAdmin(admin.ModelAdmin):
#     list_display = (
#         "id",
#         "post",
#         "user",
#         "reaction_type",
#         "created_at",
#     )

#     list_filter = (
#         "reaction_type",
#         "created_at",
#     )

#     search_fields = (
#         "user__email",
#         "post__title",
#         "post__text",
#     )


# @admin.register(PostComment)
# class PostCommentAdmin(admin.ModelAdmin):
#     list_display = (
#         "id",
#         "post",
#         "author",
#         "short_text",
#         "created_at",
#     )

#     search_fields = (
#         "text",
#         "author__email",
#         "post__title",
#     )

#     def short_text(self, obj):
#         return obj.text[:50]

#     short_text.short_description = "Comment"


# @admin.register(SavedPost)
# class SavedPostAdmin(admin.ModelAdmin):
#     list_display = (
#         "id",
#         "post",
#         "user",
#         "created_at",
#     )

#     search_fields = (
#         "user__email",
#         "post__title",
#     )


# @admin.register(PostView)
# class PostViewAdmin(admin.ModelAdmin):
#     list_display = (
#         "id",
#         "post",
#         "user",
#         "session_key",
#         "created_at",
#     )

#     search_fields = (
#         "user__email",
#         "session_key",
#         "post__title",
#     )


# @admin.register(SharedPost)
# class SharedPostAdmin(admin.ModelAdmin):
#     list_display = (
#         "id",
#         "original_post",
#         "shared_by",
#         "short_message",
#         "created_at",
#     )

#     search_fields = (
#         "shared_by__email",
#         "message",
#         "original_post__title",
#     )

#     def short_message(self, obj):
#         return obj.message[:50]

#     short_message.short_description = "Message"


# @admin.register(FoodListing)
# class FoodListingAdmin(admin.ModelAdmin):
#     list_display = (
#         "id",
#         "title",
#         "owner",
#         "quantity_kg",
#         "location",
#         "status",
#         "created_at",
#     )

#     list_filter = (
#         "status",
#         "created_at",
#     )

#     search_fields = (
#         "title",
#         "description",
#         "owner__email",
#         "location",
#     )


# @admin.register(Invitation)
# class InvitationAdmin(admin.ModelAdmin):
#     list_display = (
#         "id",
#         "title",
#         "sender",
#         "receiver",
#         "meet_type",
#         "status",
#         "scheduled_for",
#     )

#     list_filter = (
#         "meet_type",
#         "status",
#         "scheduled_for",
#     )

#     search_fields = (
#         "title",
#         "sender__email",
#         "receiver__email",
#         "location",
#     )


import uuid
from django.contrib import admin, messages
from django.http import FileResponse, Http404
from django.urls import path, reverse
from django.utils.html import format_html
from .ai_moderation import approve_manually, QUEUED
from django.db.models import Count, Q, F
from django.utils import timezone
from .models import (
    FoodListing, Invitation, Post, PostComment, PostReaction, PostView,
    SavedPost, SharedPost, PostReport,
)

@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ("id", "author", "post_type", "title", "location_name",
                    "moderation_status", "moderation_score", "current_report_count", "created_at")
    list_filter = ("moderation_status", "post_type", "created_at")
    search_fields = ("title", "text", "author__email", "location_name")
    readonly_fields = ("created_at", "moderation_status", "moderation_score",
                       "moderation_reason", "moderated_at", "moderation_revision")
    exclude = ("moderation_image", "moderation_video")
    readonly_fields = readonly_fields + ("private_media_preview",)
    actions = ("approve_posts", "reject_posts", "return_to_review", "retry_automatic_review")

    def get_urls(self):
        return [
            path("<int:post_id>/private-preview/<str:kind>/",
                 self.admin_site.admin_view(self.preview_media),
                 name="community_post_private_preview"),
        ] + super().get_urls()

    def preview_media(self, request, post_id, kind):
        post = self.get_object(request, str(post_id))
        if post is None or not self.has_change_permission(request, post):
            raise Http404
        if kind not in {"image", "video"}:
            raise Http404
        file = getattr(post, "moderation_" + kind)
        if not file:
            raise Http404
        # Force attachment; avoids rendering user-supplied active content in admin origin.
        response = FileResponse(file.storage.open(file.name, "rb"),
                                as_attachment=True, filename=file.name.rsplit("/", 1)[-1],
                                content_type="application/octet-stream")
        response["Cache-Control"] = "private, no-store"
        response["X-Content-Type-Options"] = "nosniff"
        return response

    @admin.display(description="Private media for review")
    def private_media_preview(self, post):
        if not post or not post.pk:
            return "No media"
        if post.moderation_image:
            url = reverse("admin:community_post_private_preview", args=[post.pk, "image"])
            return format_html('<a href="{}">Download quarantined image for review</a>', url)
        if post.moderation_video:
            url = reverse("admin:community_post_private_preview", args=[post.pk, "video"])
            return format_html('<a href="{}">Download quarantined video for review</a>', url)
        return "No private media"

    @admin.action(description="Retry automatic AI review of selected posts")
    def retry_automatic_review(self, request, queryset):
        count = queryset.filter(moderation_status=Post.ModerationStatus.PENDING).update(
            moderation_reason=QUEUED, moderation_revision=uuid.uuid4(),
            moderated_at=None, moderation_score=None)
        self.message_user(request, f"{count} pending post(s) queued.")

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(
            active_report_count=Count("reports", filter=Q(reports__revision=F("moderation_revision")))
        )

    @admin.display(description="Current reports", ordering="active_report_count")
    def current_report_count(self, obj):
        return obj.active_report_count

    def save_model(self, request, obj, form, change):
        if change and form.changed_data:
            obj.moderation_status = Post.ModerationStatus.PENDING
            obj.moderation_score = None
            obj.moderation_reason = "Edited in admin; review again."
            obj.moderated_at = None
            obj.moderation_revision = uuid.uuid4()
        super().save_model(request, obj, form, change)

    @admin.action(description="Publish selected posts after manual review")
    def approve_posts(self, request, queryset):
        count = 0
        for pk in queryset.values_list("pk", flat=True):
            try:
                approve_manually(pk)
                count += 1
            except Exception:
                self.message_user(request, f"Post {pk} could not be published. Check media storage.",
                                  level=messages.ERROR)
        self.message_user(request, f"{count} post(s) published.")

    @admin.action(description="Reject selected posts")
    def reject_posts(self, request, queryset):
        count = queryset.update(moderation_status=Post.ModerationStatus.REJECTED,
                                moderation_reason="Rejected by admin.",
                                moderated_at=timezone.now())
        self.message_user(request, f"{count} post(s) rejected.")

    @admin.action(description="Hide selected posts for manual review")
    def return_to_review(self, request, queryset):
        count = queryset.update(moderation_status=Post.ModerationStatus.PENDING,
                                moderation_reason="Sent for manual review.",
                                moderation_revision=uuid.uuid4(),
                                moderated_at=None)
        self.message_user(request, f"{count} post(s) awaiting review.")

@admin.register(PostReaction)
class PostReactionAdmin(admin.ModelAdmin):
    list_display = ("id", "post", "user", "reaction_type", "created_at")
    list_filter = ("reaction_type", "created_at")
    search_fields = ("user__email", "post__title", "post__text")

@admin.register(PostComment)
class PostCommentAdmin(admin.ModelAdmin):
    list_display = ("id", "post", "author", "short_text", "created_at")
    search_fields = ("text", "author__email", "post__title")

    def short_text(self, obj):
        return obj.text[:50]
    short_text.short_description = "Comment"

@admin.register(SavedPost)
class SavedPostAdmin(admin.ModelAdmin):
    list_display = ("id", "post", "user", "created_at")
    search_fields = ("user__email", "post__title")

@admin.register(PostView)
class PostViewAdmin(admin.ModelAdmin):
    list_display = ("id", "post", "user", "session_key", "created_at")
    search_fields = ("user__email", "session_key", "post__title")

@admin.register(SharedPost)
class SharedPostAdmin(admin.ModelAdmin):
    list_display = ("id", "original_post", "shared_by", "short_message", "created_at")
    search_fields = ("shared_by__email", "message", "original_post__title")

    def short_message(self, obj):
        return obj.message[:50]
    short_message.short_description = "Message"

@admin.register(FoodListing)
class FoodListingAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "owner", "quantity_kg", "location", "status", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ("title", "description", "owner__email", "location")

@admin.register(Invitation)
class InvitationAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "sender", "receiver", "meet_type", "status", "scheduled_for")
    list_filter = ("meet_type", "status", "scheduled_for")
    search_fields = ("title", "sender__email", "receiver__email", "location")


@admin.register(PostReport)
class PostReportAdmin(admin.ModelAdmin):
    list_display = ("id", "post", "reporter", "reason", "created_at")
    list_filter = ("reason", "created_at")
    search_fields = ("post__title", "reporter__email", "details")
    readonly_fields = ("post", "reporter", "revision", "reason", "details", "created_at")

    def has_add_permission(self, request):
        return False
