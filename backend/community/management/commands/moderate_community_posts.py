
import time

from django.core.management.base import BaseCommand
from django.db import close_old_connections

from community.models import Post

from community.ai_moderation import (
    QUEUED,
    WORKING,
    PENDING,
    RETRY_REASON,
    TemporaryModerationError,
    moderate_post,
    finish_review,
)


MAX_ATTEMPTS = 3


class Command(BaseCommand):

    help = "Process queued FoodKindl posts."

    def add_arguments(self, parser):

        parser.add_argument(
            "--watch",
            action="store_true",
        )

        parser.add_argument(
            "--interval",
            type=int,
            default=3,
        )

    def handle(self, *args, **options):

        self.stdout.write(
            self.style.SUCCESS(
                "FoodKindl moderation worker started."
            )
        )

        interval = max(
            1, options["interval"]
        )

        try:

            while True:

                close_old_connections()

                job = Post.objects.filter(
                    moderation_status=PENDING,
                    moderation_reason=QUEUED,
                ).order_by("created_at").first()

                if job is None:

                    if not options["watch"]:
                        break

                    time.sleep(interval)
                    continue

                claimed = Post.objects.filter(
                    pk=job.pk,
                    moderation_revision=job.moderation_revision,
                    moderation_status=PENDING,
                    moderation_reason=QUEUED,
                ).update(
                    moderation_reason=WORKING
                )

                if not claimed:
                    continue

                self.stdout.write(
                    f"Reviewing post {job.pk} "
                    f"({job.post_type})"
                )

                for attempt in range(
                    1, MAX_ATTEMPTS + 1
                ):

                    # Ensure the claimed post has not been
                    # edited or manually reviewed meanwhile.
                    still_claimed = Post.objects.filter(
                        pk=job.pk,
                        moderation_revision=job.moderation_revision,
                        moderation_status=PENDING,
                        moderation_reason=WORKING,
                    ).exists()

                    if not still_claimed:
                        break

                    try:

                        moderate_post(
                            job,
                            retry_temporary=True,
                        )

                        break

                    except TemporaryModerationError:

                        if attempt == MAX_ATTEMPTS:

                            finish_review(
                                job,
                                PENDING,
                                None,
                                RETRY_REASON,
                            )

                            self.stderr.write(
                                f"Post {job.pk}: "
                                "Retry limit reached."
                            )

                            break

                        delay = 5 * (2 ** (attempt - 1))

                        self.stdout.write(
                            f"Post {job.pk}: temporary "
                            f"failure. Retrying in "
                            f"{delay} seconds."
                        )

                        time.sleep(delay)

                    except Exception as exc:

                        self.stderr.write(
                            f"Post {job.pk}: "
                            f"{type(exc).__name__}; "
                            "use admin retry."
                        )

                        break

                job.refresh_from_db()

                message = (
                    f"Post {job.pk}: "
                    f"{job.moderation_status} - "
                    f"{job.moderation_reason}"
                )

                if job.moderation_status == "published":

                    self.stdout.write(
                        self.style.SUCCESS(message)
                    )

                else:

                    self.stdout.write(
                        self.style.WARNING(message)
                    )

        except KeyboardInterrupt:

            self.stdout.write(
                "Worker stopped."
            )
