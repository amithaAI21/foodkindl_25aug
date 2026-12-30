import { resolveOrigin } from "./origin.mjs";
import { hasAxis, officeName, validAxis } from "./office.mjs";
import React, { useEffect, useState, useRef } from "react";
import { Mic, Send, Sparkles } from "lucide-react";
import { errorText, navigate, mapsLink } from "./service";
import { call } from "./partnerService";
import { number, partnerOpenAt } from "./partnerLogic";
import {
  PartnerBadge, PartnerPhoto, PartnerMenuLine, PartnerMenuPreview,
} from "./PartnerCards";
import { Select, share, price } from "./Shared";
import {
  clock,
  mins,
  mealAt,
  meals,
  slim,
  anchor,
  timeline,
  cleanKindli,
  parseCommand,
  departure,
  atTime,
} from "./engine.mjs";
import LocationField from "./LocationField.jsx";
import WalkMap, { maps } from "./WalkMaps.jsx";
import "./route-design.css";
// Partner restaurants publish their daily schedule through the public menu API.
// Evaluate opening hours at the planned arrival, not the current search time.
function opensAt(place, timestamp) {
  if (place.is_foodkindl_partner === true) {
    const partnerStatus = partnerOpenAt(place, timestamp);
    if (partnerStatus !== null) return partnerStatus;
  }
  return atTime(place.periods, timestamp);
}

const now = new Date();
const blank = (time, meal = mealAt(time)) => ({
  meal,
  dish: "",
  stay: 15,
  auto: true,
});
const initial = clock(now.getHours() * 60 + now.getMinutes());
const prompts = [
  "Near TVS Electronic City. Find breakfast under ₹200 by car.",
  "Plan a three-stop food walk under ₹500.",
  "Find Kerala meals and coffee on my way to Whitefield.",
];

