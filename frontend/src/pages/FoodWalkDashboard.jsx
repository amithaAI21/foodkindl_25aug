import React, { useState, useEffect, useRef } from "react";

import {
  Bookmark,
  MapPin,
  Map as MapIcon,
  Search,
  Navigation,
  Share2,
} from "lucide-react";

import { call, errorText, mapsLink } from "./service";
import WalkMap from "./WalkMaps";
import Planner from "./Planner";

import "./walk.css";

import {
  Photo,
  Select,
  GPS,
  Results,
  share,
  price,
} from "./Shared";


// ============================================================
// RESTAURANT PREVIEW
// ============================================================

function Preview({ p, save }) {
  const [details, set] = useState();
  const [err, warn] = useState("");

  return (
    <section className="wbox">
      <div className="wrow">
        <Photo p={p} />

        <div className="grow">
          <h2>{p.name}</h2>

          <p>
            {p.opened == null
              ? "Hours unknown"
              : p.opened
              ? "Open now"
              : "Closed now"}{" "}
            · {p.km} km · {price(p)}
          </p>

          <small>{p.address}</small>
        </div>
      </div>

      {/* RESTAURANT DETAILS */}

      <details
        onToggle={async (e) => {
          if (!e.target.open || details) return;

          try {
            set(await call("details", p));
            warn("");
          } catch (e) {
            warn(errorText(e));
          }
        }}
      >
        <summary>View details</summary>

        {err ||
          (!details ? (
            "Loading…"
          ) : (
            <>
              <p>
                {details.phone} ·{" "}
                {details.review_count ?? "—"} ratings
              </p>

              {details.opening_hours?.map((x) => (
                <div key={x}>{x}</div>
              ))}

              {/^https?:/.test(details.website) && (
                <a
                  href={details.website}
                  target="_blank"
                  rel="noreferrer"
                >
                  Restaurant website
                </a>
              )}
            </>
          ))}
      </details>

      {/* RESTAURANT ACTIONS */}

      <div className="wrow">
        <button
          type="button"
          onClick={() => save([p])}
        >
          <Bookmark />
          Save
        </button>

        <button
          type="button"
          onClick={() => share(mapsLink(p))}
        >
          <Share2 />
          Share
        </button>

        <a
          className="wcta"
          href={mapsLink(p)
            .replace("/search/", "/dir/")
            .replace("query=", "destination=")
            .replace(
              "query_place_id",
              "destination_place_id"
            )}
          target="_blank"
          rel="noreferrer"
        >
          <Navigation />
          Directions
        </a>
      </div>
    </section>
  );
}


// ============================================================
// DEFAULT FILTERS
// ============================================================

const defaults = {
  radius: 3,
  diet: "all",
  open: false,
  kind: "All",
  rating: 0,
  budget: 0,
};


// ============================================================
// NEAR ME
// ============================================================

