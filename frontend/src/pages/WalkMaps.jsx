import React, { useState, useRef, useEffect } from "react";
let pending;
export async function maps() {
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
  stops = [],
  view = "all",
  searchCenter,
  visible = true,
  revision = 0,
  onView,
}) {
  const box = useRef(null),
    instance = useRef(null),
    pick = useRef();
  pick.current = onPick;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!center || !visible) return;
    let dead = false,
      objects = [];
    maps()
      .then((g) => {
        if (dead) return;
        setFailed(false);
        const map = (instance.current ||= new g.Map(box.current, {
          center: xy(center),
          zoom: 14,
          streetViewControl: false,
          mapTypeControl: false,
          clickableIcons: false,
          gestureHandling: "cooperative",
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
            { featureType: "poi.business", stylers: [{ visibility: "off" }] },
            {
              featureType: "poi.park",
              elementType: "geometry",
              stylers: [{ color: "#123c30" }],
            },
            {
              featureType: "landscape.natural",
              elementType: "geometry",
              stylers: [{ color: "#132c32" }],
            },
            {
              featureType: "road.highway",
              elementType: "geometry",
              stylers: [{ color: "#697991" }],
            },
          ],
        }));
        const bounds = new g.LatLngBounds();
        const local = new g.LatLngBounds();
        function mark(p, label, color, index) {
          const position = xy(p);
          bounds.extend(position);
          if (index != null) local.extend(position);
          const highlighted =
            (p.id && p.id === active) ||
            (p.number && view === "stop" + p.number) ||
            (label === "A" && view === "start") ||
            (label === "B" && view === "end");
          const m = new g.Marker({
            map,
            position,
            title: p.name,
            zIndex:
              (p.id && p.id === active) ||
              (p.number && view === "stop" + p.number) ||
              (label === "A" && view === "start") ||
              (label === "B" && view === "end")
                ? 1000
                : index != null
                  ? 100
                  : 50,
            label: { text: String(label), color: "#fff", fontWeight: "bold" },
            icon: {
              path:
                route && g.Point
                  ? "M0,0 C-3,-6 -15,-17 -15,-26 A15,15 0 1,1 15,-26 C15,-17 3,-6 0,0 Z"
                  : g.SymbolPath.CIRCLE,
              ...(route && g.Point ? { labelOrigin: new g.Point(0, -26) } : {}),
              scale: route && g.Point ? (highlighted ? 1.12 : 0.88) : 15,
              fillColor: color,
              fillOpacity: 1,
              strokeWeight: 2,
              strokeColor: "#fff",
            },
          });
          if (index != null) m.addListener("click", () => pick.current?.(p));
          else if (onView)
            m.addListener("click", () =>
              onView(
                p.number ? "stop" + p.number : label === "B" ? "end" : "start",
              ),
            );
          if (highlighted && g.InfoWindow && p.name) {
            const content = document.createElement("strong");
            content.style.cssText =
              "display:block;color:#271104;font:600 14px system-ui;padding:3px 6px";
            content.textContent = p.name;
            const tip = new g.InfoWindow({
              content,
              disableAutoPan: true,
              maxWidth: 240,
            });
            tip.open({ map, anchor: m, shouldFocus: false });
            objects.push({ setMap: () => tip.close() });
          }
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
              strokeWeight: 6,
              icons: [
                {
                  icon: {
                    path: g.SymbolPath.FORWARD_OPEN_ARROW,
                    strokeColor: "#fff3dc",
                    strokeWeight: 2,
                    scale: 2.5,
                  },
                  offset: "40px",
                  repeat: "105px",
                },
              ],
            }),
          );
          if (
            route.end.latitude !== center.latitude ||
            route.end.longitude !== center.longitude
          )
            mark(route.end, "B", "#ae4b00");
        }
        stops.forEach((p) => mark(p, p.number, "#207458"));
        places.forEach((p, i) =>
          mark(p, i + 1, p.id === active ? "#218049" : "#dc5600", i),
        );
        const target =
          view === "start"
            ? center
            : view === "end"
              ? route?.end
              : view === "options"
                ? places.find((x) => x.id === active) ||
                  (!places.length ? searchCenter : null)
                : stops.find((x) => "stop" + x.number === view);
        if (target) {
          map.setCenter(xy(target));
          map.setZoom(view === "options" && !places.length ? 12 : 15);
        } else if (view === "options" && places.length) {
          if (local.getNorthEast().equals(local.getSouthWest())) {
            map.setCenter(xy(places[0]));
            map.setZoom(15);
          } else
            map.fitBounds(local, { top: 58, bottom: 35, left: 36, right: 36 });
        } else if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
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
    view,
    visible,
    revision,
    searchCenter,
    JSON.stringify(stops.map((p) => [p.number, p.id, p.latitude, p.longitude])),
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
