from django.urls import path,include
from . import views
from . import journey_views

urlpatterns = [
    path("locations/autocomplete/", views.location_suggestions, name="location-autocomplete"),
    path("location-suggestions/", views.location_suggestions, name="location-suggestions"),
    path("build-food-walk/", views.build_food_walk, name="build-food-walk"),
    path("restaurant-details/", views.restaurant_place_details, name="restaurant-place-details"),
    path("nearby-restaurants/", views.nearby_restaurants, name="foodwalk-nearby-restaurants"),
    path("navigation-route/", views.navigation_route, name="foodwalk-navigation-route"),
    path("planner/", include("foodwalk.planner")),
]
