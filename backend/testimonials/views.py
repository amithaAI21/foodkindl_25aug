
from django.db.models import Avg, Count

from rest_framework import status
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import FeatureExperience, Testimonial
from .serializers import TestimonialSerializer


VALID_FEATURES = {
    "cook_together",
    "dine_out",
    "food_walk",
    "ai_kitchen",
}


def public_reviews():
    return (
        Testimonial.objects
        .select_related("user")
        .filter(user__is_active=True)
    )


# ============================================================
# PAGINATION
# ============================================================

class TestimonialPagination(PageNumberPagination):

    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50


# ============================================================
# LANDING PAGE — LATEST 10 REVIEWS
# ============================================================

class PublicTestimonialsView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        testimonials = public_reviews().order_by(
            "-created_at",
            "-id",
        )[:10]

        return Response(
            TestimonialSerializer(
                testimonials,
                many=True,
            ).data
        )


# ============================================================
# COMMUNITY REVIEW STATISTICS
# ============================================================

class TestimonialStatsView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        queryset = public_reviews()

        stats = queryset.aggregate(
            total=Count("id"),
            average=Avg("rating"),
        )

        total = stats["total"] or 0

        rating_counts = {
            str(number): 0
            for number in range(1, 6)
        }

        distribution = (
            queryset
            .values("rating")
            .annotate(count=Count("id"))
        )

        for item in distribution:
            rating_counts[str(item["rating"])] = (
                item["count"]
            )

        percentages = {
            rating: round(count * 100 / total, 1)
            if total else 0
            for rating, count in rating_counts.items()
        }

        return Response({
            "total_reviews": total,
            "average_rating": round(
                float(stats["average"] or 0),
                1,
            ),
            "rating_counts": rating_counts,
            "rating_percentages": percentages,
        })


# ============================================================
# ALL REVIEWS — PAGINATION AND FILTERS
# ============================================================

class AllTestimonialsView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        queryset = public_reviews()

        feature = request.query_params.get(
            "feature",
            "all",
        )

        rating = request.query_params.get(
            "rating",
            "all",
        )

        sort = request.query_params.get(
            "sort",
            "latest",
        )

        if feature != "all":

            if feature not in VALID_FEATURES:
                return Response(
                    {"detail": "Invalid feature."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            queryset = queryset.filter(
                feature=feature
            )

        if rating != "all":

            if rating not in {"1", "2", "3", "4", "5"}:
                return Response(
                    {"detail": "Invalid rating."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            queryset = queryset.filter(
                rating=int(rating)
            )

        if sort == "highest":

            queryset = queryset.order_by(
                "-rating",
                "-created_at",
                "-id",
            )

        elif sort == "lowest":

            queryset = queryset.order_by(
                "rating",
                "-created_at",
                "-id",
            )

        else:

            queryset = queryset.order_by(
                "-created_at",
                "-id",
            )

        paginator = TestimonialPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = TestimonialSerializer(
            page,
            many=True,
        )

        return paginator.get_paginated_response(
            serializer.data
        )


# ============================================================
# SUBMIT OR UPDATE REVIEW
# ============================================================

class SubmitTestimonialView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = TestimonialSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        feature = serializer.validated_data["feature"]

        eligible = FeatureExperience.objects.filter(
            user=request.user,
            feature=feature,
        ).exists()

        if not eligible:

            return Response(
                {
                    "detail": (
                        "Please experience this feature "
                        "before submitting a review."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        testimonial, created = (
            Testimonial.objects.update_or_create(
                user=request.user,
                feature=feature,
                defaults={
                    "rating": serializer.validated_data[
                        "rating"
                    ],
                    "comment": serializer.validated_data[
                        "comment"
                    ],
                },
            )
        )

        return Response(
            TestimonialSerializer(testimonial).data,
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            ),
        )


# ============================================================
# DELETE OWN REVIEW
# ============================================================

class MyTestimonialView(APIView):

    permission_classes = [IsAuthenticated]

    def delete(self, request, feature):

        Testimonial.objects.filter(
            user=request.user,
            feature=feature,
        ).delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )


# ============================================================
# CHECK ELIGIBILITY
# ============================================================

class TestimonialEligibilityView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        features = (
            FeatureExperience.objects
            .filter(user=request.user)
            .values_list("feature", flat=True)
        )

        return Response({
            "completed_features": list(features)
        })

class RandomTestimonialView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        reviews = Testimonial.objects.select_related(
            "user"
        ).filter(
            user__is_active=True
        )

        exclude_id = request.query_params.get("exclude")

        if exclude_id and exclude_id.isdigit():
            remaining = reviews.exclude(id=int(exclude_id))

            if remaining.exists():
                reviews = remaining

        review = reviews.order_by("?").first()

        if review is None:
            return Response(None)

        return Response(
            TestimonialSerializer(review).data
        )