function Kindli({ apply, active, context, quick }) {
  const [last, remember] = useState("");
  const [text, write] = useState(""),
    [answer, say] = useState(""),
    [record, toggle] = useState(false);
  const mic = useRef();
  useEffect(
    () => () => {
      if (mic.current) {
        mic.current.onresult = null;
        mic.current.abort();
      }
    },
    [active],
  );
  function voice() {
    if (record) {
      mic.current?.stop();
      return;
    }
    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition)
      return say("Voice input unavailable here. Type a message instead.");
    try {
      const r = (mic.current = new Recognition());
      r.lang = "en-IN";
      r.onresult = (e) => write(e.results[0][0].transcript);
      r.onerror = () =>
        say("Voice input failed. Check permission or type instead.");
      r.onend = () => toggle(false);
      r.start();
      toggle(true);
    } catch {
      say("Could not start the microphone.");
    }
  }
  return (
    <aside className="wbox kind">
      <h1>
        <Sparkles /> Ask Kindli
      </h1>
      {context && (
        <>
          <p>{context}</p>
          {quick}
        </>
      )}
      {last && <p>{last}</p>}
      {answer && <p role="status">{answer}</p>}{" "}
      <details open={!context}>
        <summary>Try asking</summary>
        {prompts.map((x) => (
          <button
            className="pill"
            key={x}
            onClick={() => {
              remember(x);
              say(apply(x));
            }}
          >
            {x}
          </button>
        ))}
      </details>
      <form
        className="wrow"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) {
            remember(cleanKindli(text));
            say(apply(text));
            write("");
          }
        }}
      >
        <input
          className="grow"
          aria-label="Kindli message"
          placeholder="Ask Kindli…"
          value={text}
          onChange={(e) => write(e.target.value)}
        />
        <button
          type="button"
          aria-label={record ? "Stop listening" : "Tap to speak"}
          aria-pressed={record}
          onClick={voice}
        >
          <Mic />
        </button>
        <button className="wcta" aria-label="Send">
          <Send />
        </button>
      </form>
    </aside>
  );
}
export default function Planner({ save, active }) {
  const [trip, change] = useState({
    start: "",
    end: "",
    mode: "walking",
    leave: initial,
    by: "",
    budget: 1000,
    extra: 10,
    diet: "all",
    rating: 0,
    kind: "",
    hours: false,
  });
  const [rows, edit] = useState([blank(mins(initial))]),
    [base, setBase] = useState(),
    [route, setRoute] = useState(),
    [results, show] = useState(),
    [page, setPage] = useState(0),
    [focus, select] = useState(),
    [message, note] = useState(""),
    [pending, busy] = useState(false);
  const [cheap, setCheap] = useState(false);
  const [partnersOnly, setPartnersOnly] = useState(false);
  const [revision, bump] = useState(0);
  const [preview, setPreview] = useState(null);
  const [view, setView] = useState("all");
  const [filters, expand] = useState(false);
  const review = useRef(null);
  const ctrl = useRef();
  useEffect(() => () => ctrl.current?.abort(), []);
  const chosen = rows.filter((x) => x.place),
    places = chosen.map((x) => x.place);
  const total = places.reduce((a, p) => a + (number(p.cost) ?? 0), 0),
    unknown = places.some((p) => number(p.cost) == null);
  const start = mins(trip.leave),
    deadline = trip.by
      ? mins(trip.by) + (mins(trip.by) < start ? 1440 : 0)
      : null;
  const times = route && timeline(start, route.legs, chosen);
  const link = route && navigate(route.start, route.end, places, trip.mode);
  function invalidate(clearBase = false) {
    ctrl.current?.abort();
    busy(false);
    show(null);
    setView("all");
    setPreview(null);
    setRoute(null);
    note("");
    select(null);
    if (clearBase) setBase(null);
  }
  function adjust(t) {
    const reroute =
      t.start !== trip.start || t.startId !== trip.startId ||
      t.end !== trip.end ||
      t.endId !== trip.endId ||
      t.mode !== trip.mode;
    const retime = t.leave !== trip.leave;
    const updated = rows.map((x, i) => ({
      ...x,
      place: reroute ? null : x.place,
      meal: retime && x.auto ? mealAt(mins(t.leave) + i * 45) : x.meal,
    }));
    invalidate(reroute || retime);
    change(t);
    edit(updated);
    if (!reroute && route && !retime) {
      setRoute(route);
      setView(view === "options" ? "all" : view);
    }
    if (retime && !reroute && chosen.length) {
      const c = (ctrl.current = new AbortController());
      busy(true);
      (async () => {
        try {
          const b = await compute([], c.signal, null, t);
          const r = await compute(updated, c.signal, b, t);
          if (c.signal.aborted) return;
          setBase(b);
          setRoute(r);
          const stops = updated.filter((x) => x.place);
          const eta = timeline(mins(t.leave), r.legs, stops).eta;
          edit(
            updated.map((x) =>
              x.place && x.auto
                ? { ...x, meal: mealAt(eta[stops.indexOf(x)]) }
                : x,
            ),
          );
        } catch (e) {
          if (!c.signal.aborted)
            note(errorText(e) + " Update arrival to retry.");
        } finally {
          if (!c.signal.aborted) busy(false);
        }
      })();
    }
  }
  function setTrip(k, v) {
    adjust({ ...trip, [k]: v });
  }
  function patch(i, delta) {
    invalidate();
    edit(
      rows.map((x, j) =>
        i === j
          ? {
              ...x,
              ...delta,
              auto: "stay" in delta ? x.auto : false,
              ...("stay" in delta ? {} : { place: null }),
            }
          : x,
      ),
    );
  }
  function apply(text) {
    text = cleanKindli(text);
    const normalized = text
      .trim()
      .replace(/\bmidnight\b/gi, "12 AM")
      .replace(
        /\b([01]?\d|2[0-3]):([0-5]\d)\b(?!\s*(?:am|pm))/gi,
        (_, h, m) => (+h % 12 || 12) + ":" + m + (+h >= 12 ? " PM" : " AM"),
      );
    const preset = prompts.findIndex(
      (prompt) =>
        prompt.slice(0, -1).toLowerCase() ===
        normalized.replace(/[.!?]+$/, "").toLowerCase(),
    );
    const { changes, items } = parseCommand(normalized);
    if (preset === 0)
      Object.assign(changes, { by: "09:00", budget: 200, count: 1 });
    if (preset === 1) Object.assign(changes, { count: 3, budget: 500 });
    if (preset === 2) Object.assign(changes, { end: "Whitefield", count: 2 });
    if (
      /food walk/i.test(text) &&
      !/(?:on foot|walking|by foot)/i.test(text) &&
      changes.mode === "walking"
    )
      delete changes.mode;
    const t = { ...trip, ...changes };
    delete t.count;
    if (t.start !== trip.start) {
      if (trip.startId && /^nagasandra$/i.test(t.start) && /^nagasandra,/i.test(trip.start)) t.start = trip.start;
      else delete t.startId;
    }
    if (t.end !== trip.end) delete t.endId;
    if (changes.leave && !changes.by && t.by === t.leave) t.by = "";
    if (
      !items.length &&
      Object.keys(changes).every((k) => k === "budget") &&
      /^(?:[a-z '-]+)(?:\s+(?:below|under|within)\s*₹?\d+)?$/i.test(
        text.trim(),
      ) &&
      !/\b(?:office|leave|reach|from|to|car|bike|walk|budget|plan|help)\b/i.test(
        text,
      )
    ) {
      const dish = text
        .trim()
        .split(/\s+(?:below|under|within)\b/i)[0]
        .replace(/^(?:find|i want|i need)\s+/i, "");
      if (dish) items.push({ dish, meal: rows[open < 0 ? 0 : open].meal });
    }
    if (!Object.keys(changes).length && !items.length)
      return "Try “shawarma for dinner”.";
    if (t.budget <= 0 || t.rating > 5 || t.extra > 180 || t.extra === 0)
      return "Check the budget, rating and detour.";
    const filterChange = [
      "budget",
      "extra",
      "kind",
      "rating",
      "diet",
      "hours",
    ].some((k) => k in changes);
    if (filterChange) expand(true);
    if (!items.length && !changes.count) {
      const reset =
        chosen.length &&
        (trip.start !== t.start || trip.end !== t.end || trip.mode !== t.mode);
      if (
        reset &&
        !window.confirm("Changing the route clears selected stops. Continue?")
      )
        return "No changes made.";
      adjust(t);
      if (changes.leave && changes.by)
        return (
          "Leave at " +
          label(mins(t.leave)) +
          " · Reach by " +
          label(mins(t.by)) +
          (mins(t.by) < mins(t.leave) ? " next day" : "") +
          (filterChange ? " · Filters updated" : "")
        );
      if (!t.end && /office/i.test(text)) return "Enter your office location.";
      return "Plan updated.";
    }
    if (items.length > 4) return "Choose up to four meals.";
    let list = changes.count
      ? Array.from({ length: changes.count }, (_, i) =>
          blank(mins(t.leave) + 45 * i),
        )
      : rows.map((x, i) => ({
          ...x,
          place: null,
          meal: x.auto ? mealAt(mins(t.leave) + 45 * i) : x.meal,
        }));
    if (
      items.length > 1 &&
      !changes.count &&
      list.every((x) => x.auto && !x.dish)
    )
      list = [];
    if (preset === 2) {
      list[0].dish = "Kerala meals";
      list[1].dish = "Coffee";
    }
    // Remove a bogus meal row persisted in an earlier form after copying UI text.
    if (items.length)
      list = list.filter(
        (x) => !/^what are you craving\??$/i.test(x.dish.trim()),
      );
    const used = new Set();
    for (const item of items) {
      let i = list.findIndex((x, j) => !used.has(j) && x.meal === item.meal);
      if (i < 0)
        i = list.findIndex((x, j) => !used.has(j) && x.auto && !x.dish);
      if (i < 0) i = list.length;
      if (i >= 4) return "Choose up to four meals.";
      used.add(i);
      list[i] = { ...(list[i] || blank(mins(t.leave))), ...item, auto: false };
    }
    if (
      chosen.length &&
      !window.confirm("Update preferences and clear chosen restaurants?")
    )
      return "No changes made.";
    invalidate(true);
    change(t);
    edit(list);
    if (changes.end && changes.leave)
      return [
        t.end,
        "Leave at " + label(mins(t.leave)),
        t.by ? "Reach by " + label(mins(t.by)) : "",
        ...items.map((x) => x.meal),
      ]
        .filter(Boolean)
        .join(" · ");
    if (preset === 0)
      return t.end
        ? "Confirm your office destination and departure time."
        : "Enter your office location and check your departure time.";
    if (!t.end && /office/i.test(text)) return "Enter your office location.";
    return !t.start ? "Choose a starting point." : "Plan updated.";
  }
  async function task(fn) {
    ctrl.current?.abort();
    const c = (ctrl.current = new AbortController());
    busy(true);
    note("");
    try {
      if (!trip.start.trim())
        throw Error("Choose a starting point or use current location.");
      if (deadline !== null && deadline <= start)
        throw Error("Choose different departure and arrival times.");
      if (+trip.budget <= 0) throw Error("Enter a positive budget.");
      await fn(c.signal);
    } catch (e) {
      if (!c.signal.aborted) note(errorText(e));
    } finally {
      if (!c.signal.aborted) busy(false);
    }
  }
  async function compute(list, signal, b, config = trip) {
    const origin = b?.start || await resolveOrigin(config.start, config.startId, maps);
    signal.throwIfAborted();
    const endpoint = b?.end || (await officePoint(config.end, config.endId));
    signal.throwIfAborted();
    const args = {
      start: origin || resolveArea(config.start),
      end: endpoint || resolveArea(config.end),
      travel_mode: config.mode,
      departure: departure(config.leave).toISOString(),
      // Do not send full menus/photos in the route calculation request.
      // Keep the stop ID, place_id, coordinates and existing route fields intact.
      stops: list.filter((x) => x.place).map((x) => {
        const {
          menu_items, matching_menu_items, matched_dish,
          partner_image_url, partner_restaurant_image_url,
          ...stop
        } = x.place;
        return stop;
      }),
    };
    const r = await call("plan", args, signal);
    signal.throwIfAborted();
    const startName = origin?.name || r.start.name || config.start;
    const endName = endpoint?.name || r.end.name || config.end || startName;
    return {
      ...r,
      start: { ...r.start, ...origin, name: startName },
      end: { ...r.end, ...endpoint, name: endName, place_id: endpoint?.place_id || r.end.place_id },
    };
  }
  async function baseline(signal) {
    if (base) return base;
    const original = await compute([], signal);
    setBase(original);
    return original;
  }
  function find(i) {
    task(async (signal) => {
      show(null);
      select(null);
      const b = await baseline(signal);
      await loadOptions(i, rows, b, signal);
    });
  }
  async function loadOptions(
    i,
    stopsSoFar,
    b,
    signal,
    warning = "",
    alternative = false,
    partnerFilter = partnersOnly,
  ) {
    signal.throwIfAborted();
    select(null);
    note(
      [warning, "Finding restaurants for stop " + (i + 1) + "…"]
        .filter(Boolean)
        .join(" "),
    );
    const row = stopsSoFar[i];
    const prev =
      stopsSoFar
        .slice(0, i)
        .reverse()
        .find((x) => x.place)?.place.progress ?? 0;
    const after =
      stopsSoFar.slice(i + 1).find((x) => x.place)?.place.progress ?? 1;
    const ratio =
      prev + (after - prev) / (after < 1 ? 2 : stopsSoFar.length - i + 1);
    const center = anchor(b, ratio);
    const estimate =
      start +
      Math.round(b.minutes * ratio) +
      stopsSoFar.slice(0, i).reduce((n, x) => n + Number(x.stay), 0);
    const meal = row.auto ? mealAt(estimate) : row.meal;
    if (row.auto)
      edit(stopsSoFar.map((x, j) => (j === i ? { ...x, meal } : x)));
    const term =
      alternative ||
      [row.dish.trim() || meal, trip.kind].filter(Boolean).join(" ");
    setPreview(null);
    const selected = new Set(
      stopsSoFar.filter((_, j) => j !== i).map((x) => x.place?.id),
    );
    const selectedPartnerIds = new Set(
      stopsSoFar.filter((_, j) => j !== i)
        .map(x => x.place?.partner_id)
        .filter(id => id != null)
        .map(String)
    );
    const remainingBudget = Math.max(0, Number(trip.budget) -
      stopsSoFar.filter((x, j) => j !== i && x.place)
        .reduce((sum, x) => sum + (number(x.place.cost) ?? 0), 0));
    const line = slim(b.line);
    const found = new Map();
    const foundPartners = new Set();
    let partial = false;
    let partnerPartial = false;
    // Sample the eligible stretch, including its ends for longer routes.
    // Use a maximum of four searches to respect the existing API limits.
    const samples = [ratio];
    if (trip.end && (after - prev) * b.km > 18) {
      for (const fraction of [0.1, 0.5, 0.9]) {
        const candidate = prev + (after - prev) * fraction;
        if (!samples.some(value => Math.abs(value - candidate) < 0.02)) {
          samples.push(candidate);
        }
      }
    }
    for (const f of samples) {
      const r = await call(
        "find",
        {
          center: anchor(b, f),
          term,
          diet: trip.diet,
          radius: trip.end ? 10 : 3,
          line,
          // Client-only adapter metadata. The ordinary Find API is unchanged.
          routeSearch: true,
          partnerBudget: remainingBudget,
        },
        signal,
      );
      signal.throwIfAborted();
      partial ||= r.partial;
      partnerPartial ||= r.partner_partial;
      for (const place of (r.places || [])) {
        if (trip.rating > 0 && !(place.rating >= trip.rating)) continue;
        if (trip.kind && place.kind !== trip.kind) continue;
        if (trip.diet === "veg" && place.veg === false) continue;
        const projected =
          start +
          Math.round(b.minutes * (place.progress ?? ratio)) +
          stopsSoFar.slice(0, i).reduce((n, x) => n + Number(x.stay), 0);
        if (
          trip.hours &&
          opensAt(
            place,
            departure(trip.leave).getTime() + (projected - start) * 60000,
          ) !== true
        )
          continue;
        if (alternative === "cafes" && place.kind && place.kind !== "Cafe")
          continue;
        if (
          alternative === "restaurants" &&
          place.kind &&
          place.kind !== "Restaurant"
        )
          continue;
        const partnerKey = place.partner_id != null ? String(place.partner_id) : null;
        if (selected.has(place.id) || found.has(place.id) ||
            (partnerKey && (selectedPartnerIds.has(partnerKey) || foundPartners.has(partnerKey)))) continue;
        if (
          trip.end &&
          line.length > 1 &&
          (number(place.progress) == null || place.progress < prev || place.progress > after)
        )
          continue;
        found.set(place.id, place);
        if (partnerKey) foundPartners.add(partnerKey);
      }
      // Ordinary Google results must not terminate the partner search early.
      // In mixed mode scan all configured samples; in partner-only mode five
      // distinct partners are enough for the first page.
      if (partnerFilter && foundPartners.size >= 5) break;
    }
    const list = Array.from(found.values()).sort(
      (a, b) => Math.abs((number(a.progress) ?? ratio) - ratio) -
        Math.abs((number(b.progress) ?? ratio) - ratio),
    );
    bump((n) => n + 1);
    setPage(0);
    setView("options");
    setCheap(false);
    show({ i, rows: list, center, alternative });
    requestAnimationFrame(() =>
      document
        .getElementById("walk-options")
        ?.scrollIntoView({ block: "start" }),
    );
    note(
      [warning, partnerPartial ? "Some FoodKindl partner matches could not be loaded." :
        partial ? "Some matches could not be loaded." : ""]
        .filter(Boolean)
        .join(" "),
    );
  }
  function choose(i, p, checkOnly = false) {
    task(async (signal) => {
      const list = rows.map((x, j) => ({ ...x, place: j === i ? p : x.place }));
      const b = await baseline(signal);
      const r = await compute(list, signal, b);
      if (checkOnly) {
        setPreview({
          id: p.id,
          delta: Math.max(0, r.minutes - (route || b).minutes),
          arrival: timeline(
            start,
            r.legs,
            list.filter((x) => x.place),
          ).finish,
        });
        return;
      }
      const stops = list.filter((x) => x.place),
        next = timeline(start, r.legs, stops);
      const alerts = [];
      if (deadline !== null && next.finish > deadline)
        alerts.push(
          "Arrival exceeds deadline by " + (next.finish - deadline) + " min.",
        );
      if (trip.end && trip.extra && r.minutes - b.minutes > +trip.extra)
        alerts.push("Detour exceeds your limit.");
      if (stops.reduce((a, x) => a + (number(x.place.cost) ?? 0), 0) > +trip.budget)
        alerts.push("Estimated spend exceeds budget.");
      stops.forEach((x, j) => {
        const arrival = next.eta[j];
        const opened = opensAt(
          x.place,
          departure(trip.leave).getTime() + (arrival - start) * 60000,
        );
        if (opened === false)
          alerts.push(x.place.name + " may be closed on arrival.");
        if (x.auto) x.meal = mealAt(arrival);
      });
      if (
        alerts.length &&
        !window.confirm(alerts.join("\n") + "\nKeep these choices anyway?")
      )
        return;
      edit(list);
      setRoute(r);
      select(null);
      bump((n) => n + 1);
      setView("stop" + (i + 1));
      show(null);
      const warning = alerts.join(" ");
      note(warning);
      const nextIndex = list.findIndex((x) => !x.place);
      if (nextIndex < 0)
        requestAnimationFrame(() =>
          mapRef.current?.scrollIntoView({ block: "nearest" }),
        );
      if (nextIndex >= 0) {
        try {
          await loadOptions(nextIndex, list, b, signal, warning);
        } catch (err) {
          if (!signal.aborted)
            note(
              [
                warning,
                "Stop " + (nextIndex + 1) + " could not load.",
                errorText(err),
              ]
                .filter(Boolean)
                .join(" "),
            );
        }
      }
    });
  }
  const open = rows.findIndex((x) => !x.place);
  const matches =
    results?.rows.filter((p) =>
      (!partnersOnly || p.is_foodkindl_partner === true) &&
      (!cheap || (number(p.cost) != null && Number(p.cost) <= 200))
    ) || [];
  const area = matches.slice(page * 5, page * 5 + 5);
  const current = route || base;
  const pins = rows.flatMap((x, j) =>
    x.place ? [{ ...x.place, number: j + 1 }] : [],
  );
  const mapRef = useRef(null);
  function pick(p) {
    bump((n) => n + 1);
    select(p);
    setView("options");
    mapRef.current?.scrollIntoView({ block: "nearest" });
  }
  function go(v) {
    bump((n) => n + 1);
    select(null);
    setView(v);
  }
  const from = /^[-.0-9]+,/.test(trip.start) ? "Current location" : trip.start;
  const term = results && (rows[results.i].dish || rows[results.i].meal);
  function category(name) {
    if (!results || pending) return;
    task((signal) => loadOptions(results.i, rows, base, signal, "", name));
  }
  const tracker = current && (
    <div className="fkTrack">
      <button
        className="origin"
        aria-pressed={view === "start"}
        onClick={() => go("start")}
      >
        A · {from}
      </button>
      {rows.map((x, i) => (
        <button
          key={i}
          className={x.place ? "done" : ""}
          disabled={!x.place && results?.i !== i && (pending || i !== open)}
          aria-pressed={
            view === "stop" + (i + 1) ||
            (view === "options" && results?.i === i)
          }
          onClick={() =>
            results?.i === i
              ? go("options")
              : x.place
                ? go("stop" + (i + 1))
                : find(i)
          }
          aria-label={
            "Stop " + (i + 1) + " · " + (x.place?.name || x.dish || x.meal)
          }
        >
          {x.place ? "✓ " : ""}
          {i + 1} · {x.place?.name || x.dish || x.meal}
        </button>
      ))}
      <button aria-pressed={view === "end"} onClick={() => go("end")}>
        B · {trip.end || from}
      </button>
    </div>
  );
  const mapPanel = (
    <div ref={mapRef}>
      {current && (
        <div className="wrow">
          <h2 className="grow">
            {results
              ? "Stop " +
                (results.i + 1) +
                " of " +
                rows.length +
                " · " +
                (results.alternative || term)
              : "Your route"}
          </h2>
          {results && (
            <button
              aria-pressed={view === "options" && !focus}
              onClick={() => go("options")}
            >
              Stop {results.i + 1}
            </button>
          )}
          <button aria-pressed={view === "all"} onClick={() => go("all")}>
            Full route · {current.km} km
          </button>
        </div>
      )}
      <WalkMap
        center={current?.start}
        route={current}
        stops={pins}
        visible={active}
        revision={revision}
        onView={go}
        places={area || []}
        onPick={pick}
        active={focus?.id}
        view={view}
        searchCenter={results?.center}
      />
      {current && (
        <small>
          {current.start.name} → {current.end.name}
        </small>
      )}
      {focus && (
        <div>
          <p>
            <a href={mapsLink(focus)} target="_blank" rel="noreferrer">
              {focus.name} · {focus.address} ↗
            </a>
          </p>
          <PartnerBadge p={focus} />
          <PartnerMenuPreview p={focus} key={focus.id} />
        </div>
      )}
    </div>
  );
  function changePage(n) {
    setPage(n);
    go("options");
    mapRef.current?.scrollIntoView({ block: "nearest" });
  }
  function togglePartnersOnly(checked) {
    setPartnersOnly(checked);
    if (!results) return;
    changePage(0);
    // Earlier searches may have stopped sampling after five ordinary places.
    // Refresh when switching to partner-only to consider the other samples.
    if (checked && base && !pending) {
      task(signal => loadOptions(results.i, rows, base, signal, "", results.alternative, true));
    }
  }

  const quick = results && (
    <div className="fkQuick">
      <button
        disabled={pending}
        aria-pressed={cheap}
        onClick={() => {
          setCheap(!cheap);
          changePage(0);
        }}
      >
        {cheap ? "Show all prices" : "Estimated under ₹200"}
      </button>
      <button disabled={pending} onClick={() => category("cafes")}>
        Show cafés ahead
      </button>
      <button
        disabled={pending}
        onClick={() => category("restaurants and cafes")}
      >
        Show restaurants & cafés
      </button>
    </div>
  );
  return (
    <div className="wplan fkPlan">
      <style>{timeStyles}</style>
      <section className="fkTop">
        <div className="wrow controls fkControls">
          <LocationField
            origin
            value={trip.start}
            update={(v, id) => adjust({ ...trip, start: v, startId: id })}
          />
          <LocationField
            value={trip.end}
            update={(v, id) => adjust({ ...trip, end: v, endId: id })}
          />
          <Select
            title="Travel mode"
            options={{ walking: "Walk", car: "Car", bike: "Motorbike" }}
            value={trip.mode}
            onChange={(v) => setTrip("mode", v)}
          />
          <TimePicker
            title="Leave at"
            value={trip.leave}
            onChange={(v) => setTrip("leave", v)}
          />
          <TimePicker
            title="Reach by"
            optional
            value={trip.by}
            onChange={(v) => setTrip("by", v)}
          />
          <button
            className="fkFilter"
            aria-expanded={filters}
            aria-controls="fkFilters"
            onClick={() => expand(!filters)}
          >
            Filters {filters ? "▴" : "▾"}
          </button>
        </div>
        <div className="fkFilters" id="fkFilters" hidden={!filters}>
          <label>
            Budget per person ₹
            <input
              type="number"
              min="1"
              value={trip.budget}
              onChange={(e) => setTrip("budget", e.target.value)}
            />
          </label>
          <Select
            title="Max detour"
            options={{
              1: "1 min",
              5: "5 min",
              10: "10 min",
              15: "15 min",
              ...(trip.extra ? { [trip.extra]: trip.extra + " min" } : {}),
              "": "Any",
            }}
            value={trip.extra}
            onChange={(v) => setTrip("extra", v)}
          />
          <Select
            title="Food preference"
            options={{
              all: "All food",
              veg: "Vegetarian",
              "non-veg": "Non-vegetarian",
            }}
            value={trip.diet}
            onChange={(v) => setTrip("diet", v)}
          />
          <Select
            title="Minimum rating"
            options={{
              "0.0": "Any",
              "3.0": "3+",
              "3.5": "3.5+",
              "4.0": "4+",
              "4.5": "4.5+",
            }}
            value={Number(trip.rating || 0).toFixed(1)}
            onChange={(v) => setTrip("rating", Number(v))}
          />
          <Select
            title="Restaurant type"
            options={{
              "": "All places",
              Restaurant: "Restaurants",
              Cafe: "Cafés",
              Bakery: "Bakeries",
            }}
            value={trip.kind}
            onChange={(v) => setTrip("kind", v)}
          />
          <label>
            <input
              type="checkbox"
              checked={trip.hours}
              onChange={(e) => setTrip("hours", e.target.checked)}
            />{" "}
            Open at arrival
          </label>
          <label>
            <input type="checkbox" checked={partnersOnly} disabled={pending}
              onChange={(e) => togglePartnersOnly(e.target.checked)} />{" "}
            FoodKindl partners only
          </label>
          <small style={{ color: "#a5d7a3" }}>
           Immediate table reservations at FoodKindl Partner restaurants
          </small>
          <button
            onClick={() => {
              setPartnersOnly(false);
              adjust({
                ...trip,
                budget: 1000,
                extra: 10,
                diet: "all",
                kind: "",
                rating: 0,
                hours: false,
              });
            }}
          >
            Reset filters
          </button>
          <small>
            Budget and detour are checked when adding a stop. Opening hours use
            estimated arrival. Changing filters keeps your chosen stops.
          </small>
        </div>
        {deadline >= 1440 && (
          <small>Reach by {label(mins(trip.by))} · next day</small>
        )}
        {tracker}
      </section>
      <section className="wbox fkMain">
        <p role="status">{message}</p>
        <div id="walk-options">
          {mapPanel}
          {results && (
            <>
              <div className="wrow fkTabs">
                <h3 className="grow">Along your route</h3>
                {[
                  [false, term],
                  ["restaurants", "Restaurants"],
                  ["cafes", "Cafés"],
                ].map(([value, title]) => (
                  <button
                    key={String(value)}
                    disabled={pending}
                    aria-pressed={results.alternative === value}
                    onClick={() => category(value)}
                  >
                    {title}
                  </button>
                ))}
              </div>
              <button type="button" disabled={pending} aria-pressed={partnersOnly}
                onClick={() => togglePartnersOnly(!partnersOnly)}>
                {partnersOnly ? "FoodKindl partners only · Clear" : "FoodKindl partners · Immediate table reservations"}
              </button>
              {cheap && (
                <button
                  onClick={() => {
                    setCheap(false);
                    changePage(0);
                  }}
                >
                  Under ₹200 · Clear filter ×
                </button>
              )}
              {!area.length && (
                <p>
                  {partnersOnly
                    ? "No matching FoodKindl partners on this stretch. Try another dish or show all restaurants."
                    : "No matches for this stretch. Try another category or change the dish."}
                </p>
              )}
              {area.map((p, i) => (
                <div
                  className={"fkOption " + (p.id === focus?.id ? "chosen" : "")}
                  key={p.id}
                >
                  <PartnerPhoto p={p} key={p.id + (p.partner_image_url || "")} />
                  <button className="fkName" onClick={() => pick(p)}>
                    <strong>
                      {page * 5 + i + 1}. {p.name}
                    </strong>
                    <PartnerBadge p={p} />
                    <PartnerMenuLine p={p} />
                    <small>
                      {p.kind} · ★ {p.rating ?? "—"}{" "}
                      {p.count ? "(" + p.count + ")" : ""}
                      {p.cost_source !== "dish" ? " · " + price(p) : ""}
                    </small>
                    {p.credits?.map((c, k) => (
                      <small key={k}>{c.provider}</small>
                    ))}
                  </button>
                  <div className="fkExtra">
                    {p.offset != null && <small>{p.offset} km off route</small>}
                    {preview?.id === p.id ? (
                      <small>
                        +{preview.delta} min · ETA {label(preview.arrival)}
                      </small>
                    ) : (
                      <button
                        disabled={pending}
                        onClick={() => choose(results.i, p, true)}
                      >
                        Check detour
                      </button>
                    )}
                  </div>
                  <button
                    className="fkAdd"
                    aria-label="Add"
                    disabled={pending}
                    onClick={() => choose(results.i, p)}
                  >
                    + Add
                  </button>
                </div>
              ))}
              <div className="wrow pages">
                <small>Google Maps{area.some(p => p.is_foodkindl_partner) ? " · FoodKindl partners" : ""}</small>
                {matches.length > 5 && (
                  <>
                    <button
                      disabled={!page}
                      onClick={() => changePage(page - 1)}
                    >
                      ‹ Prev
                    </button>
                    <span>
                      {page + 1} / {Math.ceil(matches.length / 5)}
                    </span>
                    <button
                      disabled={(page + 1) * 5 >= matches.length}
                      onClick={() => changePage(page + 1)}
                    >
                      Next ›
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
        {!current && trip.start.trim() && trip.end.trim() && (
          <button disabled={pending} onClick={() => task(baseline)}>
            Preview route
          </button>
        )}
        <h2>Food stops</h2>
        {rows.map((x, i) => (
          <div className="meal" key={i}>
            <div className="wrow">
              <strong>{i + 1}</strong>
              <Select
                title="Meal"
                options={Object.fromEntries(meals.map((m) => [m, m]))}
                value={x.meal}
                onChange={(meal) => patch(i, { meal, dish: x.dish })}
              />
              <input
                className="grow"
                aria-label={"Dish " + i}
                placeholder="What are you craving?"
                value={x.dish}
                onChange={(e) => patch(i, { dish: e.target.value })}
              />
              <Select
                title="Time to eat"
                value={x.stay}
                options={{
                  5: "5 min",
                  10: "10 min",
                  15: "15 min",
                  20: "20 min",
                  30: "30 min",
                  45: "45 min",
                  60: "1 hour",
                }}
                onChange={(v) => patch(i, { stay: Number(v) })}
              />
              {x.place && (
                <button disabled={pending} onClick={() => find(i)}>
                  Swap
                </button>
              )}
              <button
                disabled={rows.length === 1}
                aria-label={"Remove meal " + i}
                onClick={() => {
                  invalidate();
                  edit(rows.filter((_, j) => j !== i));
                }}
              >
                ×
              </button>
            </div>
            {x.place && (
              <div className="wrow">
                <PartnerPhoto p={x.place} key={x.place.id + (x.place.partner_image_url || "")} />
                <a target="_blank" rel="noreferrer" href={mapsLink(x.place)}>
                  {x.place.name} ↗
                </a>
                <PartnerBadge p={x.place} />
                <PartnerMenuLine p={x.place} />
                {x.place.cost_source !== "dish" && price(x.place)}{" "}
                {times && " · ETA " + label(times.eta[chosen.indexOf(x)])}
              </div>
            )}
          </div>
        ))}
        <div className="wrow">
          <button
            disabled={rows.length >= 4}
            onClick={() => {
              invalidate();
              edit([
                ...rows,
                blank(
                  (times?.eta.at(-1) ?? start + 45 * (rows.length - 1)) +
                    Number(rows.at(-1).stay) +
                    30,
                ),
              ]);
            }}
          >
            + Add another meal
          </button>
          <button
            className="wcta"
            disabled={pending}
            onClick={() => (open >= 0 ? find(open) : choose(0, rows[0].place))}
          >
            {pending
              ? "Checking…"
              : open >= 0
                ? rows.length === 1
                  ? "Find restaurants"
                  : "Find restaurants for stop " + (open + 1)
                : "Update arrival"}
          </button>
        </div>
      </section>
      <div className="fkSide">
        <Kindli
          {...{ apply, active, quick }}
          context={
            results
              ? chosen.length +
                " of " +
                rows.length +
                " stops chosen. Choose " +
                term +
                " for stop " +
                (results.i + 1) +
                "."
              : null
          }
        />
        <section className="wbox fkJourney">
          <h2>Your journey</h2>
          <div className="fkProgress">
            <strong>{Math.round((chosen.length / rows.length) * 100)}%</strong>
            <progress
              aria-label="Stops selected"
              max={rows.length}
              value={chosen.length}
            />
          </div>
          <small>
            {chosen.length} of {rows.length} stops chosen
          </small>
          {rows.map((x, i) => (
            <button
              key={i}
              aria-pressed={results?.i === i}
              disabled={!x.place && results?.i !== i}
              onClick={() => {
                go(x.place ? "stop" + (i + 1) : "options");
                mapRef.current?.scrollIntoView({ block: "nearest" });
              }}
            >
              <strong>
                {x.place ? "✓ " : ""}
                {i + 1} · {x.dish || x.meal}
              </strong>
              <small>
                {x.place?.name || "Choose a place"}{" "}
                {times && x.place ? label(times.eta[chosen.indexOf(x)]) : ""}
              </small>
            </button>
          ))}
          {times && (
            <section className="wbox">
              <h3>
                {open >= 0 ? "Arrival so far" : "Estimated arrival"} ·{" "}
                {label(times.finish)}
              </h3>
              <p>
                {route.km} km · {route.minutes} min travel +{" "}
                {chosen.reduce((n, x) => n + Number(x.stay), 0)} min eating · ₹
                {total}
                {unknown ? " + unknown prices" : ""} estimated
              </p>
              {trip.end && (
                <p>
                  Extra travel {Math.max(0, route.minutes - base.minutes)} min ·{" "}
                  {Math.max(0, route.km - base.km).toFixed(1)} km
                </p>
              )}
              {deadline != null && (
                <p>
                  {Math.abs(deadline - times.finish)} min{" "}
                  {deadline >= times.finish ? "to spare" : "late"}
                </p>
              )}
              <small>
                Prices and travel times are estimates. Allow extra time for
                queues.
              </small>
              <button
                className="wcta fkReview"
                onClick={() => review.current?.showModal()}
              >
                Review journey →
              </button>
              <dialog className="fkDialog" ref={review}>
                <button
                  onClick={() => review.current.close()}
                  aria-label="Close review"
                >
                  ×
                </button>
                <h2>
                  {from} → {trip.end || from}
                </h2>
                <p>
                  Leave at {label(start)} · {trip.mode}
                </p>
                {rows.map((x, i) => (
                  <p key={i}>
                    {i + 1}.{" "}
                    {x.place
                      ? x.place.name +
                        (x.place.is_foodkindl_partner ? " · FoodKindl Partner · Immediate table reservations" : "") +
                        (x.place.matched_dish?.name ? " · " + x.place.matched_dish.name : "") +
                        " · " +
                        label(times.eta[chosen.indexOf(x)]) +
                        " · " +
                        x.stay +
                        " min · " +
                        price(x.place)
                      : "Choose " + (x.dish || x.meal)}
                  </p>
                ))}
                <p>Arrival with selected stops · {label(times.finish)}</p>
                <p>
                  Estimated ₹{total}
                  {unknown ? " + unknown prices" : ""} / ₹{trip.budget} per
                  person
                </p>
                {places.some(p => p.is_foodkindl_partner === true) && (
                  <small style={{ color: "#a5d7a3" }}>
                    5% partner offer. Estimated spend shown before discount.
                  </small>
                )}
                {open >= 0 && (
                  <p>
                    Some stops are pending. Navigation includes selected places
                    only.
                  </p>
                )}
                <div className="wrow">
                  <p>From · {route.start.name}</p>
                  <p>Destination · {route.end.name}</p>
                  <button onClick={() => save(places, trip.mode, route.end, route.start)}>
                    Save stops
                  </button>
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          "Share the entire route including start and end locations?",
                        )
                      )
                        share(link);
                    }}
                  >
                    Share
                  </button>
                  <a
                    className="wcta"
                    href={link}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Start journey ↗
                  </a>
                </div>
              </dialog>
              {places.length === 4 && (
                <small>
                  Some mobile browsers may omit the fourth waypoint. Check the
                  route before departure.
                </small>
              )}
            </section>
          )}
        </section>
      </div>
    </div>
  );
}

function label(minutes) {
  const [h, m] = clock(minutes).split(":");
  return (
    (Number(h) % 12 || 12) +
    ":" +
    m +
    (Number(h) < 12 ? " AM" : " PM") +
    (minutes >= 1440 ? " (+1 day)" : "")
  );
}

const timeStyles = `
.foodwalk3 .controls .fkTime {flex:1.25 1 164px;position:relative}
.foodwalk3 .fkTime>span {display:block;color:inherit;font:inherit;color:#ffdbb6;margin-bottom:4px}
.foodwalk3 .controls .fkTime .fkClock {display:flex;align-items:center;padding:4px;gap:2px;background:#190b06;border:1px solid #c58b56;border-radius:11px;height:44px}
.foodwalk3 .controls .fkTime .fkClock:focus-within {border-color:#ff942e;box-shadow:0 0 0 2px #ff861f30}
.foodwalk3 .controls .fkTime .fkClock input {flex:1;width:64px;text-align:center;font:600 16px system-ui;font-variant-numeric:tabular-nums;padding:0;border:0;outline:none;min-height:32px;background:transparent;caret-color:#ffa44b}
.foodwalk3 .controls .fkTime .fkClock input::placeholder {font-size:13px;font-weight:400;color:#cfb299}
.foodwalk3 .controls .fkTime .fkClock button {border:0;padding:0;min-height:34px;white-space:nowrap;width:36px;background:#321a10;color:#dfb999;font:700 12px system-ui;border-radius:7px}
.foodwalk3 .controls .fkTime .fkClock button[aria-pressed=true],.foodwalk3 .controls .fkTime .fkClock button[aria-pressed=true]:hover {background:#ff881e;color:#210c02}
.foodwalk3 .fkTime small {position:absolute;z-index:4;top:100%;left:0;background:#491e10;color:#ffe0c6;padding:5px;border-radius:6px}
@media(max-width:540px){.foodwalk3 .controls .fkTime{flex:1 1 145px}.foodwalk3 .controls>label:first-child{flex-basis:100%}.foodwalk3 .controls .fkTime .fkClock button{width:33px}}
`;
function TimePicker({ title, value, onChange, optional = false }) {
  const [draft, setDraft] = useState(null);
  const [emptyPeriod, setPeriod] = useState("AM");
  const [warning, warn] = useState(false);
  const period = value ? (mins(value) >= 720 ? "PM" : "AM") : emptyPeriod;
  const display = value ? label(mins(value)).split(" ")[0] : "";
  useEffect(() => {
    setDraft(null);
    warn(false);
  }, [value]);
  function commit() {
    if (draft === null) return;
    const raw = draft.trim();
    setDraft(null);
    if (!raw && optional) {
      setPeriod(period);
      if (value) onChange("");
      return;
    }
    const match = raw.match(/^(0?[1-9]|1[0-2])(?::?([0-5]\d))?$/);
    if (!match) {
      warn(true);
      return;
    }
    const next = clock(
      (Number(match[1]) % 12) * 60 +
        Number(match[2] || 0) +
        (period === "PM" ? 720 : 0),
    );
    if (next !== value) onChange(next);
  }
  return (
    <div className="fkTime" role="group" aria-label={title}>
      <span>{title}</span>
      <div className="fkClock">
        <input
          aria-label={title + " time"}
          inputMode="numeric"
          autoComplete="off"
          maxLength={5}
          placeholder={optional ? "Any time" : "h:mm"}
          value={draft ?? display}
          onFocus={(e) => {
            warn(false);
            e.target.select();
          }}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
            if (e.key === "Escape") {
              setDraft(null);
              warn(false);
            }
          }}
          onBlur={commit}
        />
        {["AM", "PM"].map((p) => (
          <button
            type="button"
            key={p}
            aria-label={title + " " + p}
            aria-pressed={period === p}
            onClick={() => {
              if (value && period !== p)
                onChange(clock((mins(value) + 720) % 1440));
              setPeriod(p);
            }}
          >
            {p}
          </button>
        ))}
      </div>
      {warning && <small role="alert">Time unchanged. Try 945 or 9:45.</small>}
    </div>
  );
}

