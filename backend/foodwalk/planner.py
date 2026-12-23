"""Additional views for the Food Walk dashboard. No model changes."""

import math
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import requests
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
    throttle_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.throttling import AnonRateThrottle
from django.urls import path
from .views import (
    api_key,
    google_get,
    google_post,
    geocode,
    haversine,
    decode_polyline,
    route_position,
    estimate_cost,
    restaurant_place_details,
)
from .journey_views import coordinates, response, MODES, journey_stops


class SearchLimit(AnonRateThrottle):
    rate = "12/min"
    scope = "walk_find"


class RouteLimit(AnonRateThrottle):
    rate = "20/min"
    scope = "walk_plan"


class PhotoLimit(AnonRateThrottle):
    rate = "60/min"
    scope = "walk_photo"


def endpoint(limit):
    def decorate(fn):
        @api_view(["POST"])
        @authentication_classes([])
        @permission_classes([AllowAny])
        @throttle_classes([limit])
        def view(request):
            if not isinstance(request.data, dict):
                return response({"error": "Expected an object."}, 400)
            if not api_key():
                return response(
                    {"error": "Configure GOOGLE_MAPS_API_KEY on Django."}, 503
                )
            try:
                payload = fn(request.data)
                return response(payload, 422 if "error" in payload else 200)
            except requests.Timeout:
                return response({"error": "Map service timed out. Please retry."}, 504)
            except requests.RequestException:
                return response(
                    {"error": "Map service unavailable. Retry shortly."}, 502
                )
            except (
                ValueError,
                TypeError,
                KeyError,
                OverflowError,
                IndexError,
                AttributeError,
            ):
                return response(
                    {"error": "Check your locations, travel mode and search options."},
                    400,
                )

        return view

    return decorate


def point(v):
    if isinstance(v, str) and 0 < len(v.strip()) <= 180:
        return geocode(v.strip())
    result = coordinates(v)
    for key in ("name", "place_id"):
        if isinstance(v.get(key), str) and len(v[key]) <= 300:
            result[key] = v[key]
    return result


def pair(p):
    return (p["latitude"], p["longitude"])


def waypoint(p):
    return {"location": {"latLng": coordinates(p)}}


@endpoint(RouteLimit)
def plan(d):
    mode = MODES[d["travel_mode"]]
    stops = d.get("stops", [])
    if not isinstance(stops, list) or len(stops) > 4:
        raise ValueError
    via = [waypoint(p) for p in stops]
    start = point(d["start"])
    end = point(d["end"]) if d.get("end") else start
    if not stops and pair(start) == pair(end):
        return dict(start=start, end=end, legs=[0], line=[], km=0, minutes=0)
    data = dict(
        origin=waypoint(start),
        destination=waypoint(end),
        travelMode=mode,
        intermediates=via,
        languageCode="en-IN",
    )
    if mode == "DRIVE":
        data["routingPreference"] = "TRAFFIC_AWARE"
        if d.get("departure"):
            depart = datetime.fromisoformat(d["departure"].replace("Z", "+00:00"))
            if depart.utcoffset() is None:
                raise ValueError
            if depart > datetime.now(timezone.utc):
                data["departureTime"] = (
                    depart.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
                )
    result = google_post(
        "https://routes.googleapis.com/directions/v2:computeRoutes",
        data,
        "routes.distanceMeters,routes.duration,routes.legs.duration,routes.polyline.encodedPolyline",
    )
    if not result.get("routes"):
        return {"error": "No route found. Try another travel mode."}
    r = result["routes"][0]
    legs = [float(x.get("duration", "0s").removesuffix("s")) / 60 for x in r["legs"]]
    if len(legs) != len(stops) + 1 or any(not math.isfinite(t) or t < 0 for t in legs):
        raise requests.RequestException
    return dict(
        start=start,
        end=end,
        legs=legs,
        minutes=math.ceil(sum(legs)),
        km=round(r.get("distanceMeters", 0) / 1000, 2),
        line=decode_polyline(r["polyline"]["encodedPolyline"]),
    )


def query(term, center, radius, opened):
    try:
        payload = dict(
            textQuery=term,
            languageCode="en",
            regionCode="IN",
            pageSize=20,
            locationBias={
                "circle": {"center": coordinates(center), "radius": radius * 1000}
            },
        )
        if opened:
            payload["openNow"] = True
        return google_post(
            "https://places.googleapis.com/v1/places:searchText",
            payload,
            "places.id,places.displayName,places.location,places.types,places.primaryType,"
            "places.businessStatus,places.rating,places.userRatingCount,places.priceLevel,"
            "places.currentOpeningHours,places.formattedAddress,places.photos,places.attributions,"
            "places.servesVegetarianFood,places.googleMapsUri",
        ).get("places", [])
    except (requests.RequestException, ValueError):
        return None