function Nearby({ save }) {
  const [location, loc] = useState("");
  const [term, type] = useState("");
  const [f, filter] = useState(defaults);
  const [data, result] = useState();
  const [msg, warn] = useState("");
  const [busy, loading] = useState(false);
  const [sort, order] = useState("Nearest");
  const [page, setPage] = useState(0);
  const [id, pick] = useState();

  const request = useRef();


  // ==========================================================
  // RESET SEARCH
  // ==========================================================

  function reset() {
    request.current?.abort();

    loading(false);
    result(null);
    warn("");
    setPage(0);
    pick(null);
  }


  // ==========================================================
  // CLEANUP API REQUESTS
  // ==========================================================

  useEffect(() => {
    return () => {
      request.current?.abort();
    };
  }, []);


  // ==========================================================
  // FIND NEARBY RESTAURANTS
  // ==========================================================

  async function find(
    q = term,
    opts = f,
    center = location
  ) {
    reset();

    if (!center.trim()) {
      return warn(
        "Use GPS or enter an area and city."
      );
    }

    const c = new AbortController();

    request.current = c;

    loading(true);

    try {
      const r = await call(
        "find",
        {
          center,
          term: q,
          ...opts,
        },
        c.signal
      );

      if (!c.signal.aborted) {
        result(r);

        if (r.partial) {
          warn(
            "Some matches could not be loaded."
          );
        }
      }
    } catch (e) {
      if (!c.signal.aborted) {
        warn(errorText(e));
      }
    } finally {
      if (!c.signal.aborted) {
        loading(false);
      }
    }
  }


  // ==========================================================
  // RESTAURANT FILTERING
  // ==========================================================

  const rows = (data?.places || []).filter(
    (p) =>
      (!+f.rating || p.rating >= +f.rating) &&
      (!+f.budget ||
        (p.cost && p.cost <= +f.budget)) &&
      (f.kind === "All" || p.kind === f.kind)
  );


  // ==========================================================
  // SORT RESTAURANTS
  // ==========================================================

  if (sort === "Nearest") {
    rows.sort((a, b) => a.km - b.km);
  }

  if (sort === "Rating") {
    rows.sort(
      (a, b) =>
        (b.rating ?? 0) - (a.rating ?? 0)
    );
  }

  if (sort === "Price") {
    rows.sort(
      (a, b) =>
        (a.cost ?? Infinity) -
        (b.cost ?? Infinity)
    );
  }


  // ==========================================================
  // PAGINATION — MAXIMUM 5 RESTAURANTS
  // ==========================================================

  const visible = rows.slice(
    page * 5,
    page * 5 + 5
  );

  const focus =
    visible.find((p) => p.id === id) ||
    visible[0];


  // ==========================================================
  // UPDATE FILTERS
  // ==========================================================

  function update(k, v) {
    const next = {
      ...f,
      [k]: v,
    };

    filter(next);
    setPage(0);
    pick(null);

    if (
      (data || busy) &&
      ["radius", "diet", "open"].includes(k)
    ) {
      find(term, next);
    }
  }


  // ==========================================================
  // REUSABLE DROPDOWN
  // ==========================================================

  const control = (k, title, options) => (
    <Select
      title={title}
      options={options}
      value={f[k]}
      onChange={(v) => update(k, v)}
    />
  );


  // ==========================================================
  // NEAR ME UI
  // ==========================================================

  return (
    <>
      {/* SEARCH SECTION */}

      <form
        className="wbox"
        onSubmit={(e) => {
          e.preventDefault();
          find();
        }}
      >
        <div className="wrow">
          <h1>Find food nearby</h1>

          {/* CURRENT LOCATION */}

          <GPS
            onSet={(v) => {
              loc(v);
              find(term, f, v);
            }}
          />

          {/* MANUAL LOCATION */}

          <input
            className="grow"
            aria-label="Area"
            placeholder="Area or city"
            value={location}
            onChange={(e) => {
              reset();
              loc(e.target.value);
            }}
          />

          {/* FOOD CRAVING */}

          <input
            className="grow"
            aria-label="Craving"
            placeholder="What are you craving?"
            value={term}
            onChange={(e) => {
              reset();
              type(e.target.value);
            }}
          />

          {/* SEARCH BUTTON */}

          <button
            type="submit"
            className="wcta"
            disabled={busy}
          >
            <Search />

            {busy ? "Searching…" : "Find food"}
          </button>
        </div>


        {/* POPULAR CRAVINGS */}

        <div className="wrow chips">
          <span>Popular</span>

          {[
            "Shawarma",
            "Biryani",
            "Dosa",
            "Coffee",
            "Pizza",
          ].map((x) => (
            <button
              type="button"
              key={x}
              aria-pressed={term === x}
              onClick={() => {
                type(x);
                find(x);
              }}
            >
              {x}
            </button>
          ))}
        </div>
      </form>


      {/* =====================================================
          THREE-COLUMN LAYOUT
      ===================================================== */}

      <div className="wnear">

        {/* ===================================================
            LEFT COLUMN — FILTERS
        =================================================== */}

        <aside className="wbox filters">
          <h2>Filters</h2>

          {/* RADIUS */}

          {control("radius", "Radius", {
            1: "1 km",
            3: "3 km",
            5: "5 km",
            10: "10 km",
          })}

          {/* BUDGET */}

          {control("budget", "Budget per person", {
            0: "Any budget",
            150: "₹150",
            200: "₹200",
            300: "₹300",
            500: "₹500",
            1000: "₹1,000",
          })}

          {/* FOOD PREFERENCE */}

          {control("diet", "Food preference", {
            all: "All food",
            veg: "Vegetarian",
            "non-veg": "Non-vegetarian",
          })}

          {/* RATING */}

          {control("rating", "Rating", {
            0: "Any rating",
            3: "3★ & up",
            4: "4★ & up",
            4.5: "4.5★ & up",
          })}

          {/* RESTAURANT TYPE */}

          {control("kind", "Restaurant type", {
            All: "All places",
            Restaurant: "Restaurant",
            Cafe: "Café",
            Bakery: "Bakery",
          })}

          {/* OPEN NOW */}

          <label>
            <input
              type="checkbox"
              checked={f.open}
              onChange={(e) =>
                update("open", e.target.checked)
              }
            />

            Open now
          </label>

          {/* RESET FILTERS */}

          <button
            type="button"
            onClick={() => {
              filter(defaults);
              setPage(0);
              pick(null);

              if (data || busy) {
                find(term, defaults);
              }
            }}
          >
            Reset filters
          </button>
        </aside>


        {/* ===================================================
            CENTRE COLUMN — RESTAURANT RESULTS
        =================================================== */}

        <section className="wbox">
          <div className="wrow">
            <h2 className="grow">
              {term || "Food"} nearby
            </h2>

            <Select
              title="Sort by"
              options={{
                Nearest: "Nearest",
                Relevance: "Relevance",
                Rating: "Rating",
                Price: "Price",
              }}
              value={sort}
              onChange={(v) => {
                order(v);
                pick(null);
                setPage(0);
              }}
            />
          </div>

          {/* SEARCH STATUS */}

          <p role="status">
            {busy ? "Searching…" : msg}
          </p>

          {data ? (
            <>
              <Results
                rows={rows}
                focus={focus}
                page={page}
                setPage={setPage}
                onFocus={(p) => pick(p.id)}
              />

              {/* NO RESULTS */}

              {!rows.length && (
                <div className="wrow">
                  {+f.radius < 10 && (
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          "radius",
                          +f.radius < 5 ? 5 : 10
                        )
                      }
                    >
                      Expand search
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      type("");
                      filter(defaults);
                      find("", defaults);
                    }}
                  >
                    All nearby places
                  </button>
                </div>
              )}
            </>
          ) : (
            !busy && (
              <p>
                Choose your location and search
                for a dish.
              </p>
            )
          )}
        </section>


        {/* ===================================================
            RIGHT COLUMN — MAP AND RESTAURANT PREVIEW
        =================================================== */}

        <div>
          <WalkMap
            center={data?.center}
            places={visible}
            radius={+f.radius}
            active={focus?.id}
            onPick={(p) => pick(p.id)}
          />

          {focus && (
            <Preview
              key={focus.id}
              p={focus}
              save={save}
            />
          )}
        </div>

      </div>
    </>
  );
}


