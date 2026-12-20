
from django.urls import path

from .views import (
    PublicTestimonialsView,
    AllTestimonialsView,
    TestimonialStatsView,
    SubmitTestimonialView,
    MyTestimonialView,
    TestimonialEligibilityView,
    RandomTestimonialView,
)

urlpatterns = [

    path(
        "",
        PublicTestimonialsView.as_view(),
        name="public-testimonials",
    ),

    path(
        "all/",
        AllTestimonialsView.as_view(),
        name="all-testimonials",
    ),

    path(
        "stats/",
        TestimonialStatsView.as_view(),
        name="testimonial-stats",
    ),

    path(
        "submit/",
        SubmitTestimonialView.as_view(),
        name="submit-testimonial",
    ),

    path(
        "eligibility/",
        TestimonialEligibilityView.as_view(),
        name="testimonial-eligibility",
    ),

    path(
        "mine/<str:feature>/",
        MyTestimonialView.as_view(),
        name="delete-testimonial",
    ),
    
    path(
    "random/",
    RandomTestimonialView.as_view(),
    name="random-testimonial",
),

]
