import React, { useState, useRef, useEffect } from "react";
let pending;
async function maps() {
  if (!window.google?.maps?.Map) {
    if (!pending)
      pending = new Promise((resolve, reject) => {
        const old = document.querySelector(
          'script[src*="maps.googleapis.com/maps/api/js"]',
        );
        const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
        if (!key && !old) return reject();
        const script = old || document.createElement("script");
        const timer = setTimeout(reject, 15000);
        script.addEventListener(
          "load",
          () => {
            clearTimeout(timer);
            resolve();
          },
          { once: true },
        );
        script.addEventListener("error", reject, { once: true });
        if (!old) {
          script.src =
            "https://maps.googleapis.com/maps/api/js?key=" +
            encodeURIComponent(key) +
            "&v=weekly";
          document.head.appendChild(script);
        }
      });
    await pending;
  }
  return window.google.maps;
}
const xy = (p) => ({ lat: Number(p.latitude), lng: Number(p.longitude) });
export default function WalkMap({
  center,
  radius,
  places = [],
  route,
  onPick,
  active,
}) {
  const box = useRef(null),
    instance = useRef(null),
    pick = useRef();
  pick.current = onPick;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!center) return;
    let dead = false,
      objects = [];
    maps()
      .then((g) => {
        if (dead) return;
        const map = (instance.current ||= new g.Map(box.current, {
          center: xy(center),
          zoom: 14,
          streetViewControl: false,
          mapTypeControl: false,
          styles: [
            { elementType: "geometry", stylers: [{ color: "#172333" }] },
            {
              elementType: "labels.text.fill",
              stylers: [{ color: "#efe1cd" }],
            },
            {
              elementType: "labels.text.stroke",
              stylers: [{ color: "#111820" }],
            },
            {
              featureType: "road",
              elementType: "geometry",
              stylers: [{ color: "#435262" }],
            },
            {
              featureType: "water",
              elementType: "geometry",
              stylers: [{ color: "#093f57" }],
            },
            { featureType: "poi", stylers: [{ visibility: "off" }] },
          ],
        }));
        const bounds = new g.LatLngBounds();
        function mark(p, label, color, index) {
          const position = xy(p);
          bounds.extend(position);
          const m = new g.Marker({
            map,
            position,
            title: p.name,
            label: { text: String(label), color: "#fff", fontWeight: "bold" },
            icon: {
              path: g.SymbolPath.CIRCLE,
              scale: 15,
              fillColor: color,
              fillOpacity: 1,
              strokeWeight: 2,
              strokeColor: "#fff",
            },
          });
          if (index != null) m.addListener("click", () => pick.current?.(p));
          objects.push(m);
        }
        mark(center, route ? "A" : "•", "#247beb");
        if (radius) {
          const circle = new g.Circle({
            map,
            center: xy(center),
            radius: radius * 1000,
            fillColor: "#548ede",
            fillOpacity: 0.15,
            strokeColor: "#74a8ef",
            strokeWeight: 1,
          });
          objects.push(circle);
          bounds.union(circle.getBounds());
        }
        if (route?.line?.length) {
          const path = route.line.map(([lng, lat]) => ({ lat, lng }));
          path.forEach((p) => bounds.extend(p));
          objects.push(
            new g.Polyline({
              map,
              path,
              strokeColor: "#ff821b",
              strokeWeight: 5,
            }),
          );
          if (
            route.end.latitude !== center.latitude ||
            route.end.longitude !== center.longitude
          )
            mark(route.end, "B", "#ae4b00");
        }
        places.forEach((p, i) =>
          mark(p, i + 1, p.id === active ? "#218049" : "#dc5600", i),
        );
        if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
          map.setCenter(xy(center));
          map.setZoom(14);
        } else map.fitBounds(bounds, 35);
      })
      .catch(() => {
        if (!dead) setFailed(true);
      });
    return () => {
      dead = true;
      objects.forEach((x) => x.setMap(null));
    };
  }, [
    center,
    radius,
    JSON.stringify(places.map((p) => [p.id, p.latitude, p.longitude])),
    route,
    active,
  ]);
  return (
    <div className="wm">
      {!center || failed ? (
        <span>
          {failed
            ? "Map unavailable. Check the browser Maps key."
            : "Your map will appear here"}
        </span>
      ) : null}
      <div ref={box} className="wmCanvas" />
    </div>
  );
}
