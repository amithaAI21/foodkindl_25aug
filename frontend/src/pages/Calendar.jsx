import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  RefreshCw,
  Utensils,
  UsersRound,
  X,
} from "lucide-react";

import api from "../api";
import "../styles/FoodCalendar.css";

const COOK_TOGETHER_ENDPOINT = "/cook-togethers/";
const DINE_OUT_ENDPOINT = "/dineout/dine-outs/";

/* =========================================================
   API HELPERS
========================================================= */

function extractResults(response) {
  const data = response?.data;

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.results)) {
    return data.results;
  }

  return [];
}

function getDateValue(event) {
  if (event?.starts_at) {
    const date = new Date(event.starts_at);

    return Number.isNaN(date.getTime())
      ? null
      : date;
  }

  if (!event?.event_date) {
    return null;
  }

  const date = new Date(
    `${event.event_date}T${event.start_time || "00:00:00"}`
  );

  return Number.isNaN(date.getTime())
    ? null
    : date;
}

function getTimeLabel(event) {
  const date = getDateValue(event);

  if (!date) {
    return "Time not specified";
  }

  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getFullDateLabel(event) {
  const date = getDateValue(event);

  if (!date) {
    return "Date not specified";
  }

  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function dateKey(date) {
  if (!date) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/* =========================================================
   NORMALIZE COOK TOGETHER
========================================================= */

function normalizeCookTogether(invite) {
  return {
    ...invite,
    calendar_type: "cook_together",
    unique_key: `cook-${invite.id}`,
    type_label: "Cook Together",
    type_icon: "🍳",
    details_route: `/food-invites/${invite.id}`,
    title: invite.title || invite.dish || "Cook Together",
    location:
      invite.location_name ||
      invite.exact_address ||
      "Location not specified",
    attendees: Number(
      invite.approved_guest_count ||
        invite.accepted_guests ||
        0
    ),
    eventDate: getDateValue(invite),
  };
}

/* =========================================================
   NORMALIZE DINE OUT
========================================================= */

function normalizeDineOut(invite) {
  return {
    ...invite,
    calendar_type: "dine_out",
    unique_key: `dine-${invite.id}`,
    type_label: "Dine & Connect",
    type_icon: "🍽️",
    details_route: `/dine-out/${invite.id}`,
    title: invite.title || invite.restaurant_name || "Dine & Connect",
    location:
      invite.restaurant_address ||
      invite.restaurant_name ||
      "Location not specified",
    attendees: Number(
      invite.accepted_guests ||
        invite.approved_guest_count ||
        0
    ),
    eventDate: getDateValue(invite),
  };
}

/* =========================================================
   CALENDAR HELPERS
========================================================= */

function buildCalendarDays(currentMonth) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startOffset = firstDay.getDay();
  const totalDays = lastDay.getDate();
  const previousMonthLastDay = new Date(year, month, 0).getDate();

  const cells = [];

  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const day = previousMonthLastDay - i;

    cells.push({
      date: new Date(year, month - 1, day),
      currentMonth: false,
    });
  }

  for (let day = 1; day <= totalDays; day += 1) {
    cells.push({
      date: new Date(year, month, day),
      currentMonth: true,
    });
  }

  let nextDay = 1;

  while (cells.length < 42) {
    cells.push({
      date: new Date(year, month + 1, nextDay),
      currentMonth: false,
    });

    nextDay += 1;
  }

  return cells;
}

/* =========================================================
   COMPACT CALENDAR + AGENDA
========================================================= */

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const longDay = new Intl.DateTimeFormat("en-IN", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
});
const shortDay = new Intl.DateTimeFormat("en-IN", { weekday: "long" });
const monthFormat = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" });
const shortMonth = new Intl.DateTimeFormat("en-IN", { month: "short" });

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function EventRow({ event, onSelect }) {
  const isCook = event.calendar_type === "cook_together";
  return (
    <button type="button" className="fkc-event-row" onClick={() => onSelect(event)}>
      <span className="fkc-date-tile" aria-hidden="true">
        <strong>{event.eventDate.getDate()}</strong>
        <small>{shortMonth.format(event.eventDate)}</small>
      </span>
      <span className="fkc-event-content">
        <span className={`fkc-event-kind ${isCook ? "is-cook" : "is-dine"}`}>
          <i aria-hidden="true" />{event.type_label}
        </span>
        <strong className="fkc-event-title">{event.title}</strong>
        <span className="fkc-event-meta">
          <span><Clock3 size={14} aria-hidden="true" />{getTimeLabel(event)}</span>
          <span><MapPin size={14} aria-hidden="true" />{event.location}</span>
        </span>
      </span>
      <ChevronRight className="fkc-event-arrow" size={19} aria-hidden="true" />
    </button>
  );
}

