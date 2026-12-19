"""Quarantine storage intentionally has no publicly usable URL."""
from pathlib import Path
from uuid import uuid4

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.core.files.storage import FileSystemStorage
from django.utils.deconstruct import deconstructible
from django.utils.functional import cached_property

@deconstructible
class PrivateModerationStorage(FileSystemStorage):
    @cached_property
    def location(self):
        value = getattr(settings, "FOODKINDL_PRIVATE_MEDIA_ROOT", None)
        if not value:
            raise ImproperlyConfigured("Set FOODKINDL_PRIVATE_MEDIA_ROOT outside public media/static.")
        root = Path(value).expanduser().resolve()
        for candidate in (settings.MEDIA_ROOT, settings.STATIC_ROOT):
            if candidate:
                public = Path(candidate).resolve()
                if root == public or public in root.parents or root in public.parents:
                    raise ImproperlyConfigured("Moderation storage must be separate from public media/static.")
        return str(root)

    def url(self, name):
        raise ValueError("Quarantined media is not publicly accessible.")

    def get_permissions_mode(self):
        return 0o600

private_storage = PrivateModerationStorage(file_permissions_mode=0o600,
                                           directory_permissions_mode=0o700)

def private_upload_to(instance, original_name):
    ext = Path(original_name).suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".mp4", ".mov", ".webm"}:
        ext = ".bin"
    return uuid4().hex + ext
