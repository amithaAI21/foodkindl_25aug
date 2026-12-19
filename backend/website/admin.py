import requests

from django import forms
from django.conf import settings
from django.contrib import admin

from .models import (
    Feedback,
    HomepageVideo,
    WaitlistEntry,
    LearnShareContent,
)


# ============================================================
# MEDIA CONFIGURATION
# ============================================================

MAX_VIDEO_SIZE = 4 * 1024 * 1024
MAX_IMAGE_SIZE = 4 * 1024 * 1024

ALLOWED_VIDEO_TYPES = {
    "video/mp4",
    "video/webm",
    "video/quicktime",
}

ALLOWED_IMAGE_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}


# ============================================================
# COMMON FILE VALIDATION
# ============================================================

def validate_media_file(media_file, media_type):

    content_type = (
        getattr(media_file, "content_type", "")
        or ""
    ).lower()

    if media_type == "video":

        allowed_types = ALLOWED_VIDEO_TYPES
        max_size = MAX_VIDEO_SIZE

    else:

        allowed_types = ALLOWED_IMAGE_TYPES
        max_size = MAX_IMAGE_SIZE

    if content_type not in allowed_types:

        raise forms.ValidationError(
            f"Invalid {media_type} file format."
        )

    if media_file.size == 0:

        raise forms.ValidationError(
            "The selected file is empty."
        )

    if media_file.size > max_size:

        raise forms.ValidationError(
            f"The {media_type} must be 4 MB or smaller."
        )

    return content_type


# ============================================================
# COMMON NETLIFY UPLOAD FUNCTION
# ============================================================

def upload_to_netlify(
    media_file,
    media_type,
    upload_url,
    multipart=True,
):

    content_type = validate_media_file(
        media_file,
        media_type,
    )

    upload_secret = getattr(
        settings,
        "NETLIFY_VIDEO_UPLOAD_SECRET",
        "",
    )

    if not upload_url:

        raise forms.ValidationError(
            "Netlify upload URL is not configured."
        )

    if not upload_secret:

        raise forms.ValidationError(
            "NETLIFY_VIDEO_UPLOAD_SECRET is missing."
        )

    headers = {
        "X-FoodKindl-Upload-Secret": upload_secret,
        "Accept": "application/json",
    }

    media_file.seek(0)

    try:

        if multipart:

            response = requests.post(
                upload_url,
                files={
                    "file": (
                        media_file.name,
                        media_file,
                        content_type,
                    )
                },
                headers=headers,
                timeout=(15, 180),
                allow_redirects=False,
            )

        else:

            headers.update({
                "Content-Type": content_type,
                "X-File-Name": media_file.name,
            })

            media_file.seek(0)
            file_data = media_file.read()
            headers["Content-Length"] = str(len(file_data))
            headers["Connection"] = "close"

            response = requests.post(
                upload_url,
                data=file_data,
                headers=headers,
                timeout=(15, 180),
                allow_redirects=False,
            )

    except requests.exceptions.SSLError as exc:

        print("NETLIFY SSL ERROR:", repr(exc), flush=True)

        raise forms.ValidationError(
            "SSL connection to Netlify failed. "
            "Check the Render logs for details."
        ) from exc

    except requests.exceptions.ConnectTimeout:

        raise forms.ValidationError(
            "Connection to Netlify timed out."
        )

    except requests.exceptions.ReadTimeout:

        raise forms.ValidationError(
            "Netlify took too long to process the upload."
        )

    except requests.exceptions.ConnectionError as exc:
        print("NETLIFY CONNECTION ERROR:", repr(exc))

        raise forms.ValidationError(
            f"Netlify connection failed: {type(exc).__name__}. "
            "Check the Django terminal for details."
        )

    except requests.RequestException as exc:

        raise forms.ValidationError(
            f"Netlify upload failed: {exc}"
        )

    # --------------------------------------------------------
    # HANDLE NETLIFY RESPONSE
    # --------------------------------------------------------

    if not 200 <= response.status_code < 300:

        try:

            error_data = response.json()

            error_message = (
                error_data.get("error")
                or error_data.get("detail")
                or response.text
            )

        except (ValueError, AttributeError):

            error_message = response.text

        raise forms.ValidationError(
            f"Netlify returned {response.status_code}: "
            f"{error_message[:500]}"
        )

    try:

        result = response.json()

    except ValueError:

        raise forms.ValidationError(
            "Netlify returned an invalid JSON response."
        )

    if not isinstance(result, dict):

        raise forms.ValidationError(
            "Unexpected response from Netlify."
        )

    if result.get("success") is False:

        raise forms.ValidationError(
            result.get("error")
            or "Media upload failed."
        )

    blob_key = (
        result.get("key")
        or result.get("blob_key")
        or ""
    )

    media_url = (
        result.get("url")
        or result.get("video_url")
        or result.get("image_url")
        or ""
    )

    if not blob_key or not media_url:

        raise forms.ValidationError(
            "Netlify did not return a valid "
            "media key and URL."
        )

    return blob_key, media_url


