from django.urls import path

from .views import (
    InvestorStatsView,
    TrackActivityView,
)

urlpatterns = [
    path(
        "stats/",
        InvestorStatsView.as_view(),
        name="investor-stats",
    ),
    path(
        "activity/",
        TrackActivityView.as_view(),
        name="investor-activity",
    ),
]