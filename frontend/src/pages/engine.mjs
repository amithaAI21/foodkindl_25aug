/* ============================================================
   FOOD WALK MEAL TYPES
============================================================ */

export const meals = [
  "Breakfast",
  "Brunch",
  "Lunch",
  "Evening snack",
  "Dinner",
  "Late snack",
];


/* ============================================================
   AUTOMATIC MEAL SELECTION BASED ON ARRIVAL TIME
============================================================ */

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


/* ============================================================
   CONVERT TIME TO MINUTES
============================================================ */

export const mins = (s) =>
  Number(s.split(":")[0]) * 60 +
  Number(s.split(":")[1]);


/* ============================================================
   CONVERT MINUTES TO CLOCK TIME
============================================================ */

export const clock = (m) =>
  new Date(Math.round(m) * 60000)
    .toISOString()
    .slice(11, 16);


/* ============================================================
   TIME LABEL
============================================================ */

export const label = (m) =>
  clock(m) + (m >= 1440 ? " (+1 day)" : "");


/* ============================================================
   DEPARTURE DATE AND TIME
============================================================ */

export function departure(time, now = new Date()) {
  const x = new Date(now);

  x.setHours(
    ...time.split(":").map(Number),
    0,
    0
  );

  if (x.getTime() < now.getTime() - 60000) {
    x.setDate(x.getDate() + 1);
  }

  return x;
}


/* ============================================================
   JOURNEY TIMELINE AND ARRIVAL CALCULATION
============================================================ */

export function timeline(start, legs, stops) {
  let t = start;

  const eta = stops.map((s, i) => {
    t += legs[i];

    const arrival = Math.ceil(t);

    t += Number(s.stay);

    return arrival;
  });

  return {
    eta,
    finish: Math.ceil(
      t + legs[stops.length]
    ),
  };
}


/* ============================================================
   CHECK RESTAURANT OPENING AT ARRIVAL TIME
============================================================ */

export function atTime(periods, date) {
  if (!periods?.length) return null;

  const stamp = (p) =>
    p?.date
      ? Date.UTC(
          p.date.year,
          p.date.month - 1,
          p.date.day,
          p.hour || 0,
          p.minute || 0
        ) -
        330 * 60000
      : null;

  // Restaurants open 24 hours

  if (
    periods.length === 1 &&
    !periods[0].close &&
    periods[0].open?.hour === 0
  ) {
    return true;
  }

  // Opening hours unavailable

  if (
    periods.some(
      (p) =>
        stamp(p.open) == null ||
        stamp(p.close) == null
    )
  ) {
    return null;
  }

  return periods.some(
    (p) =>
      stamp(p.open) <= date &&
      date < stamp(p.close)
  );
}


/* ============================================================
   REDUCE GOOGLE MAP ROUTE COORDINATES
============================================================ */

export function slim(line) {
  if (!line || line.length < 300) {
    return line || [];
  }

  return Array.from(
    { length: 300 },
    (_, i) =>
      line[
        Math.round(
          (i * (line.length - 1)) / 299
        )
      ]
  );
}


/* ============================================================
   FIND LOCATION ALONG THE ROUTE
============================================================ */

export function anchor(route, f) {
  const line = route.line;

  if (!line.length) {
    return route.start;
  }

  const lengths = line
    .slice(1)
    .map(([x, y], i) =>
      Math.hypot(
        x - line[i][0],
        y - line[i][1]
      )
    );

  let remaining =
    lengths.reduce((a, b) => a + b, 0) *
    Math.min(1, Math.max(0, f));

  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i]) {
      const k =
        remaining / (lengths[i] || 1);

      return {
        latitude:
          line[i][1] * (1 - k) +
          line[i + 1][1] * k,

        longitude:
          line[i][0] * (1 - k) +
          line[i + 1][0] * k,
      };
    }

    remaining -= lengths[i];
  }

  return route.end;
}


/* ============================================================
   REMOVE UNWANTED DASHBOARD TEXT FROM KINDLI
============================================================ */

export function cleanKindli(raw) {
  return raw
    .replace(
      /^[\s\S]*?\bFood stops\b[\s\S]*?\bFind restaurants(?: for stop \d+)?\s*Ask Kindli\s*/i,
      ""
    )
    .replace(
      /^\s*Ask Kindli\s*[:,-]?\s*/i,
      ""
    )
    .trim();
}


/* ============================================================
   KINDLI COMMAND PARSER
============================================================ */

