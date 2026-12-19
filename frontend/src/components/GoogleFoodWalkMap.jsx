
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { loadGoogleMaps } from './googleMaps';
import RestaurantDetails from './RestaurantDetails';

const toPosition = (value) => {
  if (!value) return null;

  const rawLat = value.latitude ?? value.lat;
  const rawLng = value.longitude ?? value.lng;

  if (rawLat == null || rawLng == null) return null;

  const lat = Number(rawLat);
  const lng = Number(rawLng);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return null;
  }

  return { lat, lng };
};


// ==========================================
// RESTAURANT POPUP COMPONENT
// ==========================================

function RestaurantPopup({
  place,
  isSelected,
  onToggle,
}) {
  const [photoFailed, setPhotoFailed] = useState(false);

  const photo =
    place.photo_url ||
    place.image_url ||
    place.photoUrl ||
    '';

  const validPhoto = /^https:\/\//i.test(photo);

  const distance =
    place.distance_from_start_km != null
      ? `${place.distance_from_start_km} km from start`
      : place.distance_from_route_km != null
        ? `${place.distance_from_route_km} km from route`
        : '';

  return (
    <div
      className="fw-restaurant-map-popup"
      style={{
        fontFamily: 'Arial, sans-serif',
        fontSize: '14px',
        lineHeight: '1.5',
        color: '#211712',
        width: '280px',
        maxWidth: '100%',
        boxSizing: 'border-box',
      }}
    >

      {/* Restaurant photo */}

      {validPhoto && !photoFailed && (
        <img
          src={photo}
          alt={place.name || 'Restaurant'}
          onError={() => setPhotoFailed(true)}
          style={{
            display: 'block',
            width: '100%',
            height: '145px',
            objectFit: 'cover',
            borderRadius: '9px',
            marginBottom: '10px',
          }}
        />
      )}

      {/* Restaurant name */}

      <h3
        style={{
          fontSize: '17px',
          fontWeight: '700',
          margin: '0 0 5px',
          color: '#211712',
        }}
      >
        {place.name || 'Food stop'}
      </h3>

      {/* Restaurant category */}

      <div
        style={{
          color: '#666',
          fontSize: '13px',
          marginBottom: '5px',
        }}
      >
        {place.category || 'Restaurant'}
      </div>

      {/* Nearby restaurant indicator */}

      {place.near_start && (
        <div
          style={{
            color: '#a14b1e',
            fontWeight: '600',
            fontSize: '12px',
            marginTop: '4px',
          }}
        >
          📍 Near your starting point
        </div>
      )}

      {/* Distance from route */}

      {distance && (
        <div
          style={{
            fontSize: '13px',
            marginTop: '5px',
            color: '#555',
          }}
        >
          📍 {distance}
        </div>
      )}

      <hr
        style={{
          border: 0,
          borderTop: '1px solid #e5e5e5',
          margin: '10px 0',
        }}
      />

      {/* Google Places restaurant details */}

      <RestaurantDetails
        key={place.place_id || place.id}
        place={place}
      />

      {/* Add or remove restaurant */}

      {onToggle && (
        <button
          type="button"
          onClick={() => onToggle(place)}
          style={{
            display: 'block',
            width: '100%',
            marginTop: '12px',
            padding: '11px 14px',
            border: '0',
            borderRadius: '8px',
            background: isSelected
              ? '#c94c32'
              : '#f36d49',
            color: '#fff',
            fontSize: '14px',
            fontWeight: '700',
            cursor: 'pointer',
          }}
        >
          {isSelected
            ? 'Remove stop'
            : '+ Add to Food Walk'}
        </button>
      )}

    </div>
  );
}


// ==========================================
// GOOGLE FOOD WALK MAP
// ==========================================

