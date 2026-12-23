import React, {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  Utensils,
  Bookmark,
  MapPin,
  Map as MapIcon,
  Search,
  Navigation,
  Share2,
} from "lucide-react";

import {
  call,
  errorText,
  mapsLink,
} from "./service";

import WalkMap from "./WalkMaps";
import WalkLoader from "./WalkLoader";
import Planner from "./Planner.jsx";

import "./walk.css";

import {
  Photo,
  Select,
  GPS,
  Results,
  share,
  price,
} from "./Shared";


/* ============================================================
   RESTAURANT PREVIEW
============================================================ */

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

        <button onClick={() => save([p])}>
          <Bookmark />
          Save
        </button>

        <button onClick={() => share(mapsLink(p))}>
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


/* ============================================================
   DEFAULT RESTAURANT FILTERS
============================================================ */

const defaults = {
  radius: 3,
  diet: "all",
  open: false,
  kind: "All",
  rating: 0,
  budget: 0,
};


/* ============================================================
   NEAR ME
============================================================ */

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


  /* ==========================================================
     RESET SEARCH
  ========================================================== */

  function reset() {
    request.current?.abort();

    loading(false);
    result(null);
    warn("");

    setPage(0);
    pick(null);
  }


  useEffect(() => {
    return () => request.current?.abort();
  }, []);


  /* ==========================================================
     FIND NEARBY RESTAURANTS
  ========================================================== */

  async function find(
    q = term,
    opts = f,
    center = location
  ) {
    reset();

    if (!center.trim()) {
      return warn("Use GPS or enter an area and city.");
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
          warn("Some matches could not be loaded.");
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


  /* ==========================================================
     APPLY RESTAURANT FILTERS
  ========================================================== */

  const rows = (data?.places || []).filter(
    (p) =>
      (!+f.rating || p.rating >= +f.rating) &&
      (!+f.budget || (p.cost && p.cost <= +f.budget)) &&
      (f.kind === "All" || p.kind === f.kind)
  );


  /* ==========================================================
     SORT RESTAURANTS
  ========================================================== */

  if (sort === "Nearest") {
    rows.sort((a, b) => a.km - b.km);
  }

  if (sort === "Rating") {
    rows.sort((a, b) => b.rating - a.rating);
  }

  if (sort === "Price") {
    rows.sort(
      (a, b) =>
        (a.cost || Infinity) -
        (b.cost || Infinity)
    );
  }


  /* ==========================================================
     PAGINATION - MAXIMUM FIVE RESTAURANTS
  ========================================================== */

  const visible = rows.slice(
    page * 5,
    page * 5 + 5
  );

  const focus =
    visible.find((p) => p.id === id) ||
    visible[0];


  /* ==========================================================
     UPDATE FILTERS
  ========================================================== */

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


  const control = (k, title, options) => (
    <Select
      title={title}
      options={options}
      value={f[k]}
      onChange={(v) => update(k, v)}
    />
  );


  return (
    <>

      {/* ======================================================
          SEARCH SECTION
      ====================================================== */}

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


          {/* LOCATION INPUT */}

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
            placeholder="Dish or restaurant"
            value={term}
            onChange={(e) => {
              reset();
              type(e.target.value);
            }}
          />


          {/* SEARCH BUTTON */}

          <button
            className="wcta"
            disabled={busy}
          >
            <Search />
            Find food
          </button>

        </div>


        {/* POPULAR FOOD OPTIONS */}

        <div className="wrow chips">

          Popular{" "}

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


      {/* ======================================================
          NEAR ME MAIN LAYOUT
      ====================================================== */}

      <div className="wnear">


        {/* ====================================================
            LEFT SIDE FILTERS
        ==================================================== */}

        <aside className="wbox filters">

          <h2>Filters</h2>


          {/* SEARCH RADIUS */}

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


          {/* RESTAURANT RATING */}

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
            />{" "}
            Open now
          </label>


          {/* RESET FILTERS */}

          <button
            onClick={() => {
              filter(defaults);

              if (data || busy) {
                find(term, defaults);
              }
            }}
          >
            Reset filters
          </button>

        </aside>


        {/* ====================================================
            CENTER RESTAURANT RESULTS
        ==================================================== */}

        <section className="wbox">

          <div className="wrow">

            <h2 className="grow">
              {term || "Food"} nearby
            </h2>


            {/* SORT OPTIONS */}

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


          {/* LOADING AND ERROR MESSAGE */}

          <p role="status">
            {busy ? "Searching…" : msg}
          </p>


          {/* RESTAURANT LIST */}

          {data ? (
            <>

              <Results
                rows={rows}
                focus={focus}
                page={page}
                setPage={setPage}
                onFocus={(p) => pick(p.id)}
              />


              {/* NO MATCHING RESTAURANTS */}

              {!rows.length && (
                <div className="wrow">

                  {+f.radius < 10 && (
                    <button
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
                Choose your location and search for a dish.
              </p>
            )
          )}

        </section>


        {/* ====================================================
            RIGHT SIDE GOOGLE MAP
        ==================================================== */}

        <div>

          <WalkMap
            center={data?.center}
            places={visible}
            radius={+f.radius}
            active={focus?.id}
            onPick={(p) => pick(p.id)}
          />


          {/* SELECTED RESTAURANT PREVIEW */}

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


/* ============================================================
   LOCAL STORAGE
============================================================ */

const storeKey = "foodkindl.walk.ids.v3";


/* ============================================================
   FOOD WALK DASHBOARD
============================================================ */

export default function FoodWalkDashboard() {
  const [visited, visit] = useState(false);
  const [plan, set] = useState(false);

  const [saved, show] = useState(false);

  const [status, note] = useState("");

  const [list, replace] = useState(() => {
    try {
      return (
        JSON.parse(
          localStorage.getItem(storeKey)
        ) || []
      );
    } catch {
      return [];
    }
  });


  /* ==========================================================
     SAVE JOURNEYS ON DEVICE
  ========================================================== */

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


  /* ==========================================================
     SAVE RESTAURANT OR MULTIPLE STOPS
  ========================================================== */

  function save(places, mode = "walking", end, start) {
    const ids = places.map((p) => p.id);

    persist(
      [
        {
          ids,
          mode,
          originId: start?.place_id || undefined,
          destinationId: end?.place_id || undefined,
        },

        ...list.filter(
          (x) => x.ids.join() !== ids.join()
        ),
      ].slice(0, 20)
    );
  }


  /* ==========================================================
     RESTORE SAVED JOURNEY
  ========================================================== */

  async function restore(x) {
    try {
      const { places } = await call("restore", {
        ids: x.ids,
      });

      if (x.destinationId) {
        const params = new URLSearchParams({
          api: 1, destination: "place_id:" + x.destinationId,
          destination_place_id: x.destinationId,
          ...(x.originId ? { origin: "place_id:" + x.originId, origin_place_id: x.originId } : {}),
          waypoints: places.map(p => p.name).join("|"),
          travelmode: {car:"driving",walking:"walking",bike:"two-wheeler"}[x.mode],
        });
        if (places.every(p => p.id.startsWith("google-")))
          params.set("waypoint_place_ids",places.map(p => p.id.slice(7)).join("|"));
        window.location.assign("https://www.google.com/maps/dir/?" + params);
        return;
      }
      const url =
        places.length === 1
          ? mapsLink(places[0])
          : "https://www.google.com/maps/dir/?" +
            new URLSearchParams({
              api: 1,

              destination: places.at(-1).name,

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


  /* ==========================================================
     MAIN DASHBOARD UI
  ========================================================== */

  return (
    <main className="foodwalk3">

      <div className="wwrap">


        {/* ====================================================
            HEADER
        ==================================================== */}

        <header className="wrow">


          {/* EXISTING FOODKINDL LOGO */}

          <a
            href="/"
            className="brand grow"
          >
            <img
              src="/images/icon.png"
              alt="FoodKindl"
              style={{
                height: 44,
                maxWidth: 150,
                objectFit: "contain",
              }}
              onError={(e) => {
                e.currentTarget.style.display = "none";

                e.currentTarget.nextElementSibling.hidden =
                  false;
              }}
            />

            <span hidden>
              <Utensils />
              FoodKindl
            </span>

          </a>


          {/* SAVED JOURNEYS */}

          <button onClick={() => show(!saved)}>
            <Bookmark />
            Saved journeys
          </button>

        </header>


        {/* ====================================================
            STATUS MESSAGE
        ==================================================== */}

        {status && (
          <button onClick={() => note("")}>
            {status} ×
          </button>
        )}


        {/* ====================================================
            SAVED JOURNEYS LIST
        ==================================================== */}

        {saved && (
          <section className="wbox">

            Saved food stops on this device · excludes
            private start and end locations

            {list.map((x, i) => (
              <div
                className="wrow"
                key={i}
              >

                <button onClick={() => restore(x)}>
                  Open #{i + 1} · {x.ids.length} stop(s)
                  in Google Maps
                </button>

                <button
                  onClick={() =>
                    persist(
                      list.filter((y) => x !== y)
                    )
                  }
                >
                  Remove
                </button>

              </div>
            ))}

          </section>
        )}


        {/* ====================================================
            NAVIGATION TABS
        ==================================================== */}

        <nav className="wrow">


          {/* NEAR ME */}

          <button
            aria-pressed={!plan}
            onClick={() => set(false)}
          >
            <MapPin />
            Near me
          </button>


          {/* PLAN A FOOD WALK */}

          <button
            aria-pressed={plan}
            onClick={() => { visit(true); set(true); }}
          >
            <MapIcon />
            Food Trails
          </button>

        </nav>


        {/* ====================================================
            NEAR ME CONTENT
        ==================================================== */}

        <div hidden={plan}>

          <Nearby save={save} />

        </div>


        {/* ====================================================
            PLAN A FOOD WALK WITH KINDLI
        ==================================================== */}

        <div hidden={!plan}>

          {visited && (
            <WalkLoader title="Food Trails">
              <Planner save={save} active={plan} />
            </WalkLoader>
          )}

        </div>

      </div>

    </main>
  );
}