export function parseCommand(raw) {

  /* ==========================================================
     CLEAN MESSAGE AND CORRECT LOCATION SPELLING
  ========================================================== */

  const s = cleanKindli(raw)

    // Handle Goplan / Gopalan and Axis / Axix

    .replace(
      /\bgopa?lan\s+gloa?bal\s+axi[sx]\b/gi,
      "Gopalan Global Axis"
    )

    // Handle 6.10 PM, 6:10 PM and 8.30pm

    .replace(
      /\b(\d{1,2})[.:]([0-5]\d)\s*([ap])\.?\s*m\b\.?/gi,
      "$1:$2 $3m"
    );

  const changes = {};
  const items = [];


  /* ==========================================================
     BUDGET EXTRACTION
  ========================================================== */

  const budget = s.match(
    /(?:\u20B9|rs\.?|budget(?: of)?|under|below|within)\s*\u20B9?\s*(\d[\d,]*\d|\d)\b(?!\s*(?:min|hour|star))/i
  );

  if (budget) {
    changes.budget = Number(
      budget[1].replaceAll(",", "")
    );
  }


  /* ==========================================================
     MAXIMUM DETOUR EXTRACTION
  ========================================================== */

  const detour = s.match(
    /(?:detour(?: of| limit| by)?\s*(\d+)\s*(?:minutes?|mins?)|(\d+)[ -]?(?:minutes?|mins?)\s+detour)/i
  );

  if (detour) {
    changes.extra = Number(
      detour[1] || detour[2]
    );
  }

  if (
    /\b(?:any|unlimited) detour\b/i.test(s)
  ) {
    changes.extra = "";
  }


  /* ==========================================================
     RESTAURANT RATING
  ========================================================== */

  const rating = s.match(
    /(?:rating(?: of)?(?: at least)?\s*([1-5](?:\.\d)?)|([1-5](?:\.\d)?)\s*(?:\+|stars?))/i
  );

  if (rating) {
    changes.rating = Number(
      rating[1] || rating[2]
    );
  }


  /* ==========================================================
     FOOD PREFERENCE
  ========================================================== */

  if (
    /\bnon[ -]?veg(?:etarian)?\b/i.test(s)
  ) {
    changes.diet = "non-veg";
  } else if (
    /\bveg(?:etarian)?\b/i.test(s)
  ) {
    changes.diet = "veg";
  }


  /* ==========================================================
     RESTAURANT TYPE
  ========================================================== */

  if (
    /\b(?:caf[eé]s?|coffee shops?)\b/i.test(s)
  ) {
    changes.kind = "Cafe";
  }

  if (
    /\brestaurants? only\b/i.test(s)
  ) {
    changes.kind = "Restaurant";
  }

  if (
    /\bbaker(?:y|ies)\b/i.test(s)
  ) {
    changes.kind = "Bakery";
  }


  /* ==========================================================
     OPEN AT ARRIVAL
  ========================================================== */

  if (
    /open (?:on|at) arrival|open when i (?:reach|arrive)/i.test(s)
  ) {
    changes.hours = true;
  }


  /* ==========================================================
     STARTING LOCATION
  ========================================================== */

  const start = s.match(
    /(?:from|leaving)\s+([a-z][a-z .'-]*?)(?=\s+(?:to|at|by|for|and|towards)\b|[,!?]|$)/i
  );


  /* ==========================================================
     DESTINATION LOCATION
  ========================================================== */

  const end = s.match(
    /(?:office in|heading to|travelling to|reach(?: my office in)?|going to|\bto(?!\s+(?:reach|arrive|eat|plan)\b))\s+([a-z][a-z .'-]*?)(?=\s+(?:by|at|for|before|under|and)\b|[,!?]|$)/i
  );


  /* ==========================================================
     OFFICE LOCATION
  ========================================================== */

  const office = s.match(
    /\b(?:office|workplace)\s+(?:at|in|near)\s+([a-z][a-z0-9 .'’-]*?)(?=\s+(?:at|by|and|before|for|under|via|with|start(?:s|ing)?|leave|reach)\b|[.,!?;]|$)/i
  );


  if (start) {
    changes.start = start[1].trim();
  }


  if (
    end &&
    !/^(?:reach|office|work|my office|eat|plan)\b/i.test(
      end[1]
    )
  ) {
    changes.end = end[1].trim();
  }


  if (
    office &&
    !/^(?:noon|midnight|morning|night|evening)$/i.test(
      office[1]
    )
  ) {
    changes.end = office[1]
      .trim()
      .replace(
        /\b[a-z]/g,
        (c) => c.toUpperCase()
      );
  }


  /* ==========================================================
     OFFICE BUILDING AND TECH PARK EXTRACTION

     Supports spelling variations such as:
     Goplan Global Axix
     Gopalan Global Axix
     Goplan Global Axis
     Gopalan Global Axis
  ========================================================== */

  const building =
    s.match(
      /\b(Gopalan Global Axis)\b/i
    ) ||
    s.match(
      /\b(?:on|at|in|to|reach|office is)\s+((?:goplan|gopalan)\s+global\s+axis|[a-z][a-z0-9' -]{1,46}?\s+(?:tech park|business park|towers?|campus|it park|global axis))(?=[.,;!?]|\s+(?:and|by|in|at|before|for|under)\b|$)/i
    );


  if (
    building &&
    !/\bfrom\s+gopa?lan global axis/i.test(s)
  ) {
    const name = building[1].trim();

    if (
      /^gopa?lan global axis$/i.test(name)
    ) {
      changes.end =
        "Gopalan Global Axis, Whitefield, Bengaluru";
    } else if (office) {
      changes.end = [
        name,
        office[1],
      ]
        .filter(
          (v, i, a) =>
            a.indexOf(v) === i
        )
        .join(", ");
    }
  }


  /* ==========================================================
     TRAVEL MODE
  ========================================================== */

  if (/\bcar\b/i.test(s)) {
    changes.mode = "car";
  } else if (
    /\b(?:motorbike|bike)\b/i.test(s)
  ) {
    changes.mode = "bike";
  } else if (
    /\bwalk(?:ing)?\b/i.test(s)
  ) {
    changes.mode = "walking";
  }


  /* ==========================================================
     REMOVE INVALID LOCATION VALUES
  ========================================================== */

  if (
    changes.end &&
    /^(?:at|by|before|around|by car|the office)$/i.test(
      changes.end
    )
  ) {
    delete changes.end;
  }

  if (
    changes.start &&
    /^(?:at|by|by car)$/i.test(
      changes.start
    )
  ) {
    delete changes.start;
  }

  if (changes.end) {
    changes.end = changes.end.replace(
      /[.]+$/,
      ""
    );
  }

  if (
    /\b(?:drive|driving)\b/i.test(s)
  ) {
    changes.mode = "car";
  }

  if (/\bon foot\b/i.test(s)) {
    changes.mode = "walking";
  }


  /* ==========================================================
     DEPARTURE AND ARRIVAL TIME EXTRACTION

     Examples:
     Leave at 8 AM
     Leave by 6.10 PM
     Starts at 6 PM
     Reach by 9 PM
     Arrive at 8:30 PM
  ========================================================== */

  let last = 0;

  for (
    const m of s.matchAll(
      /\b(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b/gi
    )
  ) {
    if (+m[1] > 12 || +m[1] < 1) {
      continue;
    }

    const prefix = s.slice(
      last,
      m.index
    );

    last = m.index + m[0].length;


    // Identify the most recent time-related instruction

    const intent = [
      ...prefix.matchAll(
        /\b(leaves?|leaving|depart(?:s|ure|ing)?|start(?:s|ing)?|reach(?:es|ing)?|arriv(?:e|al|ing)|before|back)\b/gi
      ),
    ].at(-1)?.[1];


    // Determine whether this is departure or arrival

    const arrival = intent
      ? /^(reach|arriv|before|back)/i.test(intent)
      : /\bby\s*$/i.test(prefix) ||
        !!changes.leave;


    // Convert AM/PM time to internal HH:mm format

    changes[arrival ? "by" : "leave"] =
      clock(
        (
          (+m[1] % 12) +
          (
            m[3].toLowerCase() === "pm"
              ? 12
              : 0
          )
        ) * 60 +
        Number(m[2] || 0)
      );
  }


  /* ==========================================================
     NUMBER OF FOOD STOPS
  ========================================================== */

  const count = s.match(
    /\b([1-4]|one|two|three|four)[ -]stops?/i
  );

  if (count) {
    changes.count =
      Number(count[1]) ||
      [
        "",
        "one",
        "two",
        "three",
        "four",
      ].indexOf(
        count[1].toLowerCase()
      );
  }


  /* ==========================================================
     MEAL AND DISH EXTRACTION
  ========================================================== */

  for (
    let part of s.split(/[,;]|\band\b/i)
  ) {
    const match = part.match(
      /\b(breakfast|brunch|lunch|evening(?: snacks?)?|snacks?|dinner|late snack)\b/i
    );

    if (!match) continue;

    let name = match[1].toLowerCase();

    let meal =
      meals.find(
        (x) => x.toLowerCase() === name
      ) || "Evening snack";


    /* ========================================================
       EXTRACT DISH BEFORE MEAL
    ======================================================== */

    const before = part
      .slice(0, match.index)
      .replace(
        /^.*?(?:i want|i need|plan |suggest |find )\s*/i,
        ""
      )
      .replace(
        /\b(?:for|in the|at)\s*$/i,
        ""
      )
      .trim();


    /* ========================================================
       EXTRACT DISH AFTER MEAL
    ======================================================== */

    const after = part
      .slice(
        match.index + match[0].length
      )
      .replace(
        /^\s*[:–-]\s*/,
        ""
      )
      .trim();


    let dish =
      /\b(?:for|in the)\s*$/i.test(
        part.slice(0, match.index)
      )
        ? before
        : after;


    /* ========================================================
       CLEAN DISH NAME
    ======================================================== */

    dish = dish
      .replace(
        /^(?:a |an )/i,
        ""
      )
      .replace(
        /\s*(?:under|within|below|on my way|before|at \d|in \w+ by|[.?!]).*$/i,
        ""
      )
      .trim();


    /* ========================================================
       PREVENT OFFICE OR ROUTE TEXT FROM BECOMING A DISH
    ======================================================== */

    if (
      /\b(?:stop|spots?|route|office|by|reach)\b/i.test(dish) ||
      dish.length > 60
    ) {
      dish = "";
    }


    items.push({
      meal,
      dish,
    });
  }


  /* ==========================================================
     RETURN KINDLI COMMAND RESULT
  ========================================================== */

  return {
    changes,
    items,
  };
}