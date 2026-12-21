
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { loadGoogleMaps } from "../components/googleMaps";
import api from "../api";
import "./FoodJourney.css";
import { observeStops, projectOnRoute, metres, RETURN_RADIUS, pointOf, formatTravelTime, googleDirectionsUrl, filterAlongRoute, paginateRestaurants } from "./foodWalkLogic.mjs";
import FoodWalkVoiceAssistant from "../components/FoodWalkVoiceAssistant";

const MAX_STOPS = 4;
const EMPTY_COORDINATES = [];

const toPoint = pointOf;

const readableTime = formatTravelTime;

function decodePolyline(encoded) {
  if (!encoded || typeof encoded !== "string") return [];

  const points = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  try {
    while (index < encoded.length) {
      let result = 0;
      let shift = 0;
      let byte;

      do {
        if (index >= encoded.length) return [];
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);

      latitude += result & 1 ? ~(result >> 1) : result >> 1;

      result = 0;
      shift = 0;

      do {
        if (index >= encoded.length) return [];
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);

      longitude += result & 1 ? ~(result >> 1) : result >> 1;

      points.push({
        lat: latitude / 1e5,
        lng: longitude / 1e5,
      });
    }

    return points;
  } catch {
    return [];
  }
}

function extractRoutePoints(route) {
  const geojson =
    route?.polyline?.geoJsonLinestring?.coordinates ||
    route?.polyline?.geoJsonLineString?.coordinates ||
    route?.geoJsonLinestring?.coordinates;

  if (Array.isArray(geojson) && geojson.length) {
    return geojson
      .map((point) => ({
        lat: Number(point[1]),
        lng: Number(point[0]),
      }))
      .filter(
        (point) =>
          Number.isFinite(point.lat) &&
          Number.isFinite(point.lng)
      );
  }

  const encoded =
    route?.polyline?.encodedPolyline ||
    route?.encodedPolyline;

  return decodePolyline(encoded);
}

function plannedRoutePoints(coordinates) {
  if (!Array.isArray(coordinates)) return [];

  return coordinates
    .filter((point) => Array.isArray(point) && point.length >= 2)
    .map(([lng, lat]) => ({
      lat: Number(lat),
      lng: Number(lng),
    }))
    .filter(
      (point) =>
        Number.isFinite(point.lat) &&
        Number.isFinite(point.lng)
    );
}

