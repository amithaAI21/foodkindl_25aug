from django.urls import path

from .views import (
    homepage_video,
    learn_share_content,
)

urlpatterns = [
    path(
        "homepage-video/",
        homepage_video,
        name="homepage-video",
    ),
    path(
        "learn-share/",
        learn_share_content,
        name="learn-share",
    ),
]