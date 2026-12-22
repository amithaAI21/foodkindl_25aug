import React, { useEffect, useState, useRef } from "react";
import { Mic, Send, Sparkles } from "lucide-react";
import { call, errorText, navigate, mapsLink } from "./service";
import { GPS, Results, Select, share, price, Photo } from "./Shared";
import {
  clock,
  mins,
  mealAt,
  meals,
  slim,
  anchor,
  timeline,
  parseCommand,
  departure,
  atTime,
} from "./engine.mjs";
import WalkMap from "./WalkMaps";
const now = new Date();
const blank = (time, meal = mealAt(time)) => ({
  meal,
  dish: "",
  stay: 15,
  auto: true,
});
const initial = clock(now.getHours() * 60 + now.getMinutes());
const prompts = [
  "I need to reach office by 9 AM. Find breakfast under ₹200.",
  "Plan a three-stop food walk under ₹500.",
  "Find Kerala meals and coffee on my way to Whitefield.",
];

function Kindli({ apply, active }) {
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
      {answer && <p role="status">{answer}</p>} <strong>Try asking</strong>
      {prompts.map((x) => (
        <button className="pill" key={x} onClick={() => say(apply(x))}>
          {x}
        </button>
      ))}
      <form
        className="wrow"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) {
            say(apply(text));
            write("");
          }
        }}
      >
        <input
          className="grow"
          aria-label="Kindli message"
          placeholder="Shawarma for dinner under ₹200"
          value={text}
          onChange={(e) => write(e.target.value)}
        />
        <button aria-label="Send">
          <Send />
        </button>
      </form>
      <button className="wcta" onClick={voice}>
        <Mic />
        {record ? "Stop listening" : "Tap to speak"}
      </button>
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
  });
  const [rows, edit] = useState([blank(mins(initial))]),
    [base, setBase] = useState(),
    [route, setRoute] = useState(),
    [results, show] = useState(),
    [page, setPage] = useState(0),
    [focus, select] = useState(),
    [message, note] = useState(""),
    [pending, busy] = useState(false);
  const ctrl = useRef();
  useEffect(() => () => ctrl.current?.abort(), []);
  const chosen = rows.filter((x) => x.place),
    places = chosen.map((x) => x.place);
  const total = places.reduce((a, p) => a + (p.cost || 0), 0),
    unknown = places.some((p) => !p.cost);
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
    setRoute(null);
    note("");
    select(null);
    if (clearBase) setBase(null);
  }
  function setTrip(k, v) {
    invalidate(true);
    change({ ...trip, [k]: v });
    if (["start", "end", "mode", "leave"].includes(k))
      edit(
        rows.map((x, i) => ({
          ...x,
          place: null,
          ...(k === "leave" && x.auto
            ? { meal: mealAt(mins(v) + 45 * i) }
            : {}),
        })),
      );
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
    const normalized = text
      .trim()
      .replace(/\bmidnight\b/gi, "12 AM")
      .replace(
        /\b([01]?\d|2[0-3]):([0-5]\d)\b(?!\s*(?:am|pm))/gi,
        (_, h, m) => (+h % 12 || 12) + ":" + m + (+h >= 12 ? " PM" : " AM"),
      );
    const preset = prompts.findIndex(
      (prompt) => prompt.slice(0, -1).toLowerCase() === normalized.replace(/[.!?]+$/, "").toLowerCase(),
    );
    const { changes, items } = parseCommand(normalized);
    if (preset === 0) Object.assign(changes, { by: "09:00", budget: 200, count: 1 });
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
    if (
      !items.length &&
      !changes.count &&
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
    if (preset === 0) return t.end ? "Confirm your office destination and departure time." : "Enter your office location and check your departure time.";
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
  async function compute(list, signal, b) {
    const args = {
      start: b?.start || trip.start,
      end: b?.end || trip.end,
      travel_mode: trip.mode,
      departure: departure(trip.leave).toISOString(),
      stops: list.filter((x) => x.place).map((x) => x.place),
    };
    const r = await call("plan", args, signal);
    signal.throwIfAborted();
    return r;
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
  async function loadOptions(i, stopsSoFar, b, signal, warning = "") {
    signal.throwIfAborted();
    select(null);
    note(
      [warning, "Finding restaurants for stop " + (i + 1) + "…"]
        .filter(Boolean)
        .join(" "),
    );
    const row = stopsSoFar[i];
    const prev = stopsSoFar[i - 1]?.place?.progress ?? 0;
    const ratio = prev + (1 - prev) / (stopsSoFar.length - i + 1);
    const center = anchor(b, ratio);
    const estimate =
      start +
      Math.round(b.minutes * ratio) +
      stopsSoFar.slice(0, i).reduce((n, x) => n + Number(x.stay), 0);
    const meal = row.auto ? mealAt(estimate) : row.meal;
    if (row.auto)
      edit(stopsSoFar.map((x, j) => (j === i ? { ...x, meal } : x)));
    const r = await call(
      "find",
      {
        center,
        term: row.dish.trim() || meal,
        radius: trip.end ? 10 : 3,
        line: slim(b.line),
      },
      signal,
    );
    signal.throwIfAborted();
    const selected = stopsSoFar
      .filter((_, j) => j !== i)
      .map((x) => x.place?.id);
    const list = r.places.filter((p) => !selected.includes(p.id));
    setPage(0);
    show({ i, rows: list, center: r.center });
    requestAnimationFrame(() =>
      document
        .getElementById("walk-options")
        ?.scrollIntoView({ block: "nearest" }),
    );
    note(
      [warning, r.partial ? "Some matches could not be loaded." : ""]
        .filter(Boolean)
        .join(" "),
    );
  }
  function choose(i, p) {
    task(async (signal) => {
      const list = rows.map((x, j) => ({ ...x, place: j === i ? p : x.place }));
      const b = await baseline(signal);
      const r = await compute(list, signal, b);
      const stops = list.filter((x) => x.place),
        next = timeline(start, r.legs, stops);
      const alerts = [];
      if (deadline !== null && next.finish > deadline)
        alerts.push(
          "Arrival exceeds deadline by " + (next.finish - deadline) + " min.",
        );
      if (trip.end && trip.extra && r.minutes - b.minutes > +trip.extra)
        alerts.push("Detour exceeds your limit.");
      if (stops.reduce((a, x) => a + (x.place.cost || 0), 0) > +trip.budget)
        alerts.push("Estimated spend exceeds budget.");
      stops.forEach((x, j) => {
        const arrival = next.eta[j];
        const opened = atTime(
          x.place.periods,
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
      show(null);
      const warning = alerts.join(" ");
      note(warning);
      const nextIndex = list.findIndex((x) => !x.place);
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
  const area = results?.rows.slice(page * 5, page * 5 + 5);
  const current = route || base;
  return (
    <div className="wplan">
      <style>{timeStyles}</style>
      <section className="wbox">
        <div className="wrow">
          <h1 className="grow">Your route</h1>
          <GPS onSet={(v) => setTrip("start", v)} />
        </div>
        <div className="wrow">
          <input
            className="grow"
            aria-label="Start"
            placeholder="Start or area"
            value={trip.start}
            onChange={(e) => setTrip("start", e.target.value)}
          />
          <input
            className="grow"
            aria-label="Destination"
            placeholder="Destination (blank for round trip)"
            value={trip.end}
            onChange={(e) => setTrip("end", e.target.value)}
          />
        </div>
        <div className="wrow controls">
          <Select
            title="Travel"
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
          <label>
            Budget ₹
            <input
              type="number"
              min={1}
              value={trip.budget}
              onChange={(e) => setTrip("budget", e.target.value)}
            />
          </label>
          {trip.end && (
            <Select
              title="Max detour"
              options={{ 1: "1 min", 5: "5 min", 10: "10 min", 15: "15 min", "": "Any" }}
              value={trip.extra}
              onChange={(v) => setTrip("extra", v)}
            />
          )}
        </div>
        {deadline >= 1440 && (
          <small>Reach by {label(mins(trip.by))} · next day</small>
        )}
        <WalkMap
          center={current?.start}
          route={current}
          places={results ? area : places}
          onPick={results ? select : undefined}
          active={focus?.id}
        />
        {current && (
          <small>
            {current.start.name || "Start"} →{" "}
            {current.end.name || "Destination"} · {current.km} km
          </small>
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
                <Photo p={x.place} />
                <a target="_blank" rel="noreferrer" href={mapsLink(x.place)}>
                  {x.place.name} ↗
                </a>
                {price(x.place)}{" "}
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
        <p role="status">{message}</p>
        {results && (
          <section className="wbox" id="walk-options">
            <h3>
              Stop {results.i + 1} of {rows.length} ·{" "}
              {rows[results.i].dish || rows[results.i].meal}
            </h3>
            <Results
              rows={results.rows}
              {...{ focus, page, setPage }}
              onFocus={select}
              choose={(p) => choose(results.i, p)}
            />
            {focus && (
              <a href={mapsLink(focus)} target="_blank" rel="noreferrer">
                {focus.address || focus.name} ↗
              </a>
            )}
          </section>
        )}
        {times && (
          <section className="wbox">
            <h3>
              {open >= 0 ? "Partial trip" : "Estimated arrival"} ·{" "}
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
            <div className="wrow">
              <button onClick={() => save(places, trip.mode)}>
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
              <a className="wcta" href={link} target="_blank" rel="noreferrer">
                Start journey ↗
              </a>
            </div>
            {places.length === 4 && (
              <small>
                Some mobile browsers may omit the fourth waypoint. Check the
                route before departure.
              </small>
            )}
          </section>
        )}
      </section>
      <Kindli {...{ apply, active }} />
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