function distanceMeters(a, b) {
  if (!a || !b) return Infinity;
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function bearingDegrees(from, to) {
  if (!from || !to) return null;
  const rad = Math.PI / 180;
  const lat1 = from.lat * rad;
  const lat2 = to.lat * rad;
  const dLng = (to.lng - from.lng) * rad;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function routeBearing(point, path) {
  if (!point || !Array.isArray(path) || path.length < 2) return null;
  let nearestIndex = 0;
  let nearestDistance = Infinity;
  for (let index = 0; index < path.length - 1; index += 1) {
    const distance = distanceMeters(point, path[index]);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  }
  return bearingDegrees(path[nearestIndex], path[nearestIndex + 1]);
}

function maneuverTitle(step) {
  const maneuver = String(step?.maneuver || "").toUpperCase();
  const names = {
    TURN_LEFT: "Turn left",
    TURN_RIGHT: "Turn right",
    TURN_SHARP_LEFT: "Turn sharp left",
    TURN_SHARP_RIGHT: "Turn sharp right",
    TURN_SLIGHT_LEFT: "Keep left",
    TURN_SLIGHT_RIGHT: "Keep right",
    STRAIGHT: "Continue straight",
    UTURN_LEFT: "Make a U-turn",
    UTURN_RIGHT: "Make a U-turn",
    ROUNDABOUT_LEFT: "Take the roundabout",
    ROUNDABOUT_RIGHT: "Take the roundabout",
    RAMP_LEFT: "Take the ramp on the left",
    RAMP_RIGHT: "Take the ramp on the right",
    MERGE: "Merge",
    FORK_LEFT: "Keep left at the fork",
    FORK_RIGHT: "Keep right at the fork",
  };
  if (names[maneuver]) return names[maneuver];

  const text = String(step?.text || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text || "Continue straight";
}

function distanceFromRouteMeters(point, path) {
  if (!point || !Array.isArray(path) || path.length < 2) return Infinity;
  const earth = 111320;
  const latScale = Math.cos((point.lat * Math.PI) / 180);
  let closest = Infinity;

  for (let index = 0; index < path.length - 1; index += 1) {
    const a = path[index];
    const b = path[index + 1];
    const ax = (a.lng - point.lng) * earth * latScale;
    const ay = (a.lat - point.lat) * earth;
    const bx = (b.lng - point.lng) * earth * latScale;
    const by = (b.lat - point.lat) * earth;
    const dx = bx - ax;
    const dy = by - ay;
    const denominator = dx * dx + dy * dy;
    const fraction = denominator
      ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / denominator))
      : 0;
    closest = Math.min(closest, Math.hypot(ax + fraction * dx, ay + fraction * dy));
  }
  return closest;
}

function extractDirections(route) {
  return (route?.legs || [])
    .flatMap((leg) => leg.steps || [])
    .map((step) => {
      const instruction =
        step?.navigationInstruction?.instructions ||
        step?.html_instructions ||
        step?.instruction ||
        (step?.maneuver ? `Continue with the ${step.maneuver} maneuver` : "Continue along the route");

      return {
        text: String(instruction).replace(/<[^>]+>/g, " "),
        maneuver: step?.navigationInstruction?.maneuver || step?.maneuver || "",
        distance: Number(step.distanceMeters || 0),
        // Routes API step endpoints, when requested in the response field mask.
        endPoint: toPoint(
          step?.endLocation?.latLng ||
          step?.endLocation ||
          step?.end_location
        ),
      };
    });
}

function getApiError(error) {
  const data = error?.response?.data;

  if (typeof data?.detail === "string") return data.detail;
  if (typeof data?.error === "string") return data.error;

  if (Array.isArray(data?.detail)) {
    return data.detail.join(" ");
  }

  return (
    error?.message ||
    "Unable to calculate the route. Please try again."
  );
}

function GoogleJourneyMap({
  coordinates,
  chosen,
  live,
  navigationPoints,
  navigationActive,
}) {
  const container = useRef(null);
  const map = useRef(null);
  const overlays = useRef([]);
  const liveOverlays = useRef([]);

  const [ready, setReady] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [follow, setFollow] = useState(true);
  useEffect(() => { if (navigationActive) setFollow(true); }, [navigationActive]);
  // Keep the map inline when enlarged. Never lock the document scroll.
  useEffect(() => { if (ready) map.current?.setOptions({gestureHandling:"cooperative"}); }, [ready]);
  const [mapError, setMapError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let observer = null;
    let dragListener = null;

    loadGoogleMaps()
      .then((gm) => {
        if (cancelled || !container.current) return;

        map.current = new gm.Map(container.current, {
          center: { lat: 12.9716, lng: 77.5946 },
          zoom: 12,
          streetViewControl: false,
          mapTypeControl: true,
          fullscreenControl: false,
          gestureHandling: "cooperative",
          zoomControl: true,
          ...(import.meta.env.VITE_GOOGLE_MAP_ID
            ? { mapId: import.meta.env.VITE_GOOGLE_MAP_ID }
            : {}),
        });

        dragListener = map.current.addListener("dragstart", () => setFollow(false));
        if (typeof ResizeObserver !== "undefined") {
          observer = new ResizeObserver(() => {
            if (!map.current || !container.current?.clientWidth || !container.current?.clientHeight) return;
            const center = map.current.getCenter();
            gm.event.trigger(map.current, "resize");
            if (center) map.current.setCenter(center);
          });
          observer.observe(container.current);
        }
        setReady(true);
      })
      .catch((error) => {
        if (!cancelled) {
          setMapError(error.message);
        }
      });

    return () => {
      cancelled = true;
      observer?.disconnect();
      dragListener?.remove();

      overlays.current.forEach((object) => {
        object.setMap?.(null);
      });

      overlays.current = [];
      liveOverlays.current.forEach((object) => object.setMap?.(null));
      liveOverlays.current = [];
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || !map.current) return;

    const gm = window.google.maps;

    overlays.current.forEach((object) => {
      object.setMap?.(null);
    });

    overlays.current = [];

    const bounds = new gm.LatLngBounds();
    const originalPoints = plannedRoutePoints(coordinates);

    const path =
      navigationPoints.length > 1
        ? navigationPoints
        : originalPoints;

    if (path.length > 1) {
      const outline = new gm.Polyline({
        map: map.current,
        path,
        strokeColor: "#ffffff",
        strokeOpacity: 0.95,
        strokeWeight: 10,
        zIndex: 10,
      });

      const routeLine = new gm.Polyline({
        map: map.current,
        path,
        strokeColor: "#ef633e",
        strokeOpacity: 1,
        strokeWeight: 6,
        zIndex: 11,
      });

      overlays.current.push(outline, routeLine);

      path.forEach((point) => bounds.extend(point));
    }

    function addMarker(point, label, color, title) {
      if (!point) return;

      const marker = new gm.Marker({
        map: map.current,
        position: point,
        title,
        label: {
          text: String(label),
          color: "#ffffff",
          fontWeight: "bold",
        },
        icon: {
          path: gm.SymbolPath.CIRCLE,
          scale: 15,
          fillColor: color,
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 3,
        },
      });

      overlays.current.push(marker);
      bounds.extend(point);
    }

    if (originalPoints.length) {
      addMarker(
        originalPoints[0],
        "A",
        "#16866b",
        "Starting point"
      );

      addMarker(
        originalPoints[originalPoints.length - 1],
        "B",
        "#375bd4",
        "Destination"
      );
    }

    chosen.forEach((place, index) => {
      addMarker(
        toPoint(place),
        index + 1,
        "#f36d49",
        place.name
      );
    });

    if (!bounds.isEmpty() && !navigationActive) {
      map.current.fitBounds(bounds, container.current?.clientWidth < 600 ? 32 : 55);
    }
  }, [ready, coordinates, chosen, navigationPoints, navigationActive]);

  // Keep the GPS marker separate so GPS updates do not redraw or refit the route.
  useEffect(() => {
    if (!ready || !map.current) return;
    const gm = window.google.maps;
    liveOverlays.current.forEach((object) => object.setMap?.(null));
    liveOverlays.current = [];
    if (!live) {
      if (!navigationActive) {
        map.current.setHeading?.(0);
        map.current.setTilt?.(0);
      }
      return;
    }

    const marker = new gm.Marker({
      map: map.current,
      position: live,
      title: "Your current location",
      icon: {
        path: gm.SymbolPath.CIRCLE,
        scale: 9,
        fillColor: "#2876fa",
        fillOpacity: 1,
        strokeColor: "#ffffff",
        strokeWeight: 3,
      },
      zIndex: 100,
    });
    liveOverlays.current.push(marker);

    const accuracy = Number(live.accuracy);
    if (accuracy > 0) {
      const circle = new gm.Circle({
        map: map.current,
        center: live,
        radius: accuracy,
        strokeColor: "#2876fa",
        strokeOpacity: 0.65,
        strokeWeight: 1,
        fillColor: "#2876fa",
        fillOpacity: 0.1,
      });
      liveOverlays.current.push(circle);
    }

    if (follow && navigationActive) {
      map.current.panTo(live);
      const heading = live.heading != null && Number.isFinite(Number(live.heading))
        ? Number(live.heading)
        : routeBearing(live, navigationPoints.length > 1
          ? navigationPoints
          : plannedRoutePoints(coordinates));
      if (heading != null && Number.isFinite(heading)) {
        // Automatic heading and tilt are supported on Google vector maps.
        // Add VITE_GOOGLE_MAP_ID (a vector map ID with tilt/rotation enabled)
        // to activate the Google Maps navigation-style camera.
        map.current.setHeading?.(heading);
        map.current.setTilt?.(35);
      }
      if ((map.current.getZoom() || 0) < 13) map.current.setZoom(17);
    }
  }, [ready, live, navigationActive, navigationPoints, coordinates, follow]);

  return (
    <div
      className="fj-map-container"
    >
      <div className="fj-map-toolbar"><button type="button" onClick={()=>{setFollow(true);if(live&&map.current){map.current.panTo(live);map.current.setZoom(17);}else if(map.current){const gm=window.google.maps,b=new gm.LatLngBounds();plannedRoutePoints(coordinates).forEach(p=>b.extend(p));if(!b.isEmpty())map.current.fitBounds(b,32);}}}>{navigationActive ? follow ? "Following GPS" : "Recenter GPS" : "Fit route"}</button><button type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?"Smaller map":"Enlarge map"}</button></div>
      {mapError && (
        <p className="fj-error" role="alert">
          {mapError}
        </p>
      )}

      <div
        ref={container}
        className={"fj-map-canvas"+(expanded?" fj-map-expanded":"")}
        aria-label="FoodKindl Google route map"
      />
    </div>
  );
}