// ============================================================
// LOCAL STORAGE KEY
// ============================================================

const storeKey = "foodkindl.walk.ids.v3";


// ============================================================
// MAIN FOOD WALK DASHBOARD
// ============================================================

export default function FoodWalkDashboard() {
  const [plan, set] = useState(false);
  const [saved, show] = useState(false);
  const [status, note] = useState("");

  const [list, replace] = useState(() => {
    try {
      const value = JSON.parse(
        localStorage.getItem(storeKey)
      );

      return Array.isArray(value)
        ? value.filter(
            (entry) =>
              Array.isArray(entry?.ids) &&
              entry.ids.length > 0 &&
              entry.ids.length <= 4 &&
              entry.ids.every(
                (id) => typeof id === "string"
              )
          )
        : [];
    } catch {
      return [];
    }
  });


  // ==========================================================
  // SAVE TO LOCAL STORAGE
  // ==========================================================

  function persist(next) {
    try {
      localStorage.setItem(
        storeKey,
        JSON.stringify(next)
      );

      replace(next);

      note("Updated on this device.");
    } catch {
      note("Device storage unavailable.");
    }
  }


  // ==========================================================
  // SAVE FOOD JOURNEY
  // ==========================================================

  function save(places, mode = "walking") {
    const ids = places.map((p) => p.id);

    persist(
      [
        { ids, mode },
        ...list.filter(
          (x) => x.ids.join() !== ids.join()
        ),
      ].slice(0, 20)
    );
  }


  // ==========================================================
  // RESTORE SAVED FOOD JOURNEY
  // ==========================================================

  async function restore(x) {
    try {
      const { places } = await call(
        "restore",
        {
          ids: x.ids,
        }
      );

      const url =
        places.length === 1
          ? mapsLink(places[0])
          : "https://www.google.com/maps/dir/?" +
            new URLSearchParams({
              api: 1,

              destination:
                places.at(-1).name,

              destination_place_id:
                places.at(-1).id.slice(7),

              waypoints: places
                .slice(0, -1)
                .map((p) => p.name)
                .join("|"),

              waypoint_place_ids: places
                .slice(0, -1)
                .map((p) => p.id.slice(7))
                .join("|"),

              travelmode: {
                car: "driving",
                walking: "walking",
                bike: "two-wheeler",
              }[x.mode],
            });

      window.location.assign(url);
    } catch (e) {
      note(errorText(e));
    }
  }


  // ==========================================================
  // MAIN DASHBOARD UI
  // ==========================================================

  return (
    <main className="foodwalk3">
      <div className="wwrap">

        {/* ===================================================
            HEADER — EXISTING FOODKINDL LOGO
        =================================================== */}

        <header
          className="wrow"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: "8px",
            paddingBottom: "8px",
          }}
        >

          {/* FOODKINDL LOGO */}

          <a
            href="/"
            className="brand foodwalk-logo"
            aria-label="FoodKindl home"
            style={{
              display: "inline-flex",
              alignItems: "center",
              flex: "1 1 70px",
              margin: 0,
              marginRight: "auto",
              justifyContent: "flex-start",
              background: "transparent",
              border: "none",
              padding: 0,
              textDecoration: "none",
            }}
          >
            <img
              src="public/images/icon.webp"
              alt="FoodKindl"
              style={{
                display: "block",
                height: "clamp(36px, 5vw, 52px)",
                width: "auto",
                maxWidth: "min(100%, 180px)",
                objectFit: "contain",
                objectPosition: "left center",
              }}
              onError={(e) => {
                e.currentTarget.hidden = true;

                e.currentTarget.style.display =
                  "none";

                e.currentTarget.nextElementSibling.hidden =
                  false;
              }}
            />

            {/* FALLBACK IF LOGO IS UNAVAILABLE */}

            <span
              hidden
              style={{
                fontSize:
                  "clamp(13px, 3vw, 24px)",
              }}
            >
              FoodKindl
            </span>
          </a>


          {/* SAVED JOURNEYS */}

          <button
            type="button"
            aria-expanded={saved}
            onClick={() =>
              show((prev) => !prev)
            }
            style={{
              fontSize:
                "clamp(13px, 2vw, 16px)",
              paddingInline: "8px",
            }}
          >
            <Bookmark aria-hidden="true" />
            Saved journeys
          </button>


          {/* SIGN IN */}

          <a
            href="/login"
            style={{
              fontSize:
                "clamp(13px, 2vw, 16px)",
              paddingInline: "8px",
            }}
          >
            Sign in
          </a>

        </header>


        {/* ===================================================
            STATUS MESSAGE
        =================================================== */}

        {status && (
          <button
            type="button"
            onClick={() => note("")}
          >
            {status} ×
          </button>
        )}


        {/* ===================================================
            SAVED JOURNEYS PANEL
        =================================================== */}

        {saved && (
          <section className="wbox">
            <h2>Saved journeys</h2>

            <small>
              Saved food stops on this device.
              Private start and end locations
              are excluded.
            </small>

            {!list.length && (
              <p>No saved journeys yet.</p>
            )}

            {list.map((x, i) => (
              <div
                className="wrow"
                key={i}
              >
                <button
                  type="button"
                  onClick={() => restore(x)}
                >
                  Open #{i + 1} ·{" "}
                  {x.ids.length} stop(s) in
                  Google Maps
                </button>

                <button
                  type="button"
                  onClick={() =>
                    persist(
                      list.filter(
                        (y) => x !== y
                      )
                    )
                  }
                >
                  Remove
                </button>
              </div>
            ))}
          </section>
        )}


        {/* ===================================================
            FOOD WALK NAVIGATION
        =================================================== */}

        <nav
          className="wrow"
          aria-label="Food Walk navigation"
        >

          {/* NEAR ME */}

          <button
            type="button"
            aria-pressed={!plan}
            onClick={() => set(false)}
          >
            <MapPin />
            Near Me
          </button>


          {/* PLAN A FOOD WALK */}

          <button
            type="button"
            aria-pressed={plan}
            onClick={() => set(true)}
          >
            <MapIcon />
            Plan a Food Walk
          </button>

        </nav>


        {/* ===================================================
            NEAR ME PAGE
        =================================================== */}

        <div hidden={plan}>
          <Nearby save={save} />
        </div>


        {/* ===================================================
            PLAN A FOOD WALK WITH KINDLI
        =================================================== */}

        <div hidden={!plan}>
          <Planner
            save={save}
            active={plan}
          />
        </div>

      </div>
    </main>
  );
}