# ============================================================
# HOMEPAGE VIDEO ADMIN FORM
# FOOD WALK DEMONSTRATION VIDEO
# ============================================================

class HomepageVideoAdminForm(forms.ModelForm):

    video_file = forms.FileField(
        required=False,
        help_text=(
            "Upload MP4, WebM or MOV. "
            "Maximum file size: 4 MB."
        ),
    )

    class Meta:

        model = HomepageVideo

        fields = (
            "title",
            "video_file",
            "poster_url",
            "is_active",
        )

    def clean(self):
        cleaned_data = super().clean()

        if self.errors:
            return cleaned_data

        video_file = cleaned_data.get("video_file")

        if video_file:
            upload_url = getattr(
                settings,
                "NETLIFY_HOMEPAGE_VIDEO_UPLOAD_URL",
                "",
            )

            blob_key, video_url = upload_to_netlify(
                media_file=video_file,
                media_type="video",
                upload_url=upload_url,
                multipart=False,
            )

            self._uploaded_video_key = blob_key
            self._uploaded_video_url = video_url
            self.instance.video_blob_key = blob_key
            self.instance.video_url = video_url

        if cleaned_data.get("is_active") and not (
            self.instance.video_blob_key and self.instance.video_url
        ):
            self.add_error(
                "video_file",
                "Upload a video successfully before publishing.",
            )

        return cleaned_data

    def save(self, commit=True):
        instance = super().save(commit=False)

        if hasattr(self, "_uploaded_video_key"):
            instance.video_blob_key = self._uploaded_video_key
            instance.video_url = self._uploaded_video_url

        if commit:
            instance.save()
            self.save_m2m()

        return instance


# ============================================================
# HOMEPAGE VIDEO ADMIN
# ============================================================

@admin.register(HomepageVideo)
class HomepageVideoAdmin(admin.ModelAdmin):

    form = HomepageVideoAdminForm

    list_display = (
        "title",
        "is_active",
        "has_video_status",
        "updated_at",
    )

    list_filter = (
        "is_active",
    )

    search_fields = (
        "title",
    )

    readonly_fields = (
        "video_blob_key",
        "video_url",
        "created_at",
        "updated_at",
    )

    fieldsets = (

        (
            "Food Walk Demonstration Video",
            {
                "fields": (
                    "title",
                    "video_file",
                    "is_active",
                )
            },
        ),

        (
            "Uploaded Video",
            {
                "fields": (
                    "video_blob_key",
                    "video_url",
                    "poster_url",
                )
            },
        ),

        (
            "Dates",
            {
                "fields": (
                    "created_at",
                    "updated_at",
                )
            },
        ),

    )

    @admin.display(
        boolean=True,
        description="Video uploaded",
    )
    def has_video_status(self, obj):

        return obj.has_video


# ============================================================
# LEARN & SHARE ADMIN FORM
# ============================================================

