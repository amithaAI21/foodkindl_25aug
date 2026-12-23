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
    throw new Error(
      "Check the Food Walk API base URL."
    );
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
   PRESERVE START, RESTAURANTS AND DESTINATION PLACE IDS
============================================================ */

export function navigate(start, end, stops, mode) {

  // ----------------------------------------------------------
  // EXTRACT GOOGLE PLACE IDS FROM SELECTED RESTAURANTS
  // ----------------------------------------------------------

  const ids = stops.map(
    (p) =>
      p.place_id ||
      (p.id?.startsWith("google-")
        ? p.id.slice(7)
        : "")
  );


  // ----------------------------------------------------------
  // CHECK WHETHER ALL RESTAURANTS HAVE GOOGLE PLACE IDS
  // ----------------------------------------------------------

  const named =
    ids.length > 0 && ids.every(Boolean);


  // ----------------------------------------------------------
  // PRESERVE RESTAURANT NAMES AND JOURNEY ORDER
  // ----------------------------------------------------------

  const way = stops.map((p) =>
    named && p.name
      ? p.name
      : coords(p)
  );


  // ----------------------------------------------------------
  // GENERATE GOOGLE MAPS DIRECTIONS URL
  // ----------------------------------------------------------

  return (
    "https://www.google.com/maps/dir/?" +

    new URLSearchParams({

      api: 1,


      // ------------------------------------------------------
      // STARTING LOCATION
      // Example: Nagasandra, Bengaluru
      // ------------------------------------------------------

      origin:
        start.place_id && start.name
          ? start.name
          : coords(start),


      // Preserve exact starting Google Place ID

      ...(start.place_id
        ? {
            origin_place_id: start.place_id,
          }
        : {}),


      // ------------------------------------------------------
      // DESTINATION LOCATION
      // Example: Gopalan Global Axis, Whitefield
      // ------------------------------------------------------

      destination:
        end.place_id && end.name
          ? end.name
          : coords(end),


      // Preserve exact destination Google Place ID

      ...(end.place_id
        ? {
            destination_place_id: end.place_id,
          }
        : {}),


      // ------------------------------------------------------
      // SELECTED RESTAURANT GOOGLE PLACE IDS
      // ------------------------------------------------------

      ...(named
        ? {
            waypoint_place_ids: ids.join("|"),
          }
        : {}),


      // ------------------------------------------------------
      // TRAVEL MODE
      // ------------------------------------------------------

      travelmode: {
        car: "driving",
        bike: "two-wheeler",
        walking: "walking",
      }[mode],


      // ------------------------------------------------------
      // RESTAURANTS IN SELECTED JOURNEY ORDER
      // ------------------------------------------------------

      ...(way.length
        ? {
            waypoints: way.join("|"),
          }
        : {}),

    })
  );
}