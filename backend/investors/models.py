from django.conf import settings
from django.db import models
from django.utils import timezone


class MemberActivity(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="investor_activity",
    )

    last_active = models.DateTimeField(
        default=timezone.now,
        db_index=True,
    )

    def __str__(self):
        return str(self.user_id)