export default function Calendar() {
  const navigate = useNavigate();
  const [today, setToday] = useState(() => new Date());
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const requestVersion = useRef(0);
  const modalRef = useRef(null);
  const closeRef = useRef(null);
  const previousFocusRef = useRef(null);

  // Preserve the existing endpoints and eligibility rules. Partial request
  // failures are visible instead of being mistaken for an empty calendar.
  const loadCalendarEvents = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError("");
    try {
      const requests = [
        { type: "cook-approved", url: `${COOK_TOGETHER_ENDPOINT}my-invitations/?status=approved` },
        { type: "cook-hosted", url: `${COOK_TOGETHER_ENDPOINT}created-by-me/` },
        { type: "dine", url: DINE_OUT_ENDPOINT },
      ];
      const results = await Promise.allSettled(requests.map(({ url }) => api.get(url)));
      if (version !== requestVersion.current) return;
      let calendarEvents = [];
      let failures = 0;
      results.forEach((result, index) => {
        if (result.status !== "fulfilled") {
          failures += 1;
          console.error("CALENDAR REQUEST FAILED:", requests[index].type, result.reason);
          return;
        }
        const rows = extractResults(result.value);
        const valid = rows.filter((invite) => {
          const status = String(invite.status || "").toLowerCase();
          return invite.id != null && status !== "draft" && status !== "cancelled";
        });
        if (requests[index].type !== "dine") {
          calendarEvents.push(...valid.map(normalizeCookTogether));
        } else {
          const approved = valid.filter((invite) =>
            Boolean(invite.is_host) ||
            String(invite.my_response_status || "").toLowerCase() === "accepted"
          );
          calendarEvents.push(...approved.map(normalizeDineOut));
        }
      });
      if (failures === requests.length) {
        setError("Unable to load your food calendar. Please refresh to try again.");
        return; // Keep any previously loaded events on a complete failure.
      }
      calendarEvents = [...new Map(calendarEvents.map(event => [event.unique_key, event])).values()]
        .filter(event => event.eventDate)
        .sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime());
      setEvents(calendarEvents);
      if (failures > 0) setError("Some invitations could not be loaded. Refresh to try again.");
    } catch (requestError) {
      if (version === requestVersion.current) {
        console.error("FOODKINDL CALENDAR ERROR:", requestError);
        setError("Unable to load your FoodKindl calendar.");
      }
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCalendarEvents();
    function refreshCalendar() {
      setToday(new Date());
      loadCalendarEvents();
    }
    window.addEventListener("focus", refreshCalendar);
    const timer = window.setInterval(() => setToday(new Date()), 60000);
    return () => {
      requestVersion.current += 1;
      window.removeEventListener("focus", refreshCalendar);
      window.clearInterval(timer);
    };
  }, [loadCalendarEvents]);

  const calendarDays = useMemo(() => buildCalendarDays(currentMonth), [currentMonth]);
  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const event of events) {
      const key = dateKey(event.eventDate);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(event);
    }
    return map;
  }, [events]);
  const selectedKey = dateKey(selectedDate);
  const todayKey = dateKey(today);
  const selectedEvents = eventsByDate.get(selectedKey) || [];
  const monthEvents = useMemo(() => events.filter(event =>
    event.eventDate.getFullYear() === currentMonth.getFullYear() &&
    event.eventDate.getMonth() === currentMonth.getMonth()
  ), [events, currentMonth]);
  const upcomingEvents = useMemo(() => events.filter(
    event => event.eventDate.getTime() >= today.getTime()
  ), [events, today]);
  const monthLabel = monthFormat.format(currentMonth);
  const selectedDateLabel = longDay.format(selectedDate);
  const upcomingShown = upcomingEvents.slice(0, 5);

  function changeMonth(delta) {
    const next = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + delta, 1);
    setCurrentMonth(next);
    // Keep the same day-of-month where possible (e.g. Jan 31 -> Feb 28).
    const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    setSelectedDate(new Date(next.getFullYear(), next.getMonth(), Math.min(selectedDate.getDate(), last)));
  }

  function chooseDay(day) {
    setSelectedDate(day);
    if (day.getFullYear() !== currentMonth.getFullYear() || day.getMonth() !== currentMonth.getMonth()) {
      setCurrentMonth(startOfMonth(day));
    }
  }

  function goToday() {
    const now = new Date();
    setToday(now);
    setCurrentMonth(startOfMonth(now));
    setSelectedDate(now);
  }

  function openEvent(event) {
    previousFocusRef.current = document.activeElement;
    setSelectedEvent(event);
  }

  useEffect(() => {
    if (!selectedEvent) return;
    closeRef.current?.focus();
    function onKey(event) {
      if (event.key === "Escape") {
        setSelectedEvent(null);
      } else if (event.key === "Tab") {
        const items = modalRef.current?.querySelectorAll("button:not(:disabled), a[href]");
        if (!items?.length) return;
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previousFocusRef.current?.focus();
    };
  }, [selectedEvent]);

  return (
    <main className="fk-calendar-v2">
      <div className="fkc-wrap">
        <header className="fkc-page-header">
          <div>
            <p className="fkc-kicker">FOODKINDL PLANNER</p>
            <h1>Your food calendar</h1>
            <p className="fkc-intro">Keep track of the meals and moments you’ll share.</p>
          </div>
          <button type="button" className="fkc-secondary fkc-refresh" onClick={loadCalendarEvents} disabled={loading}>
            <RefreshCw size={17} className={loading ? "fkc-spinning" : ""} aria-hidden="true" />
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </header>

        {error && <p className="fkc-alert" role="alert">{error}</p>}

        <div className="fkc-layout">
          <section className="fkc-card fkc-calendar" aria-label="Monthly calendar">
            <div className="fkc-month-top">
              <div className="fkc-month-heading">
                <span className="fkc-calendar-icon"><CalendarDays size={22} aria-hidden="true" /></span>
                <div>
                  <h2 aria-live="polite">{monthLabel}</h2>
                  <p>{loading && !events.length ? "Loading invitations…" : `${monthEvents.length} ${monthEvents.length === 1 ? "plan" : "plans"} this month`}</p>
                </div>
              </div>
              <div className="fkc-nav">
                <button type="button" className="fkc-icon-button" onClick={() => changeMonth(-1)} aria-label="Previous month" title="Previous month"><ChevronLeft size={22} /></button>
                <button type="button" className="fkc-icon-button" onClick={() => changeMonth(1)} aria-label="Next month" title="Next month"><ChevronRight size={22} /></button>
              </div>
            </div>

            <div className="fkc-weekdays" aria-hidden="true">{WEEKDAYS.map(day => <span key={day}>{day}</span>)}</div>
            <div className="fkc-grid" key={dateKey(currentMonth)} aria-label={monthLabel}>
              {calendarDays.map(({ date, currentMonth: inMonth }) => {
                const key = dateKey(date);
                const dayEvents = eventsByDate.get(key) || [];
                const isToday = key === todayKey;
                const isSelected = key === selectedKey;
                const classes = ["fkc-day", !inMonth && "is-outside", isToday && "is-today", dayEvents.length > 0 && "has-invite", isSelected && "is-selected"].filter(Boolean).join(" ");
                return (
                  <button key={key} type="button" className={classes}
                    onClick={() => chooseDay(date)}
                    aria-label={`${longDay.format(date)}${isToday ? ", today" : ""}, ${dayEvents.length} ${dayEvents.length === 1 ? "invitation" : "invitations"}`}
                    aria-current={isToday ? "date" : undefined} aria-pressed={isSelected}>
                    <span className="fkc-day-number">{date.getDate()}</span>
                    {dayEvents.length > 0 && <span className="fkc-invite-dot" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <div className="fkc-calendar-bottom">
              <div className="fkc-legend">
                <span><i className="fkc-legend-today" />Today</span>
                <span><i className="fkc-legend-invite" />Invitations</span>
                <span><i className="fkc-legend-selected" />Selected</span>
              </div>
              <button type="button" className="fkc-today-button" onClick={goToday}>Today</button>
            </div>
            <p className="fkc-panel-hint">Select a date to see the invitations planned for that day.</p>
          </section>

          <section className="fkc-agenda" aria-label="Food invitations agenda">
            <section className="fkc-card fkc-daily">
              <div className="fkc-daily-heading">
                <div className={`fkc-selected-tile ${selectedKey === todayKey ? "is-today" : ""}`} aria-hidden="true">
                  <strong>{selectedDate.getDate()}</strong>
                  <span>{shortMonth.format(selectedDate)}</span>
                </div>
                <div className="fkc-daily-copy">
                  <span className="fkc-day-label">{selectedKey === todayKey ? "TODAY" : shortDay.format(selectedDate).toUpperCase()}</span>
                  <h2>{selectedDateLabel}</h2>
                  <p>{selectedEvents.length} {selectedEvents.length === 1 ? "food experience" : "food experiences"}</p>
                </div>
              </div>
              <div className="fkc-daily-body">
                {loading && !events.length ? <p className="fkc-status" role="status">Loading your food experiences…</p> : selectedEvents.length ? (
                  <div className="fkc-event-list">{selectedEvents.map(event => <EventRow key={event.unique_key} event={event} onSelect={openEvent} />)}</div>
                ) : (
                  <div className="fkc-empty">
                    <span className="fkc-empty-icon"><Utensils size={23} aria-hidden="true" /></span>
                    <div><h3>{error && !events.length ? "Invitations unavailable" : "No plans on this day"}</h3><p>{error && !events.length ? "Refresh your calendar to try again." : "Choose another date or explore a new food experience."}</p></div>
                  </div>
                )}
              </div>
            </section>

            <section className="fkc-card fkc-upcoming">
              <div className="fkc-section-heading">
                <div><h2>Upcoming invitations</h2><p>{upcomingEvents.length} upcoming {upcomingEvents.length === 1 ? "experience" : "experiences"}</p></div>
                <span className="fkc-upcoming-icon"><Clock3 size={21} aria-hidden="true" /></span>
              </div>
              <div className="fkc-event-list">
                {upcomingShown.length ? upcomingShown.map(event => <EventRow key={event.unique_key} event={event} onSelect={openEvent} />) : (
                  <p className="fkc-status">{loading ? "Loading invitations…" : error && !events.length ? "Refresh to load upcoming invitations." : "Accepted and hosted food experiences will appear here."}</p>
                )}
              </div>
              {upcomingEvents.length > upcomingShown.length && <p className="fkc-more">{upcomingEvents.length - upcomingShown.length} more upcoming. View Food Invites to explore.</p>}
              <button type="button" className="fkc-primary" onClick={() => navigate("/food-invites")}>
                <Utensils size={17} aria-hidden="true" />View food invites<ChevronRight size={18} aria-hidden="true" />
              </button>
            </section>
          </section>
        </div>
      </div>

      {selectedEvent && (
        <div className="fkc-modal-backdrop" onClick={() => setSelectedEvent(null)}>
          <article className="fkc-modal" role="dialog" aria-modal="true" aria-labelledby="fkc-event-heading" ref={modalRef} onClick={event => event.stopPropagation()}>
            <button ref={closeRef} type="button" className="fkc-icon-button fkc-close" onClick={() => setSelectedEvent(null)} aria-label="Close event details"><X size={21} /></button>
            <span className={`fkc-event-kind ${selectedEvent.calendar_type === "cook_together" ? "is-cook" : "is-dine"}`}><i />{selectedEvent.type_label}</span>
            <h2 id="fkc-event-heading">{selectedEvent.title}</h2>
            <div className="fkc-modal-details">
              <p><CalendarDays size={19} />{getFullDateLabel(selectedEvent)}</p>
              <p><MapPin size={19} />{selectedEvent.location}</p>
              <p><UsersRound size={19} />{selectedEvent.attendees} confirmed</p>
              <p><Clock3 size={19} />{getTimeLabel(selectedEvent)}</p>
            </div>
            <button type="button" className="fkc-primary" onClick={() => navigate(selectedEvent.details_route)}>View event details<ChevronRight size={18} /></button>
          </article>
        </div>
      )}
    </main>
  );
}
