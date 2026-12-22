import api from "../api";

const base = "/foodwalk/planner/";

// ==========================================
// FOOD WALK API REQUESTS
// ==========================================

export async function call(action, body, signal) {
  const res =
    action === "details"
      ? await api.get(base + "details/", {
          params: {
            place_id: body.id.slice(7),
          },
          signal,
        })
      : await api.post(base + action + "/", body, {
          signal,
          timeout: 55000,
        });

  if (res.data?.error) {
    throw new Error(res.data.error);
  }

  if (!res.data || typeof res.data !== "object") {
    throw new Error("Check the Food Walk API base URL.");
  }

  return res.data;
}

// ==========================================
// ERROR HANDLING
// ==========================================

export const errorText = (e) =>
  e.response?.data?.error ||
  e.response?.data?.detail ||
  e.message ||
  "Please retry.";

// ==========================================
// LOCATION COORDINATES
// ==========================================

export const coords = (p) =>
  [p.latitude, p.longitude].join(",");

// ==========================================
// GOOGLE MAPS RESTAURANT LINK
// ==========================================

export const mapsLink = (p) =>
  "https://www.google.com/maps/search/?" +
  new URLSearchParams({
    api: 1,
    query: coords(p),

    ...(p.id.startsWith("google-")
      ? {
          query_place_id: p.id.slice(7),
        }
      : {}),
  });

// ==========================================
// GOOGLE MAPS JOURNEY NAVIGATION
// ==========================================

export function navigate(start, end, stops, mode) {
  const way = stops.map(coords);

  return (
    "https://www.google.com/maps/dir/?" +
    new URLSearchParams({
      api: 1,

      origin: coords(start),

      destination: coords(end),

      travelmode: {
        car: "driving",
        bike: "two-wheeler",
        walking: "walking",
      }[mode],

      ...(way.length
        ? {
            waypoints: way.join("|"),
          }
        : {}),
    })
  );
}