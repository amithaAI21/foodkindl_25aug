import React, { useState, useEffect } from "react";
import { Crosshair, Utensils, ChevronRight } from "lucide-react";
import { call } from "./service";
export function Select({ title, value, options, onChange }) {
  return (
    <label>
      {title}
      <select
        aria-label={title}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {Object.entries(options).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}
export function GPS({ onSet }) {
  const [msg, set] = useState("");
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!navigator.geolocation) return set("Type a location instead.");
          set("Locating…");
          navigator.geolocation.getCurrentPosition(
            ({ coords: c }) => {
              set("");
              onSet(c.latitude + "," + c.longitude);
            },
            () => set("Location unavailable. Enter an area."),
            { timeout: 10000, maximumAge: 30000 },
          );
        }}
      >
        <Crosshair /> Use current location
      </button>
      {msg && <small>{msg}</small>}
    </>
  );
}
const photos = new Map();
export function Photo({ p }) {
  const [src, set] = useState("");
  useEffect(() => {
    set("");
    if (!p.photo) return;
    let live = true;
    if (!photos.has(p.photo))
      photos.set(
        p.photo,
        call("photo", { name: p.photo })
          .then((r) => r.url)
          .catch(() => {
            photos.delete(p.photo);
            return "";
          }),
      );
    photos.get(p.photo).then((url) => {
      if (live) set(url);
    });
    return () => {
      live = false;
    };
  }, [p.photo]);
  return (
    <span className="wphoto">
      {src ? <img alt="" src={src} onError={() => set("")} /> : <Utensils />}
      {src &&
        p.authors?.map((a) => (
          <a key={a.displayName} href={a.uri} target="_blank" rel="noreferrer">
            {a.displayName}
          </a>
        ))}
    </span>
  );
}
export const price = (p) => (p.cost ? "≈₹" + p.cost : "Price unknown");
export function Results({ rows, focus, onFocus, choose, page, setPage }) {
  const n = rows.length,
    max = Math.ceil(n / 5);
  if (!n) return <p>No matching places. Try another dish or a wider area.</p>;
  return (
    <>
      <small>
        Showing {page * 5 + 1}–{Math.min(page * 5 + 5, n)} of {n} · Google Maps
      </small>
      {rows.slice(page * 5, page * 5 + 5).map((p, i) => (
        <div
          className={"wcard " + (p.id === focus?.id ? "wpick" : "")}
          key={p.id}
        >
          <Photo p={p} />
          <button className="wname" onClick={() => onFocus(p)}>
            <strong>
              {i + 1}. {p.name}
            </strong>
            <span>
              ★ {p.rating ?? "—"} · {p.km} km · {price(p)}
            </span>
            {p.credits?.map((a) => (
              <small key={a.provider}>{a.provider}</small>
            ))}
          </button>
          {choose ? (
            <button onClick={() => choose(p)}>Add</button>
          ) : (
            <button
              aria-label={"View details for " + p.name}
              onClick={() => onFocus(p)}
            >
              <ChevronRight />
            </button>
          )}
        </div>
      ))}
      <div className="wrow pages">
        <button disabled={!page} onClick={() => setPage(page - 1)}>
          ‹ Prev
        </button>
        {Array.from({ length: max }, (_, i) => (
          <button key={i} aria-pressed={page === i} onClick={() => setPage(i)}>
            {i + 1}
          </button>
        ))}
        <button disabled={page >= max - 1} onClick={() => setPage(page + 1)}>
          Next ›
        </button>
      </div>
      <small>
        Distances are straight-line. Dish matches, dietary suitability and
        prices need confirmation.
      </small>
    </>
  );
}
export async function share(url) {
  try {
    if (navigator.share) await navigator.share({ url });
    else {
      await navigator.clipboard.writeText(url);
      alert("Link copied");
    }
  } catch (e) {
    if (e.name !== "AbortError") window.prompt("Copy this link", url);
  }
}
