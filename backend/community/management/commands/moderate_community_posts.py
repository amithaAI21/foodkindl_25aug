import time
from django.core.management.base import BaseCommand
from django.db import close_old_connections
from community.models import Post
from community.ai_moderation import QUEUED, WORKING, moderate_post

class Command(BaseCommand):
    help = "Process queued FoodKindl posts. Run continuously with --watch."
    def add_arguments(self, parser):
        parser.add_argument("--watch", action="store_true")
        parser.add_argument("--interval", type=int, default=3)

    def handle(self, *args, **options):
        self.stdout.write("FoodKindl moderation worker started.")
        interval = max(1, options["interval"])
        try:
            while True:
                close_old_connections()
                job = Post.objects.filter(
                    moderation_status=Post.ModerationStatus.PENDING,
                    moderation_reason=QUEUED,
                ).order_by("created_at").first()
                if job is None:
                    if not options["watch"]:
                        break
                    time.sleep(interval)
                    continue
                claimed = Post.objects.filter(pk=job.pk,
                    moderation_revision=job.moderation_revision,
                    moderation_status=Post.ModerationStatus.PENDING,
                    moderation_reason=QUEUED).update(moderation_reason=WORKING)
                if claimed:
                    self.stdout.write(f"Reviewing post {job.pk}")
                    try:
                        moderate_post(job)
                    except Exception as exc:
                        self.stderr.write(f"Post {job.pk}: {type(exc).__name__}; use admin retry.")
                    job.refresh_from_db()
                    self.stdout.write(f"Post {job.pk}: {job.moderation_status} – {job.moderation_reason}")
        except KeyboardInterrupt:
            self.stdout.write("Worker stopped.")