class LearnShareContentAdminForm(forms.ModelForm):

    video_file = forms.FileField(
        required=False,
        help_text=(
            "For positions 1 and 3. "
            "Upload MP4, WebM or MOV. "
            "Maximum size: 4 MB."
        ),
    )

    image_file = forms.FileField(
        required=False,
        help_text=(
            "For position 2. "
            "Upload JPG, PNG or WebP. "
            "Maximum size: 4 MB."
        ),
    )

    class Meta:

        model = LearnShareContent

        fields = (
            "title",
            "description",
            "content_type",
            "display_order",
            "video_file",
            "image_file",
            "video_url",
            "image_url",
            "poster_url",
            "source_name",
            "source_url",
            "is_active",
        )

    def clean(self):

        cleaned_data = super().clean()

        if self.errors:
            return cleaned_data

        content_type = cleaned_data.get(
            "content_type"
        )

        display_order = cleaned_data.get(
            "display_order"
        )

        video_file = cleaned_data.get(
            "video_file"
        )

        image_file = cleaned_data.get(
            "image_file"
        )

        is_active = cleaned_data.get(
            "is_active"
        )

        # ----------------------------------------------------
        # VALIDATE DISPLAY POSITION
        # ----------------------------------------------------

        if display_order == 2:

            if content_type != "image":

                raise forms.ValidationError(
                    "Position 2 must contain an image."
                )

        elif display_order in [1, 3]:

            if content_type != "video":

                raise forms.ValidationError(
                    "Positions 1 and 3 must contain videos."
                )

        # ----------------------------------------------------
        # VALIDATE FILE SELECTION
        # ----------------------------------------------------

        if video_file and image_file:

            raise forms.ValidationError(
                "Please upload either a video or an image, "
                "not both."
            )

        if content_type == "video" and image_file:

            raise forms.ValidationError(
                "Please select a video file."
            )

        if content_type == "image" and video_file:

            raise forms.ValidationError(
                "Please select an image file."
            )

        # ----------------------------------------------------
        # CHECK ACTIVE POSITION
        # ----------------------------------------------------

        if is_active:

            existing_content = (
                LearnShareContent.objects
                .filter(
                    display_order=display_order,
                    is_active=True,
                )
                .exclude(pk=self.instance.pk)
            )

            if existing_content.exists():

                raise forms.ValidationError(
                    f"Position {display_order} already has "
                    "active content. Deactivate it first."
                )

        # ----------------------------------------------------
        # NETLIFY MEDIA UPLOAD URL
        # ----------------------------------------------------

        upload_url = getattr(
            settings,
            "NETLIFY_MEDIA_UPLOAD_URL",
            "",
        )

        # ----------------------------------------------------
        # UPLOAD VIDEO
        # ----------------------------------------------------

        if video_file:

            blob_key, video_url = upload_to_netlify(
                media_file=video_file,
                media_type="video",
                upload_url=upload_url,
                multipart=True,
            )

            cleaned_data["video_url"] = video_url

            self.instance.video_blob_key = blob_key
            self.instance.video_url = video_url

        # ----------------------------------------------------
        # UPLOAD IMAGE
        # ----------------------------------------------------

        if image_file:

            blob_key, image_url = upload_to_netlify(
                media_file=image_file,
                media_type="image",
                upload_url=upload_url,
                multipart=True,
            )

            cleaned_data["image_url"] = image_url

            self.instance.image_blob_key = blob_key
            self.instance.image_url = image_url

        # ----------------------------------------------------
        # REMOVE UNUSED MEDIA REFERENCES
        # ----------------------------------------------------

        if content_type == "video":

            cleaned_data["image_url"] = ""

            self.instance.image_url = ""
            self.instance.image_blob_key = ""

        elif content_type == "image":

            cleaned_data["video_url"] = ""

            self.instance.video_url = ""
            self.instance.video_blob_key = ""

        # ----------------------------------------------------
        # VALIDATE BEFORE PUBLISHING
        # ----------------------------------------------------

        if is_active:

            if content_type == "video":

                if not cleaned_data.get("video_url"):

                    raise forms.ValidationError(
                        "Upload a video or provide a video "
                        "URL before publishing."
                    )

            elif content_type == "image":

                if not cleaned_data.get("image_url"):

                    raise forms.ValidationError(
                        "Upload an image or provide an image "
                        "URL before publishing."
                    )

        return cleaned_data


# ============================================================
# LEARN & SHARE ADMIN
# ============================================================

@admin.register(LearnShareContent)
class LearnShareContentAdmin(admin.ModelAdmin):

    form = LearnShareContentAdminForm

    list_display = (
        "title",
        "content_type",
        "display_order",
        "is_active",
        "media_uploaded",
        "updated_at",
    )

    list_filter = (
        "content_type",
        "is_active",
        "display_order",
    )

    search_fields = (
        "title",
        "description",
        "source_name",
    )

    ordering = (
        "display_order",
        "-updated_at",
    )

    readonly_fields = (
        "video_blob_key",
        "image_blob_key",
        "created_at",
        "updated_at",
    )

    fieldsets = (

        (
            "Content Details",
            {
                "fields": (
                    "title",
                    "description",
                    "content_type",
                    "display_order",
                )
            },
        ),

        (
            "Upload Video",
            {
                "fields": (
                    "video_file",
                    "video_blob_key",
                    "video_url",
                    "poster_url",
                ),
                "description": (
                    "Use this section for positions 1 and 3."
                ),
            },
        ),

        (
            "Upload Image",
            {
                "fields": (
                    "image_file",
                    "image_blob_key",
                    "image_url",
                ),
                "description": (
                    "Use this section for position 2."
                ),
            },
        ),

        (
            "Content Attribution",
            {
                "fields": (
                    "source_name",
                    "source_url",
                )
            },
        ),

        (
            "Publishing Settings",
            {
                "fields": (
                    "is_active",
                )
            },
        ),

        (
            "Dates",
            {
                "fields": (
                    "created_at",
                    "updated_at",
                ),
                "classes": (
                    "collapse",
                ),
            },
        ),

    )

    @admin.display(
        boolean=True,
        description="Media uploaded",
    )
    def media_uploaded(self, obj):

        return obj.has_media


# ============================================================
# WAITLIST ADMIN
# ============================================================

@admin.register(WaitlistEntry)
class WaitlistEntryAdmin(admin.ModelAdmin):

    list_display = (
        "full_name",
        "email",
        "city",
        "created_at",
    )

    search_fields = (
        "full_name",
        "email",
        "city",
    )

    readonly_fields = (
        "created_at",
    )


# ============================================================
# FEEDBACK ADMIN
# ============================================================

@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):

    list_display = (
        "name",
        "feedback_type",
        "rating",
        "status",
        "created_at",
    )

    list_filter = (
        "feedback_type",
        "status",
        "rating",
    )

    search_fields = (
        "name",
        "email",
        "message",
    )

    readonly_fields = (
        "created_at",
    )