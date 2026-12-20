from datetime import timedelta

from django.apps import apps
from django.contrib.auth import get_user_model
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.throttling import AnonRateThrottle

from .models import MemberActivity


class InvestorStatsThrottle(AnonRateThrottle):
    rate = "60/min"


class InvestorStatsView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [InvestorStatsThrottle]

    def get(self, request):

        User = get_user_model()
        Restaurant = apps.get_model(
            "invites", "Restaurant"
        )

        now = timezone.now()
        thirty_days_ago = now - timedelta(days=30)

        members = User.objects.filter(
            profile__account_type="member",
            is_active=True,
            is_staff=False,
            is_superuser=False,
        )

        registered_members = members.count()

        registered_restaurants = (
            Restaurant.objects.filter(
                is_foodkindl_partner=True,
                owner__isnull=False,
                is_active=True,
            ).count()
        )

        monthly_active_users = (
            MemberActivity.objects.filter(
                user__in=members,
                last_active__gte=thirty_days_ago,
            ).count()
        )

        return Response({
            "registered_members": registered_members,
            "registered_restaurants": registered_restaurants,
            "monthly_active_users": monthly_active_users,
            "updated_at": now.isoformat(),
        })


class TrackActivityView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        profile = getattr(request.user, "profile", None)

        if profile and profile.account_type == "member":

            MemberActivity.objects.update_or_create(
                user=request.user,
                defaults={
                    "last_active": timezone.now()
                },
            )

        return Response({"success": True})