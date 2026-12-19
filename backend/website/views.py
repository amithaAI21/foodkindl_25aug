from rest_framework.decorators import (
    api_view,
    permission_classes,
    authentication_classes,
)

from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from django.db.models import Q

from .models import (
    HomepageVideo,
    LearnShareContent,
)

from .serializers import (
    HomepageVideoSerializer,
    LearnShareContentSerializer,
)


# ============================================================
# HOMEPAGE VIDEO - FOOD WALK
# ============================================================

@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def homepage_video(request):

    video = (
        HomepageVideo.objects
        .filter(is_active=True)
        .exclude(video_url="")
        .order_by("-updated_at", "-pk")
        .first()
    )

    return Response(
        {
            "video": (
                HomepageVideoSerializer(video).data
                if video else None
            )
        },
        headers={
            "Cache-Control": "no-store"
        },
    )


# ============================================================
# LEARN & SHARE - PUBLIC CONTENT
# ============================================================

@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def learn_share_content(request):

    content = (
        LearnShareContent.objects
        .filter(is_active=True)
        .filter(
            (
                Q(content_type="video")
                & ~Q(video_url="")
            )
            |
            (
                Q(content_type="image")
                & ~Q(image_url="")
            )
        )
        .order_by("display_order")[:3]
    )

    serializer = LearnShareContentSerializer(
        content,
        many=True,
    )

    return Response(
        {
            "content": serializer.data
        },
        headers={
            "Cache-Control": "no-store"
        },
    )