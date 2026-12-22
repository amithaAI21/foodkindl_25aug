export const meals = [
  "Breakfast",
  "Brunch",
  "Lunch",
  "Evening snack",
  "Dinner",
  "Late snack",
];
export function mealAt(minutes) {
  const h = (minutes % 1440) / 60;
  return meals[
    h < 5
      ? 5
      : h < 11
        ? 0
        : h < 12
          ? 1
          : h < 15
            ? 2
            : h < 19
              ? 3
              : h < 23
                ? 4
                : 5
  ];
}
export const mins = (s) =>
  Number(s.split(":")[0]) * 60 + Number(s.split(":")[1]);
export const clock = (m) =>
  new Date(Math.round(m) * 60000).toISOString().slice(11, 16);
export const label = (m) => clock(m) + (m >= 1440 ? " (+1 day)" : "");
export function departure(time, now = new Date()) {
  const x = new Date(now);
  x.setHours(...time.split(":").map(Number), 0, 0);
  if (x.getTime() < now.getTime() - 60000) x.setDate(x.getDate() + 1);
  return x;
}
export function timeline(start, legs, stops) {
  let t = start;
  const eta = stops.map((s, i) => {
    t += legs[i];
    const arrival = Math.ceil(t);
    t += Number(s.stay);
    return arrival;
  });
  return { eta, finish: Math.ceil(t + legs[stops.length]) };
}
export function atTime(periods, date) {
  if (!periods?.length) return null;
  const stamp = (p) =>
    p?.date
      ? Date.UTC(
          p.date.year,
          p.date.month - 1,
          p.date.day,
          p.hour || 0,
          p.minute || 0,
        ) -
        330 * 60000
      : null;
  if (periods.length === 1 && !periods[0].close && periods[0].open?.hour === 0)
    return true;
  if (periods.some((p) => stamp(p.open) == null || stamp(p.close) == null))
    return null;
  return periods.some((p) => stamp(p.open) <= date && date < stamp(p.close));
}
export function slim(line) {
  if (!line || line.length < 300) return line || [];
  return Array.from(
    { length: 300 },
    (_, i) => line[Math.round((i * (line.length - 1)) / 299)],
  );
}
export function anchor(route, f) {
  const line = route.line;
  if (!line.length) return route.start;
  const lengths = line
    .slice(1)
    .map(([x, y], i) => Math.hypot(x - line[i][0], y - line[i][1]));
  let remaining =
    lengths.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, f));
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i]) {
      const k = remaining / (lengths[i] || 1);
      return {
        latitude: line[i][1] * (1 - k) + line[i + 1][1] * k,
        longitude: line[i][0] * (1 - k) + line[i + 1][0] * k,
      };
    }
    remaining -= lengths[i];
  }
  return route.end;
}
export function parseCommand(raw) {
  const s = raw.trim(),
    changes = {},
    items = [];
  const budget = s.match(
    /(?:₹|rs\.?|under|below|within|budget)\s*₹?\s*([\d,]+)/i,
  );
  if (budget) changes.budget = Number(budget[1].replaceAll(",", ""));
  const start = s.match(
    /(?:from|leaving)\s+([a-z][a-z .'-]*?)(?=\s+(?:to|at|by|for|and|towards)\b|[,!?]|$)/i,
  );
  const end = s.match(
    /(?:office in|heading to|travelling to|reach(?: my office in)?|going to|\bto(?!\s+(?:reach|arrive|eat|plan)\b))\s+([a-z][a-z .'-]*?)(?=\s+(?:by|at|for|before|under|and)\b|[,!?]|$)/i,
  );
  if (start) changes.start = start[1].trim();
  if (end && !/^(?:reach|office|work|my office|eat|plan)\b/i.test(end[1]))
    changes.end = end[1].trim();
  if (/\bcar\b/i.test(s)) changes.mode = "car";
  else if (/\b(?:motorbike|bike)\b/i.test(s)) changes.mode = "bike";
  else if (/\bwalk(?:ing)?\b/i.test(s)) changes.mode = "walking";
  for (const m of s.matchAll(/\b(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b/gi)) {
    if (+m[1] > 12 || +m[1] < 1) continue;
    const prefix = s.slice(0, m.index).split(/[,!.]/).pop();
    changes[/reach|arriv|before|\bby\s*$/i.test(prefix) ? "by" : "leave"] =
      clock(
        ((+m[1] % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0)) * 60 +
          Number(m[2] || 0),
      );
  }
  const count = s.match(/\b([1-4]|one|two|three|four)[ -]stops?/i);
  if (count)
    changes.count =
      Number(count[1]) ||
      ["", "one", "two", "three", "four"].indexOf(count[1].toLowerCase());
  for (let part of s.split(/[,;]|\band\b/i)) {
    const match = part.match(
      /\b(breakfast|brunch|lunch|evening(?: snacks?)?|snacks?|dinner|late snack)\b/i,
    );
    if (!match) continue;
    let name = match[1].toLowerCase();
    let meal = meals.find((x) => x.toLowerCase() === name) || "Evening snack";
    const before = part
      .slice(0, match.index)
      .replace(/^.*?(?:i want|i need|plan |suggest |find )\s*/i, "")
      .replace(/\b(?:for|in the|at)\s*$/i, "")
      .trim();
    const after = part
      .slice(match.index + match[0].length)
      .replace(/^\s*[:–-]\s*/, "")
      .trim();
    let dish = /\b(?:for|in the)\s*$/i.test(part.slice(0, match.index))
      ? before
      : after;
    dish = dish
      .replace(/^(?:a |an )/i, "")
      .replace(
        /\s*(?:under|within|below|on my way|before|at \d|in \w+ by|[.?!]).*$/i,
        "",
      )
      .trim();
    if (
      /\b(?:stop|spots?|route|office|by|reach)\b/i.test(dish) ||
      dish.length > 60
    )
      dish = "";
    items.push({ meal, dish });
  }
  return { changes, items };
}
