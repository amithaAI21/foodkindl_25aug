"""Public, rate-limited, stateless Food Walk journey endpoints."""
import logging
import math
import re
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote

import requests
from rest_framework.decorators import (
    api_view, authentication_classes, permission_classes, throttle_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from .models import Restaurant
from .views import api_key, google_get, google_post, decode_polyline

logger = logging.getLogger(__name__)

class JourneyRouteThrottle(AnonRateThrottle):
    scope = "foodwalk_journey_route"
    rate = "20/min"

class JourneyPlacesThrottle(AnonRateThrottle):
    scope = "foodwalk_journey_places"
    rate = "8/min"

MODES = {"walking": "WALK", "bike": "TWO_WHEELER", "car": "DRIVE"}
ID_PATTERN = re.compile(r"^(google-[\w-]{1,250}|foodkindl-\d{1,18})$", re.ASCII)

def coordinates(value):
    if not isinstance(value, dict):
        raise ValueError("Invalid coordinates.")
    if isinstance(value.get("latitude"), bool) or isinstance(value.get("longitude"), bool):
        raise ValueError("Invalid coordinates.")
    lat, lng = float(value["latitude"]), float(value["longitude"])
    if not (math.isfinite(lat) and math.isfinite(lng) and -90 <= lat <= 90 and -180 <= lng <= 180):
        raise ValueError("Invalid coordinates.")
    return {"latitude": lat, "longitude": lng}

def response(data, status=200):
    return Response(data, status=status, headers={"Cache-Control": "no-store"})

@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([JourneyRouteThrottle])
def journey_route(request):
    if not isinstance(request.data, dict):
        return response({"error": "Expected a JSON object."}, 400)
    try:
        origin = coordinates(request.data.get("origin"))
        destination = coordinates(request.data.get("destination"))
        mode = MODES[request.data.get("travel_mode", "walking")]
    except (ValueError, TypeError, KeyError, OverflowError):
        return response({"error": "Provide valid origin, destination and travel mode."}, 400)
    if not api_key():
        return response({"error": "Google Routes is not configured."}, 503)
    if origin == destination:
        return response({"route": {"type": "LineString", "coordinates": []},
                         "distance_m": 0, "duration_seconds": 0, "steps": []})
    try:
        result = google_post(
            "https://routes.googleapis.com/directions/v2:computeRoutes",
            {"origin": {"location": {"latLng": origin}},
             "destination": {"location": {"latLng": destination}},
             "travelMode": mode, "polylineQuality": "HIGH_QUALITY",
             "languageCode": "en-IN", "units": "METRIC"},
            "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,"
            "routes.legs.steps.distanceMeters,routes.legs.steps.navigationInstruction.instructions",
        )
        routes = result.get("routes") or []
        if not routes:
            return response({"error": "No route found for this travel mode."}, 422)
        route = routes[0]
        steps = [
            {"instruction": step.get("navigationInstruction", {}).get("instructions", ""),
             "distance_m": step.get("distanceMeters", 0)}
            for leg in route.get("legs", []) for step in leg.get("steps", [])
            if step.get("navigationInstruction", {}).get("instructions")
        ]
        return response({
            "route": {"type": "LineString", "coordinates": decode_polyline(route["polyline"]["encodedPolyline"])},
            "distance_m": route.get("distanceMeters", 0),
            "duration_seconds": float(str(route.get("duration", "0s")).removesuffix("s")),
            "steps": steps,
        })
    except (requests.RequestException, ValueError, KeyError, IndexError, TypeError):
        # Do not log raw request bodies, coordinates, or API URLs containing keys.
        logger.warning("Food Walk journey route lookup failed")
        return response({"error": "Unable to calculate this leg. Retry or open Google Maps."}, 502)

def fetch_place(stop_id, details=False):
    if stop_id.startswith("foodkindl-"):
        r = Restaurant.objects.filter(pk=stop_id.removeprefix("foodkindl-")).first()
        if not r or r.latitude is None or r.longitude is None:
            return None
        return {"id": stop_id, "name": r.name, "latitude": float(r.latitude),
                "longitude": float(r.longitude), "cuisine": r.cuisine or "", "category": "Restaurant"}
    place_id = stop_id.removeprefix("google-")
    # Request current details; do not cache Google business names, contacts or reviews.
    fields = "id,displayName,location"
    if details:
        fields += (",formattedAddress,primaryTypeDisplayName,rating,userRatingCount,"
                   "nationalPhoneNumber,internationalPhoneNumber,websiteUri,"
                   "googleMapsUri,currentOpeningHours,servesVegetarianFood")
    result = google_get(
        "https://places.googleapis.com/v1/places/" + quote(place_id, safe=""),
        {"fields": fields, "languageCode": "en"},
    )
    location = result.get("location") or {}
    return {"id": stop_id, "place_id": place_id,
            "name": (result.get("displayName") or {}).get("text", "Food stop"),
            **coordinates(location),
            "address": result.get("formattedAddress"),
            "category": (result.get("primaryTypeDisplayName") or {}).get("text"),
            "rating": result.get("rating"), "rating_count": result.get("userRatingCount"),
            "phone": result.get("internationalPhoneNumber") or result.get("nationalPhoneNumber"),
            "website": result.get("websiteUri"), "google_maps_url": result.get("googleMapsUri"),
            "open_now": (result.get("currentOpeningHours") or {}).get("openNow"),
            "serves_vegetarian_food": result.get("servesVegetarianFood")}

@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([JourneyPlacesThrottle])
def journey_stops(request):
    ids = request.data.get("ids") if isinstance(request.data, dict) else None
    if not isinstance(ids, list) or not 1 <= len(ids) <= 4 or any(
        not isinstance(i, str) or not ID_PATTERN.fullmatch(i) for i in ids
    ) or len(set(ids)) != len(ids):
        return response({"error": "Provide one to four valid, unique stop IDs."}, 400)
    if any(i.startswith("google-") for i in ids) and not api_key():
        return response({"error": "Google Places is not configured."}, 503)
    try:
        details = request.data.get("details") is True
        if details and len(ids) != 1:
            return response({"error": "Request detailed information for one stop at a time."}, 400)
        # DB access for local restaurants stays in the request thread.
        google_ids = [i for i in ids if i.startswith("google-")]
        places_by_id = {i: fetch_place(i, details) for i in ids if i not in google_ids}
        if google_ids:
            with ThreadPoolExecutor(max_workers=4) as pool:
                for i, item in zip(google_ids, pool.map(lambda i: fetch_place(i, details), google_ids)):
                    places_by_id[i] = item
        places = [places_by_id[i] for i in ids]
        if any(p is None for p in places):
            return response({"error": "A food stop is no longer available. Please plan a new walk."}, 404)
        return response({"places": places})
    except (requests.RequestException, ValueError, TypeError, KeyError):
        logger.warning("Food Walk journey place lookup failed")
        return response({"error": "Unable to load food stops. Please retry."}, 502)