export default function GoogleFoodWalkMap({
  route = [],
  start,
  end,
  places = [],
  selected = [],
  onToggle,
  focusedId,
  currentLocation,
}) {

  const elementRef = useRef(null);
  const mapRef = useRef(null);
  const infoRef = useRef(null);

  const markersRef = useRef([]);
  const markerByIdRef = useRef(new Map());

  const popupRootRef = useRef(null);
  const toggleRef = useRef(onToggle);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  toggleRef.current = onToggle;


  // Clean up React popup

  function disposePopup() {
    const root = popupRootRef.current;

    popupRootRef.current = null;

    if (root) {
      queueMicrotask(() => root.unmount());
    }
  }


  // ==========================================
  // INITIALISE GOOGLE MAPS
  // ==========================================

  useEffect(() => {

    let cancelled = false;
    let closeListener = null;

    loadGoogleMaps()

      .then((googleMaps) => {

        if (cancelled || !elementRef.current) {
          return;
        }

        mapRef.current = new googleMaps.Map(
          elementRef.current,
          {
            center: {
              lat: 12.9716,
              lng: 77.5946,
            },

            zoom: 12,

            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
            gestureHandling: 'greedy',
          }
        );

        infoRef.current = new googleMaps.InfoWindow({
          maxWidth: 330,
        });

        closeListener = infoRef.current.addListener(
          'closeclick',
          disposePopup
        );

        setReady(true);

      })

      .catch((cause) => {

        if (!cancelled) {
          setError(
            cause?.message ||
            'Google Maps could not load.'
          );
        }

      });

    return () => {

      cancelled = true;

      closeListener?.remove();

      disposePopup();

      markersRef.current.forEach((marker) => {
        window.google?.maps?.event
          .clearInstanceListeners(marker);

        marker.setMap(null);
      });

      markersRef.current = [];

      markerByIdRef.current.clear();

      infoRef.current?.close();

      infoRef.current = null;
      mapRef.current = null;

    };

  }, []);


  // ==========================================
  // DISPLAY ROUTE AND RESTAURANT MARKERS
  // ==========================================

  useEffect(() => {

    if (
      !ready ||
      !mapRef.current ||
      !window.google?.maps
    ) {
      return;
    }

    const googleMaps = window.google.maps;

    disposePopup();

    infoRef.current?.close();

    markersRef.current.forEach((marker) => {

      googleMaps.event.clearInstanceListeners(marker);

      marker.setMap(null);

    });

    markersRef.current = [];

    markerByIdRef.current.clear();

    const bounds = new googleMaps.LatLngBounds();


    // Convert route coordinates

    const path = (
      Array.isArray(route) ? route : []
    )

      .filter(
        (point) =>
          Array.isArray(point) &&
          point.length >= 2
      )

      .map(([lng, lat]) => ({
        lat: Number(lat),
        lng: Number(lng),
      }))

      .filter(
        (point) =>
          Number.isFinite(point.lat) &&
          Number.isFinite(point.lng) &&
          Math.abs(point.lat) <= 90 &&
          Math.abs(point.lng) <= 180
      );


    // Draw route

    if (path.length > 1) {

      const outline = new googleMaps.Polyline({

        map: mapRef.current,
        path,

        strokeColor: '#fff',
        strokeOpacity: 0.9,
        strokeWeight: 10,

        zIndex: 1,

      });

      const routeLine = new googleMaps.Polyline({

        map: mapRef.current,
        path,

        strokeColor: '#f36d49',
        strokeOpacity: 1,
        strokeWeight: 6,

        zIndex: 2,

      });

      markersRef.current.push(
        outline,
        routeLine
      );

      path.forEach((point) => {
        bounds.extend(point);
      });

    }


    // Selected restaurant IDs

    const selectedIds = new Set(
      selected.map(
        (place) => String(place.id)
      )
    );


    // ==========================================
    // OPEN RESTAURANT DETAILS POPUP
    // ==========================================

    const openPlaceInfo = (
      place,
      marker,
      isSelected
    ) => {

      if (!infoRef.current || !mapRef.current) {
        return;
      }

      disposePopup();

      infoRef.current.close();

      const container = document.createElement('div');

      container.style.width = '280px';
      container.style.maxWidth = '100%';

      const root = createRoot(container);

      popupRootRef.current = root;

      root.render(

        <RestaurantPopup

          place={place}

          isSelected={isSelected}

          onToggle={
            toggleRef.current
              ? (restaurant) => {
                  toggleRef.current?.(restaurant);
                }
              : undefined
          }

        />

      );

      infoRef.current.setContent(container);

      infoRef.current.open({

        map: mapRef.current,

        anchor: marker,

        shouldFocus: false,

      });

    };


    // ==========================================
    // CREATE MAP MARKER
    // ==========================================

    const addMarker = (
      position,
      {
        label,
        color,
        title,
        place,
        selectedPlace = false,
        prominent = false,
      }
    ) => {

      if (!position) return null;

      const marker = new googleMaps.Marker({

        map: mapRef.current,

        position,

        title,

        zIndex: place
          ? (
              prominent || selectedPlace
                ? 100
                : 50
            )
          : 150,

        label: {

          text: String(label),

          color: '#fff',

          fontWeight: 'bold',

          fontSize: prominent
            ? '13px'
            : '12px',

        },

        icon: {

          path: googleMaps.SymbolPath.CIRCLE,

          scale: selectedPlace
            ? 16
            : prominent
              ? 15
              : 12,

          fillColor: color,

          fillOpacity: 1,

          strokeColor: '#fff',

          strokeWeight: 2.5,

        },

      });

      markersRef.current.push(marker);

      bounds.extend(position);

      if (place) {

        markerByIdRef.current.set(
          String(place.id),
          {
            marker,
            place,
          }
        );

        marker.addListener('click', () => {

          openPlaceInfo(
            place,
            marker,
            selectedPlace
          );

        });

      }

      return marker;

    };


    // ==========================================
    // START AND DESTINATION
    // ==========================================

    const startPosition = toPosition(start);
    const endPosition = toPosition(end);

    addMarker(startPosition, {

      label: 'A',

      color: '#16866b',

      title: 'Starting point',

    });

    addMarker(endPosition, {

      label: 'B',

      color: '#375bd4',

      title: 'Destination',

    });


    // ==========================================
    // RESTAURANT MARKERS
    // ==========================================

    places.forEach((place) => {

      const selectedPlace = selectedIds.has(
        String(place.id)
      );

      const prominent = Boolean(
        place.near_start
      );

      const stopNumber =
        selected.findIndex(
          (item) =>
            String(item.id) === String(place.id)
        ) + 1;

      const label = selectedPlace

        ? String(stopNumber)

        : prominent
          ? '🍴'
          : '•';

      addMarker(toPosition(place), {

        label,

        color: selectedPlace

          ? '#ef623f'

          : prominent
            ? '#e68a2e'
            : '#715a49',

        title: `${
          place.name || 'Food stop'
        }${
          prominent
            ? ' · near your start'
            : ''
        }`,

        place,

        selectedPlace,

        prominent,

      });

    });


    // ==========================================
    // CURRENT GPS LOCATION
    // ==========================================

    const current = toPosition(
      currentLocation
    );

    if (current) {

      addMarker(current, {

        label: '●',

        color: '#287cff',

        title: 'Your current location',

      });

      const accuracy = Number(
        currentLocation?.accuracy
      );

      if (
        Number.isFinite(accuracy) &&
        accuracy > 0
      ) {

        const circle = new googleMaps.Circle({

          map: mapRef.current,

          center: current,

          radius: accuracy,

          strokeColor: '#287cff',

          strokeOpacity: 0.7,

          strokeWeight: 1,

          fillColor: '#287cff',

          fillOpacity: 0.1,

        });

        markersRef.current.push(circle);

      }

    }


    // Fit map around route and markers

    if (!bounds.isEmpty()) {

      mapRef.current.fitBounds(
        bounds,
        55
      );

    }

  }, [
    ready,
    route,
    start,
    end,
    places,
    selected,
    currentLocation,
  ]);


  // ==========================================
  // FOCUS RESTAURANT FROM RESULTS CARD
  // ==========================================

  useEffect(() => {

    if (
      !ready ||
      focusedId == null ||
      !mapRef.current ||
      !window.google?.maps
    ) {
      return;
    }

    const id = String(

      typeof focusedId === 'object'

        ? focusedId.id

        : focusedId

    );

    const target = markerByIdRef.current.get(id);

    if (!target) return;

    const position = toPosition(target.place);

    if (!position) return;

    mapRef.current.panTo(position);

    mapRef.current.setZoom(

      Math.max(
        mapRef.current.getZoom() || 0,
        16
      )

    );

    window.google.maps.event.trigger(
      target.marker,
      'click'
    );

  }, [
    ready,
    focusedId,
    places,
    selected,
    route,
  ]);


  // ==========================================
  // MAP UI
  // ==========================================

  return (

    <div className="fw-google-map-wrap">

      {error && (

        <div
          className="fw-map-error"
          role="alert"
        >
          {error}
        </div>

      )}

      {!ready && !error && (

        <div className="fw-map-loading">
          Loading map…
        </div>

      )}

      <div

        ref={elementRef}

        className="fw-google-map"

        role="region"

        aria-label="Food Walk map with route and restaurant markers"

      />

    </div>

  );

}
