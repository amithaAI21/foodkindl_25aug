import React, { useState, useEffect, useRef } from "react";
import { Crosshair } from "lucide-react";
import { maps } from "./WalkMaps.jsx";

export default function LocationField({ origin = false, value, update }) {
  const [list, setList] = useState([]),
    [focused, focus] = useState(false),
    [status, note] = useState(""),
    [index, setIndex] = useState(-1);
  const seq = useRef(0),
    latest = useRef(update);
  latest.current = update;
  const gps = /^-?[\d.]+,\s*-?[\d.]+$/.test(value);
  const name = origin ? "From" : "To";
  useEffect(() => {
    const id = ++seq.current;
    setIndex(-1);
    setList([]);
    note("");
    if (!focused || gps || value.trim().length < 3) return;
    const timer = setTimeout(async () => {
      try {
        const googleMaps = await maps();
        const { AutocompleteSuggestion } =
          await googleMaps.importLibrary("places");
        if (id !== seq.current) return;
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: value.trim(),
          includedRegionCodes: ["in"],
          language: "en",
          region: "in",
        });
        if (id === seq.current)
          setList(
            res.suggestions
              .map(({ placePrediction: p }) =>
                p?.text ? { text: p.text.toString(), id: p.placeId } : null,
              )
              .filter(Boolean)
              .slice(0, 5),
          );
      } catch {
        if (id === seq.current) note("Type a complete address to continue.");
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      seq.current++;
    };
  }, [value, focused, gps]);
  function choose(v) {
    setList([]);
    focus(false);
    update(v.text, v.id);
  }
  function locate() {
    if (!navigator.geolocation) return note("Enter a starting point.");
    const id = ++seq.current;
    note("Locating…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (seq.current === id)
          latest.current(coords.latitude + "," + coords.longitude);
      },
      () => {
        if (id === seq.current) note("Location unavailable. Enter your start.");
      },
      { timeout: 10000, maximumAge: 30000 },
    );
  }
  const id = origin ? "fkFrom" : "fkTo";
  return (
    <div className="fkLoc">
      <label htmlFor={id}>{name}</label>
      <div className="fkLine">
        <input
          id={id}
          role="combobox"
          aria-expanded={!!list.length}
          aria-controls={id + "List"}
          aria-autocomplete="list"
          aria-activedescendant={index >= 0 ? id + index : undefined}
          autoComplete="off"
          placeholder={origin ? "Start or area" : "Destination or round trip"}
          value={gps ? "Current location" : value}
          maxLength={180}
          onFocus={(e) => {
            focus(true);
            if (gps) e.target.select();
          }}
          onBlur={() => focus(false)}
          onChange={(e) => {
            focus(true);
            update(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setList([]);
            if (!list.length) return;
            if (["ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              setIndex(
                (index + (e.key === "ArrowUp" ? -1 : 1) + list.length) %
                  list.length,
              );
            }
            if (e.key === "Enter" && index >= 0) {
              e.preventDefault();
              choose(list[index]);
              e.currentTarget.blur();
            }
          }}
        />
        {origin && (
          <button
            type="button"
            onClick={locate}
            title="Use current location"
            aria-label="Use current location"
          >
            <Crosshair />
          </button>
        )}
      </div>
      {focused && list.length > 0 && (
        <div className="fkSuggestions" role="listbox" id={id + "List"}>
          {list.map((v, i) => (
            <button
              key={i}
              role="option"
              id={id + i}
              aria-selected={i === index}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(v)}
            >
              {v.text}
            </button>
          ))}
          <small>Google Maps</small>
        </div>
      )}
      {status && <small role="status">{status}</small>}
    </div>
  );
}