export default function FoodJourney({
  origin: inputOrigin,
  destination: inputDestination,
  travelMinutes: inputTravelMinutes,
  travelMode: inputTravelMode,
  places: inputPlaces,
  routeCoordinates: inputCoordinates,
  mealPreference: inputMealPreference,
  foodWish: inputFoodWish,
  selectedIds: inputIds,
}) {
  const location = useLocation();
  const navigate = useNavigate();

  const plan = location.state?.foodJourney || {};

  const origin = inputOrigin ?? plan.origin ?? "Start";
  const destination =
    inputDestination ?? plan.destination ?? "Destination";

  const travelMinutes =
    inputTravelMinutes ?? plan.travelMinutes ?? 0;

  const travelMode =
    inputTravelMode ?? plan.travelMode ?? "car";

  const rawPlaces = inputPlaces ?? plan.places;
  const routeCoordinates =
    inputCoordinates ?? plan.routeCoordinates ?? EMPTY_COORDINATES;
  // Recheck eligibility in the journey too, including plans created by older versions.
  const places = useMemo(() => filterAlongRoute(rawPlaces, routeCoordinates)
    .map(p => ({...p, routeMinutes: Math.round(p.route_progress * Number(travelMinutes || 0) / 100)})),
    [rawPlaces, routeCoordinates, travelMinutes]);

  const mealPreference =
    inputMealPreference ?? plan.mealPreference ?? "";

  const foodWish = inputFoodWish ?? plan.foodWish ?? "";

  const [ids, setIds] = useState(() =>
    (inputIds || plan.selectedIds || []).map(String).filter(id => places.some(p => String(p.id) === id))
  );

  const [departure, setDeparture] = useState(() =>
    new Date().toTimeString().slice(0, 5)
  );
  const [placeQuery, setPlaceQuery] = useState("");
  const [restaurantPage,setRestaurantPage] = useState(1);

  const [navigation, setNavigation] = useState(false);
  const [statuses, setStatuses] = useState({});
  const [returnId, setReturnId] = useState(null);
  const stateRef = useRef({});
  const observationsRef = useRef({});
  const previousAlongRef = useRef(null);
  const [live, setLive] = useState(null);
  const [gpsError, setGpsError] = useState("");
  const [routeError, setRouteError] = useState("");
  const [routeInfo, setRouteInfo] = useState(null);
  const [navigationPoints, setNavigationPoints] = useState([]);
  const [loadingRoute, setLoadingRoute] = useState(false);

  const requestRef = useRef(null);
  const liveRef = useRef(null);
  const routeKeyRef = useRef("");
  const lastRouteOriginRef = useRef(null);
  const lastRerouteAtRef = useRef(0);
  const stepIndexRef = useRef(0);
  const spokenStepRef = useRef(-1);
  const [spokenInstruction, setSpokenInstruction] = useState("");
  const [currentNavigationPrompt, setCurrentNavigationPrompt] = useState(null);

  const selected = useMemo(
    () =>
      places
        .filter((place) => ids.includes(String(place.id)))
        .sort(
          (a, b) =>
            Number(a.routeMinutes || 0) -
            Number(b.routeMinutes || 0)
        ),
    [places, ids]
  );

  const baseline = useMemo(() => plannedRoutePoints(routeCoordinates), [routeCoordinates]);
  const pending = useMemo(() => selected.filter(p => (statuses[String(p.id)] || "pending") === "pending"), [selected,statuses]);
  const nextStop = pending.find(p => String(p.id) === returnId) || pending[0] || null;
  const nextKey = nextStop ? String(nextStop.id) : "destination";
  const nextPoint = useMemo(() => toPoint(nextStop), [nextStop]);

  useEffect(() => {
    if (!navigation || !live) return;
    const result = observeStops({live,path:baseline,stops:selected,statuses:stateRef.current,
      observations:observationsRef.current,previousAlong:previousAlongRef.current,returnId,activeId:nextStop?.id ?? null});
    observationsRef.current=result.observations;
    previousAlongRef.current=result.along;
    if (JSON.stringify(result.statuses) !== JSON.stringify(stateRef.current)) {
      stateRef.current=result.statuses;setStatuses(result.statuses);
      if(returnId && result.statuses[returnId] !== "pending")setReturnId(null);
    }
  },[live,navigation,baseline,selected,returnId,nextStop]);

  function changeStopStatus(id,status) {
    const key=String(id);
    const next={...stateRef.current,[key]:status};
    stateRef.current=next;setStatuses(next);delete observationsRef.current[key];
    if(returnId===key&&status!=="pending")setReturnId(null);
  }
  function returnToStop(p) {
    if(!live || metres(live,toPoint(p)) > RETURN_RADIUS || Number(live.accuracy)>80) return;
    changeStopStatus(p.id,"pending");setReturnId(String(p.id));
  }

  const filteredPlaces = useMemo(() => {
    const query = placeQuery.trim().toLocaleLowerCase();
    if (!query) return places;

    return places.filter((place) =>
      [place.name, place.category, place.cuisine, place.address]
        .filter(Boolean)
        .some((value) => String(value).toLocaleLowerCase().includes(query))
    );
  }, [places, placeQuery]);

  const restaurantPageInfo = useMemo(()=>paginateRestaurants(filteredPlaces,restaurantPage),[filteredPlaces,restaurantPage]);
  useEffect(()=>setRestaurantPage(1),[placeQuery]);

  const totalMinutes =
    Number(travelMinutes) +
    selected.reduce(
      (sum, place) =>
        sum + Number(place.stopMinutes || 30),
      0
    );

  const destinationPoint = useMemo(() => {
    const points = plannedRoutePoints(routeCoordinates);
    return points.length ? points[points.length - 1] : null;
  }, [routeCoordinates]);

  // The planning screen labels "bike" as Motorbike. Use the corresponding route mode.
  const isBicycle = ["bicycle","cycling"].includes(String(travelMode).toLowerCase());
  const backendMode = {walk:"WALK",walking:"WALK",bike:"TWO_WHEELER",motorbike:"TWO_WHEELER",
    motorcycle:"TWO_WHEELER",scooter:"TWO_WHEELER",bicycle:"DRIVE",cycling:"DRIVE",car:"DRIVE",driving:"DRIVE"}[String(travelMode).toLowerCase()] || "WALK";
  const calculateRoute = useCallback(
    async (startPoint) => {
      if (!startPoint || !destinationPoint) {
        setRouteError(
          "The start or destination coordinates are unavailable."
        );
        return;
      }

      requestRef.current?.abort();
      lastRouteOriginRef.current = { lat: startPoint.lat, lng: startPoint.lng };
      lastRerouteAtRef.current = Date.now();

      const controller = new AbortController();
      requestRef.current = controller;

      setLoadingRoute(true);
      setRouteError("");
      setRouteInfo(null);
      setNavigationPoints([]);
      setSpokenInstruction("");
      setCurrentNavigationPrompt(null);
      stepIndexRef.current = 0;
      spokenStepRef.current = -1;

      try {
        // Routes API: calculate only the next pending stop or final destination.
        // Public Food Walk endpoint: same route and step response shape
        // without requiring a Dine Out login.
        const target = nextPoint || destinationPoint;
        if (nextStop && !nextPoint) throw new Error("The next food stop has no valid location. Skip it or edit your route.");
        const pointsToVisit = [target];

        let currentPoint = startPoint;
        const fullPath = [];
        const allDirections = [];

        let totalDistance = 0;
        let totalDuration = 0;

        for (const point of pointsToVisit) {
          if (controller.signal.aborted) return;

          const response = await api.post(
            "/foodwalk/navigation-route/",
            {
              origin: {
                latitude: currentPoint.lat,
                longitude: currentPoint.lng,
              },
              destination: {
                latitude: point.lat,
                longitude: point.lng,
              },
              travel_mode: backendMode,
            },
            {
              signal: controller.signal,
              timeout: 30000,
            }
          );

          const route = response.data?.route;

          if (!route) {
            throw new Error(
              "Django returned no route for one of the stops."
            );
          }

          const segmentPath = extractRoutePoints(route);

          if (segmentPath.length < 2) {
            throw new Error(
              "Google returned a route without usable map coordinates."
            );
          }

          // Avoid duplicating the shared endpoint between segments.
          if (fullPath.length) {
            fullPath.push(...segmentPath.slice(1));
          } else {
            fullPath.push(...segmentPath);
          }

          totalDistance += Number(route.distanceMeters || 0);
          totalDuration +=
            parseFloat(String(route.duration || "0")) || 0;

          allDirections.push(...extractDirections(route));

          currentPoint = point;
        }

        if (!controller.signal.aborted) {
          setNavigationPoints(fullPath);
          setSpokenInstruction(
            allDirections[0]?.text ||
            `Navigation route refreshed. Continue toward ${destination}.`
          );

          setRouteInfo({
            distance: totalDistance,
            duration: totalDuration,
            directions: allDirections,
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setRouteError(getApiError(error));
          setNavigationPoints([]);
          setRouteInfo(null);
          setSpokenInstruction("");
        }
      } finally {
        if (requestRef.current === controller) {
          setLoadingRoute(false);
        }
      }
    },
    [backendMode, destinationPoint, nextPoint, nextKey, destination]
  );

  // Start or stop GPS tracking.
  useEffect(() => {
    if (!navigation) {
      setLive(null);
      liveRef.current = null;
      routeKeyRef.current = "";
      lastRouteOriginRef.current = null;
      lastRerouteAtRef.current = 0;
      requestRef.current?.abort();
      setLoadingRoute(false);
      setRouteInfo(null);
      setNavigationPoints([]);
      setSpokenInstruction("");
      setCurrentNavigationPrompt(null);
      observationsRef.current={};
      previousAlongRef.current=null;
      return;
    }

    if (!navigator.geolocation) {
      setGpsError("Browser geolocation is unavailable.");
      setNavigation(false);
      return;
    }

    setGpsError("");
    routeKeyRef.current = "";
    lastRouteOriginRef.current = null;
    lastRerouteAtRef.current = 0;

    const watchId = navigator.geolocation.watchPosition(
      ({ coords, timestamp }) => {
        const point = {
          lat: coords.latitude,
          lng: coords.longitude,
          accuracy: coords.accuracy,
          heading: coords.heading,
          speed: coords.speed,
          timestamp,
        };

        liveRef.current = point;
        setLive(point);
        setGpsError("");
      },
      (error) => {
        setGpsError(
          error.code === 1
            ? "Allow location permission to navigate."
            : "Could not retrieve your current location."
        );
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [navigation]);

  // Route to the next pending target, refreshing immediately when the target changes.
  // Otherwise only request a fresh route when GPS is reliably off that route.
  useEffect(() => {
    if (!navigation || !live || !destinationPoint) return;

    const key = `${backendMode}:${nextKey}`;
    const planChanged = routeKeyRef.current !== key;
    if (loadingRoute && !planChanged) return;
    const previousOrigin = lastRouteOriginRef.current;
    const accuracy = Number(live.accuracy);
    const needsFirstRoute = !previousOrigin;

    // Start navigation even with coarse GPS. Use a stricter accuracy limit
    // only for automatic reroutes, where a noisy fix could send the user astray.
    if (!planChanged && !needsFirstRoute && accuracy > 150) return;
    const movedMeters = previousOrigin
      ? distanceMeters(previousOrigin, live)
      : Infinity;
    const path = navigationPoints.length > 1
      ? navigationPoints
      : plannedRoutePoints(routeCoordinates);
    const offRouteMeters = distanceFromRouteMeters(live, path);
    const enoughTimePassed = Date.now() - lastRerouteAtRef.current >= 45000;
    const retryFailedRoute = Boolean(routeError && !routeInfo && enoughTimePassed);
    if (!nextStop && distanceMeters(live, destinationPoint) < 30 && accuracy <= 35) { setCurrentNavigationPrompt({title:"Destination reached", meters:0}); return; }
    const shouldRefresh = planChanged || needsFirstRoute || retryFailedRoute ||
      (enoughTimePassed && accuracy <= 150 &&
        (movedMeters >= 35 && offRouteMeters >= Math.max(75, accuracy + 25)));

    if (!shouldRefresh) return;

    routeKeyRef.current = key;
    calculateRoute(live);
  }, [
    navigation,
    live,
    destinationPoint,
    backendMode,
    nextKey,
    nextStop,
    calculateRoute,
    loadingRoute,
    routeInfo,
    routeError,
    navigationPoints,
    routeCoordinates,
  ]);

  useEffect(() => {
    return () => requestRef.current?.abort();
  }, []);
  // Keep the on-screen turn prompt tied to the current step and announce each
  // next step once as the user approaches its maneuver.
  useEffect(() => {
    if (!navigation || !live || !routeInfo?.directions?.length || Number(live.accuracy) > 150) {
      if (!navigation) setCurrentNavigationPrompt(null);
      return;
    }
    const steps = routeInfo.directions;
    let i = stepIndexRef.current;
    while (i < steps.length && !steps[i]?.endPoint) i += 1;
    if (i >= steps.length) return;
    let meters = distanceMeters(live, steps[i].endPoint);
    const currentProjection = projectOnRoute(live,navigationPoints);
    const hasPassedManeuver = step => {
      const end = projectOnRoute(step?.endPoint,navigationPoints);
      return currentProjection && end && currentProjection.distance < Math.max(35, Number(live.accuracy)) && currentProjection.along > end.along + Math.max(40,Number(live.accuracy));
    };
    while ((meters <= 30 || hasPassedManeuver(steps[i])) && i < steps.length - 1) {
      i += 1;
      while (i < steps.length && !steps[i]?.endPoint) i += 1;
      if (i >= steps.length) break;
      meters = distanceMeters(live, steps[i].endPoint);
    }
    stepIndexRef.current = Math.min(i, steps.length - 1);
    const step = steps[stepIndexRef.current];
    if (!step) return;
    const nextStep = steps[stepIndexRef.current + 1];
    const isApproachingManeuver = meters <= 300 && Boolean(nextStep);
    const displayedStep = isApproachingManeuver ? nextStep : step;
    const title = maneuverTitle(displayedStep);
    setCurrentNavigationPrompt({ title, meters: Number.isFinite(meters) ? meters : null });

    // Speak the upcoming step once when it is close enough to act on.
    if (meters <= 120 && nextStep && stepIndexRef.current !== spokenStepRef.current) {
      spokenStepRef.current = stepIndexRef.current;
      setSpokenInstruction(nextStep.text || maneuverTitle(nextStep));
    }
  }, [live, navigation, routeInfo, navigationPoints]);


  function toggle(id) {
    const value = String(id);
    if (!places.some(p => String(p.id) === value)) return;
    if (navigation && stateRef.current[value] && stateRef.current[value] !== "pending") return;
    if (!navigation && stateRef.current[value]) changeStopStatus(value,"pending");

    setIds((previous) =>
      previous.includes(value)
        ? previous.filter((item) => item !== value)
        : previous.length < MAX_STOPS
          ? [...previous, value]
          : previous
    );
  }

  function updateRouteFromCurrentLocation() {
    if (!liveRef.current) {
      setRouteError(
        "Waiting for your current GPS location."
      );
      return;
    }

    calculateRoute(liveRef.current);
  }

  const modeLabel = isBicycle ? "Bicycle (car route)" :
    ({walking:"Walking",walk:"Walking",bike:"Motorbike",motorbike:"Motorbike",motorcycle:"Motorbike",car:"Car",driving:"Car",drive:"Car"}[String(travelMode).toLowerCase()] || String(travelMode));
  const turnTitle = currentNavigationPrompt?.title || (loadingRoute ? "Finding your route…" : "Follow the highlighted route");
  const turnDistance = currentNavigationPrompt?.meters;
  const directions = routeInfo?.directions || [];
  const targetName = nextStop?.name || destination;
  const navigationUrl = googleDirectionsUrl({destination:nextStop||destinationPoint||destination,mode:travelMode,navigation:true});
  const statusTitle = {pending:"Selected",visited:"Reached",passed:"Passed nearby",skipped:"Skipped"};

  return (
    <main className="fj-guide-page">
      <div className="fj-guide-shell">
        <header className="fj-guide-header">
          <div className="fj-guide-title">
            <span className="fj-guide-kicker">FOOD WALK</span>
            <h1>Your food journey</h1>
            <p className="fj-route-line"><span className="fj-route-pin" aria-hidden="true"/> <span>{origin}</span> <span className="fj-route-arrow" aria-hidden="true">→</span> <span>{destination}</span></p>
          </div>
          <button type="button" className="fj-secondary fj-edit-route" onClick={()=>navigate("/food-walk")}>← Edit route</button>
        </header>

        <section className="fj-guide-metrics" aria-label="Journey summary">
          <div><small>Travel time</small><strong>{readableTime(travelMinutes)}</strong></div>
          <div><small>With food stops</small><strong>{readableTime(totalMinutes)}</strong></div>
          <div><small>Food stops</small><strong>{navigation ? pending.length+" remaining" : selected.length+" selected"}</strong></div>
          <div><small>Travel mode</small><strong>{modeLabel}</strong></div>
        </section>

        <div className="fj-guide-layout">
          <div className="fj-guide-main">
            <section className="fj-guide-card fj-route-card">
              <header className="fj-section-heading">
                <div><h2>Route &amp; navigation</h2><p>{navigation ? "Follow your current route to the next stop." : "Review the route and start when you’re ready."}</p></div>
                <span className={"fj-status-pill"+(navigation?" fj-status-live":"")}><span aria-hidden="true"/> {navigation?"Live navigation":"Route planned"}</span>
              </header>
              {isBicycle&&<p className="fj-error" role="note">This bicycle plan uses car-road directions and travel estimates. Check local cycling rules and road signs before riding.</p>}

              <div className={"fj-target-card"+(navigation?" fj-target-active":"")} aria-live="polite">
                <div className="fj-target-icon" aria-hidden="true">{nextStop?"●":"⚑"}</div>
                <div className="fj-target-text">
                  <small>{nextStop?"Next food stop":"Final destination"}</small>
                  <h3>{targetName}</h3>
                  <p>{navigation&&nextStop&&live?(metres(live,toPoint(nextStop))/1000).toFixed(2)+" km away (straight line)":navigation&&routeInfo?readableTime(routeInfo.duration/60)+" estimated travel":"Choose your stops before starting, or travel directly."}</p>
                </div>
                {navigation&&nextStop&&<div className="fj-target-actions">
                  <button type="button" className="fj-success" onClick={()=>changeStopStatus(nextStop.id,"visited")}>Mark reached</button>
                  <button type="button" className="fj-secondary" onClick={()=>changeStopStatus(nextStop.id,"skipped")}>Skip</button>
                </div>}
              </div>

              {navigation&&selected.filter(p=>statuses[String(p.id)]==="passed").map(p=><div className="fj-passed-card" key={p.id}>
                <div><b>Passed · {p.name}</b><small>{live?Math.round(metres(live,toPoint(p)))+" m away · Return is optional":"Return is optional"}</small></div>
                <button type="button" className="fj-secondary" disabled={!live||metres(live,toPoint(p))>RETURN_RADIUS||Number(live.accuracy)>80} onClick={()=>returnToStop(p)}>Go back</button>
              </div>)}

              <div className="fj-primary-actions">
                <button type="button" className={navigation?"fj-secondary fj-stop-navigation":"fj-primary"} onClick={()=>setNavigation(value=>!value)}>
                  {navigation?"■ Stop live navigation":"▶ Start live navigation"}
                </button>
                <a className="fj-secondary fj-google-link" href={navigationUrl} target="_blank" rel="noopener noreferrer">Navigate in Google Maps ↗</a>
              </div>

              {gpsError&&<p className="fj-error" role="alert">{gpsError}</p>}
              {routeError&&<p className="fj-error" role="alert">{routeError}</p>}

              <GoogleJourneyMap coordinates={routeCoordinates} chosen={navigation?pending:selected}
                live={navigation?live:null} navigationPoints={navigationPoints} navigationActive={navigation}/>

              {navigation&&<div className="fj-turn-card" aria-live="polite">
                <span className="fj-turn-icon" aria-hidden="true">{turnTitle.toLowerCase().includes("left")?"↰":turnTitle.toLowerCase().includes("right")?"↱":"↑"}</span>
                <div>
                  <strong>{turnTitle}</strong>
                  <small>{turnDistance!=null?turnDistance<1000?`In about ${Math.max(10,Math.round(turnDistance/10)*10)} m`:`In about ${(turnDistance/1000).toFixed(1)} km`:"Follow road signs and the highlighted route."}</small>
                </div>
              </div>}

              {navigation&&<div className="fj-gps-row">
                <span role="status"><span className="fj-gps-dot" aria-hidden="true"/> {live?"GPS active":"Waiting for GPS"}{live?.accuracy!=null?` · ±${Math.round(live.accuracy)} m`:""}</span>
                <button type="button" className="fj-secondary" onClick={updateRouteFromCurrentLocation} disabled={!live||loadingRoute}>{loadingRoute?"Calculating…":"↻ Update route"}</button>
              </div>}
              <p className="fj-route-note">Google Maps can guide you turn by turn. Return to FoodKindl to mark a stop reached or skip it.</p>
            </section>

            <div className="fj-guide-card fj-voice-card">
              <FoodWalkVoiceAssistant navigationActive={navigation} instruction={spokenInstruction}
                onStopNavigation={()=>setNavigation(false)} onUpdateRoute={updateRouteFromCurrentLocation}/>
            </div>

            {navigation&&routeInfo&&<section className="fj-guide-card fj-live-card">
              <div className="fj-section-heading"><div><h2>Next leg</h2><p>Current route to {nextStop?"the next food stop":"your destination"}</p></div></div>
              <div className="fj-leg-metrics"><div><small>Distance</small><strong>{(routeInfo.distance/1000).toFixed(1)} km</strong></div>
                <div><small>Travel time</small><strong>{readableTime(routeInfo.duration/60)}</strong></div></div>
              <details className="fj-directions">
                <summary>Route directions {directions.length>0&&<span>{directions.length} steps</span>}</summary>
                {directions.length?<ol>{directions.map((step,index)=><li key={index}>
                  <span>{step.text}</span>{step.distance>0&&<small>{step.distance} m</small>}
                </li>)}</ol>:<p>Route available. Detailed instructions weren't returned.</p>}
              </details>
            </section>}
          </div>

          <aside className="fj-guide-sidebar">
            <section className="fj-guide-card fj-itinerary-card">
              <header className="fj-section-heading fj-sidebar-heading">
                <h2>Your itinerary</h2><span className="fj-count-pill">{selected.length}/{MAX_STOPS}</span>
              </header>
              <ol className="fj-timeline">
                <li><span className="fj-timeline-dot fj-timeline-end">A</span><div><small>Start</small><b>{origin}</b></div></li>
                {selected.map((p,i)=>{
                  const state = statuses[String(p.id)] || "pending";
                  const isNext = nextStop&&String(nextStop.id)===String(p.id);
                  return <li key={p.id} className={navigation&&isNext?"fj-timeline-active":""}>
                    <span className={"fj-timeline-dot fj-timeline-"+state}>{state==="visited"?"✓":state==="skipped"?"–":i+1}</span>
                    <div><b>{p.name}</b><small>{navigation?statusTitle[state]:"About "+formatTravelTime(p.routeMinutes)+" into the trip"}</small></div>
                  </li>;
                })}
                <li><span className="fj-timeline-dot fj-timeline-end">B</span><div><small>Destination</small><b>{destination}</b></div></li>
              </ol>
              {!selected.length&&<p className="fj-muted fj-itinerary-hint">No food stops selected. Add one below or continue directly.</p>}
              <label className="fj-departure-label" htmlFor="fj-departure">Departure time</label>
              <input className="fj-input" id="fj-departure" type="time" value={departure} onChange={event=>setDeparture(event.target.value)}/>
              {(mealPreference||foodWish)&&<p className="fj-craving"><span>Craving</span><b>{[mealPreference,foodWish].filter(Boolean).join(" · ")}</b></p>}
              <button type="button" className="fj-secondary fj-full-width" onClick={()=>navigate("/food-walk")}>Plan another Food Walk →</button>
            </section>

            <details className="fj-guide-card fj-browse-card" open={!navigation}>
              <summary className="fj-section-heading fj-browse-heading">
                <div><h2>Plan your stops</h2><p>{filteredPlaces.length} restaurants along your route</p></div>
                <span className="fj-chevron" aria-hidden="true"/>
              </summary>
              <div className="fj-browse-inner">
                <input className="fj-input" type="search" value={placeQuery} onChange={event=>setPlaceQuery(event.target.value)} placeholder="Search restaurants…" aria-label="Search food stops"/>
                <div className="fj-result-range" role="status">{filteredPlaces.length?`Showing ${restaurantPageInfo.first}–${restaurantPageInfo.last} of ${restaurantPageInfo.total}`:"No matching restaurants"}</div>
                <div className="fj-restaurant-list">
                  {filteredPlaces.length?restaurantPageInfo.items.map(place=>{
                    const state=statuses[String(place.id)]||"pending",chosen=ids.includes(String(place.id));
                    return <article key={place.id} className={"fj-stop-row"+(chosen?" fj-stop-selected":"")}>
                      <div><b>{place.name}</b><small>{place.category||"Food stop"} · {formatTravelTime(place.routeMinutes)} into trip</small></div>
                      <button type="button" className={chosen?"fj-add-stop fj-selected-stop":"fj-add-stop"} disabled={navigation&&state!=="pending"} onClick={()=>toggle(place.id)}>
                        {navigation&&state==="visited"?"Reached":navigation&&state==="passed"?"Passed":navigation&&state==="skipped"?"Skipped":chosen?"✓ Added":"+ Add"}
                      </button>
                    </article>;
                  }):<p className="fj-empty">{placeQuery?"Try another restaurant name.":"No restaurants were returned on this route. You can continue to your destination."}</p>}
                </div>
                {restaurantPageInfo.pageCount>1&&<nav className="fj-result-pages" aria-label="Restaurant pages">
                  <button type="button" disabled={restaurantPageInfo.page<=1} aria-label="Previous restaurant page" onClick={()=>setRestaurantPage(restaurantPageInfo.page-1)}>‹</button>
                  <span>Page {restaurantPageInfo.page} of {restaurantPageInfo.pageCount}</span>
                  <button type="button" disabled={restaurantPageInfo.page>=restaurantPageInfo.pageCount} aria-label="Next restaurant page" onClick={()=>setRestaurantPage(restaurantPageInfo.page+1)}>›</button>
                </nav>}
              </div>
            </details>
          </aside>
        </div>
      </div>
    </main>
  );
}
