import api from "../api";

/* ============================================================
   FOOD WALK API BASE
============================================================ */

const base = "/foodwalk/planner/";


/* ============================================================
   FOOD WALK API REQUESTS
============================================================ */

export async function call(action, body, signal) {
  const res =
    action === "details"
      ? await api.get(base + "details/", {
          params: {
            place_id: body.id.slice(7),
          },
          signal,
        })
      : await api.post(
          base + action + "/",
          body,
          {
            signal,
            timeout: 55000,
          }
        );

  if (res.data?.error) {
    throw new Error(res.data.error);
  }

  if (!res.data || typeof res.data !== "object") {
    throw new Error("Check the Food Walk API base URL.");
  }

  return res.data;
}


/* ============================================================
   ERROR HANDLING
============================================================ */

export const errorText = (e) =>
  e.response?.data?.error ||
  e.response?.data?.detail ||
  e.message ||
  "Please retry.";


/* ============================================================
   LOCATION COORDINATES
============================================================ */

export const coords = (p) =>
  [p.latitude, p.longitude].join(",");


/* ============================================================
   GOOGLE MAPS RESTAURANT LINK
============================================================ */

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


/* ============================================================
   GOOGLE MAPS JOURNEY NAVIGATION
   WITH RESTAURANT AND DESTINATION PLACE IDS
============================================================ */

export function navigate(start, end, stops, mode) {

  // Extract Google Place IDs from selected restaurants

  const ids = stops.map(
    (p) =>
      p.place_id ||
      (p.id?.startsWith("google-")
        ? p.id.slice(7)
        : "")
  );


  // Verify that every restaurant has a Google Place ID

  const named =
    ids.length > 0 && ids.every(Boolean);


  // Use restaurant names when Place IDs are available
  // Otherwise use latitude and longitude

  const way = stops.map((p) =>
    named && p.name
      ? p.name
      : coords(p)
  );


  // Generate Google Maps directions URL

  return (
    "https://www.google.com/maps/dir/?" +
    new URLSearchParams({
      api: 1,

      // Starting location

      origin: coords(start),

      // Destination location

      destination:
        end.place_id && end.name
          ? end.name
          : coords(end),

      // Exact destination Google Place ID

      ...(end.place_id
        ? {
            destination_place_id: end.place_id,
          }
        : {}),

      // Exact restaurant Google Place IDs

      ...(named
        ? {
            waypoint_place_ids: ids.join("|"),
          }
        : {}),

      // Travel mode

      travelmode: {
        car: "driving",
        bike: "two-wheeler",
        walking: "walking",
      }[mode],

      // Selected food stops in journey order

      ...(way.length
        ? {
            waypoints: way.join("|"),
          }
        : {}),
    })
  );
}