@endpoint(SearchLimit)
def find(d):
    radius = int(d.get("radius", 3))
    term = d.get("term", "").strip()
    path_points = d.get("line", [])
    if (
        radius not in (1, 2, 3, 5, 10)
        or len(term) > 120
        or not isinstance(path_points, list)
        or len(path_points) > 300
    ):
        raise ValueError
    line = []
    for lng, lat in path_points:
        p = coordinates(dict(latitude=lat, longitude=lng))
        line.append([p["longitude"], p["latitude"]])
    prefix = {"all": "", "veg": "vegetarian ", "non-veg": "non vegetarian "}[
        d.get("diet", "all")
    ]
    center = point(d["center"])
    terms = [prefix + (term or "restaurants and cafes")]
    if term:
        terms.append(
            prefix + term + (" rolls" if term.lower() == "shawarma" else " restaurants")
        )
    with ThreadPoolExecutor(max_workers=2) as pool:
        batches = list(
            pool.map(lambda t: query(t, center, radius, d.get("open") is True), terms)
        )
    if all(b is None for b in batches):
        raise requests.RequestException
    found = {}
    for batch in batches:
        for r in batch or []:
            if not isinstance(r, dict):
                continue
            pid = r.get("id")
            if (
                not pid
                or pid in found
                or not r.get("location")
                or r.get("businessStatus", "").startswith("CLOSED")
            ):
                continue
            types = r.get("types", []) + [r.get("primaryType") or ""]
            if not any(
                t.endswith(
                    (
                        "restaurant",
                        "cafe",
                        "bakery",
                        "coffee_shop",
                        "food",
                        "meal_takeaway",
                        "bar",
                        "ice_cream_shop",
                        "food_court",
                        "tea_house",
                        "sandwich_shop",
                        "dessert_shop",
                    )
                )
                for t in types
            ):
                continue
            if d.get("diet") == "veg" and r.get("servesVegetarianFood") is False:
                continue
            try:
                pos = coordinates(r["location"])
                name = r["displayName"]["text"]
            except (KeyError, ValueError, TypeError, OverflowError):
                continue
            if not name:
                continue
            distance = haversine(pair(center), pair(pos))
            if distance > radius:
                continue
            progress, offset = (
                route_position(pair(pos), line) if len(line) > 1 else (0, 0)
            )
            if offset > 2:
                continue
            hours = r.get("currentOpeningHours") or {}
            if d.get("open") and hours.get("openNow") is not True:
                continue
            photo = (r.get("photos") or [{}])[0]
            cost = (
                estimate_cost(r)
                if r.get("priceLevel")
                in (
                    "PRICE_LEVEL_INEXPENSIVE",
                    "PRICE_LEVEL_MODERATE",
                    "PRICE_LEVEL_EXPENSIVE",
                    "PRICE_LEVEL_VERY_EXPENSIVE",
                )
                else None
            )
            found[pid] = dict(
                id="google-" + pid,
                place_id=pid,
                veg=r.get("servesVegetarianFood"),
                name=name,
                **pos,
                km=round(distance, 3),
                offset=round(offset, 2),
                progress=progress,
                rating=r.get("rating"),
                count=r.get("userRatingCount"),
                kind=(
                    "Cafe"
                    if any(t in types for t in ("cafe", "coffee_shop", "tea_house"))
                    else "Bakery" if "bakery" in types else "Restaurant"
                ),
                cost=cost,
                opened=hours.get("openNow"),
                periods=hours.get("periods"),
                address=r.get("formattedAddress"),
                url=r.get("googleMapsUri"),
                photo=photo.get("name"),
                authors=photo.get("authorAttributions", []),
                credits=r.get("attributions", [])
            )
    return dict(
        center=center,
        places=sorted(
            found.values(),
            key=lambda x: (term.casefold() not in x["name"].casefold(), x["km"]),
        ),
        partial=None in batches,
    )


@endpoint(PhotoLimit)
def photo(d):
    name = d["name"]
    if not re.fullmatch(r"places/[\w-]{1,250}/photos/[\w-]{1,2000}", name, re.ASCII):
        raise ValueError
    return {
        "url": google_get(
            "https://places.googleapis.com/v1/" + name + "/media",
            {"maxWidthPx": 480, "skipHttpRedirect": "true"},
        )["photoUri"]
    }


urlpatterns = [
    path("find/", find),
    path("plan/", plan),
    path("photo/", photo),
    path("details/", restaurant_place_details),
    path("restore/", journey_stops),
]