function resolveArea(value) {
  const name = value.trim();
  if (/^nagasandra$/i.test(name)) return "Nagasandra, Bengaluru, Karnataka";
  if (/^coorg$/i.test(name)) return "Coorg, Kodagu, Karnataka";
  return name;
}

async function officePoint(text, id) {
  const axis = hasAxis(text);
  if (
    !id &&
    !axis &&
    !/\b(?:tech park|business park|it park|towers?|campus)\b/i.test(text)
  )
    return null;
  try {
    const { Place } = await (await maps()).importLibrary("places");
    const fields = ["id", "displayName", "formattedAddress", "location"];
    let match;
    if (id) {
      match = new Place({ id });
      await match.fetchFields({ fields });
      if (axis && !validAxis(match)) match = null;
    }
    if (!match) {
      const query = axis ? officeName : text;
      const { places } = await Place.searchByText({
        textQuery: query, fields, region: "in", maxResultCount: 5,
      });
      const normalize = v => (v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const names = places.filter(p => axis ? validAxis(p) :
        normalize(p.displayName) === normalize(query.split(",")[0]));
      if (names.length === 1) match = names[0];
    }
    if (!match?.id || !match.location) throw Error();
    const latitude = match.location.lat(),
      longitude = match.location.lng();
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude))
      throw Error();
    return {
      latitude,
      longitude,
      place_id: match.id,
      name: axis ? officeName : match.displayName || text,
    };
  } catch {
    throw Error(
      "Could not verify the destination. Select the exact building in To or check the browser Places API configuration.",
    );
  }
}
