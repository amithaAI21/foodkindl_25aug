
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import { Link, useLocation } from "react-router-dom";
import { Bell, ChefHat, Utensils, X } from "lucide-react";

import api from "../api";
import "../styles/InvitationNotifications.css";

const sources = [
  {
    name: "Cook Together",
    type: "cook_together",
    prefix: "cook",
    url: "/cook-togethers/my-invitations/?status=pending"
  },
  {
    name: "Dine Out",
    type: "dine_out",
    prefix: "dine",
    url: "/dineout/dine-outs/invitations/"
  }
];

export function eventStart(event) {
  return new Date(
    event.starts_at ||
    (event.event_date && event.start_time
      ? `${event.event_date}T${event.start_time}`
      : NaN)
  ).getTime();
}

export function confirmed(event) {
  const status = String(event.status || "").toLowerCase();

  if (
    status &&
    !["published", "approved", "accepted", "hosting", "joined"].includes(status)
  ) {
    return false;
  }

  return (
    [true, 1, "true"].includes(event.is_host) ||
    ["approved", "accepted", "joined"].includes(
      String(
        event.my_invitation_status ||
        event.my_response_status ||
        event.display_status ||
        ""
      ).toLowerCase()
    )
  );
}

export function addCalendar(event) {
  const start = eventStart(event);

  if (!Number.isFinite(start)) return;

  const stamp = ms =>
    new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

  const escape = value =>
    String(value || "")
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/[,;]/g, m => "\\" + m);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FoodKindl//Events//EN",
    "BEGIN:VEVENT",
    `UID:${event.notificationType || event.invite_type}-${event.id}@foodkindl.com`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(start)}`,
    `SUMMARY:${escape(
      event.title || event.dish || event.restaurant_name || "FoodKindl gathering"
    )}`,
    `LOCATION:${escape(event.location_name || event.restaurant_name)}`
  ];

  for (const minutes of [1440, 60, 15]) {
    lines.push(
      "BEGIN:VALARM",
      `TRIGGER:-PT${minutes}M`,
      "ACTION:DISPLAY",
      "DESCRIPTION:FoodKindl event reminder",
      "END:VALARM"
    );
  }

  lines.push("END:VEVENT", "END:VCALENDAR", "");

  const url = URL.createObjectURL(
    new Blob([lines.join("\r\n")], {
      type: "text/calendar;charset=utf-8"
    })
  );

  const a = document.createElement("a");
  a.href = url;
  a.download = "foodkindl-event.ics";
  a.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function fetchEvents(signal) {
  const endpoints = [
    ["cook_together", "/cook-togethers/my-invitations/?status=approved"],
    ["cook_together", "/cook-togethers/created-by-me/"],
    ["dine_out", "/dineout/dine-outs/"]
  ];

  const results = await Promise.allSettled(
    endpoints.map(async ([type, initial]) => {
      let path = initial;
      const rows = [];
      const visited = new Set();

      while (path) {
        if (visited.has(path) || visited.size >= 100) {
          throw Error("Incomplete events");
        }

        visited.add(path);

        const { data } = await api.get(path, {
          signal,
          timeout: 12000
        });

        const list = Array.isArray(data) ? data : data.results;

        if (!Array.isArray(list)) {
          throw Error("Invalid events");
        }

        for (const event of list) {
          if (confirmed(event)) {
            rows.push({
              ...event,
              notificationType: type
            });
          }
        }

        if (!data.next) break;

        const next = new URL(data.next, window.location.origin);
        const base = initial.split("?")[0];

        if (!next.pathname.endsWith(base)) {
          throw Error("Invalid pagination");
        }

        const params = new URLSearchParams(next.search);

        if (initial.includes("status=approved")) {
          params.set("status", "approved");
        }

        path = base + "?" + params;
      }

      return rows;
    })
  );

  return {
    events: [
      ...new Map(
        results
          .flatMap(result =>
            result.status === "fulfilled" ? result.value : []
          )
          .map(event => [
            `${event.notificationType}-${event.id}`,
            event
          ])
      ).values()
    ],
    failed: results.some(result => result.status === "rejected")
  };
}

const Context = createContext(null);

const emptySources = () => ({
  cook: [],
  dine: []
});

function readSaved(key) {
  if (!key) return [];

  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");

    return Array.isArray(value)
      ? value.filter(item => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function invitationPath(item) {
  return item.notificationType === "dine_out"
    ? "/dine-out/" + encodeURIComponent(item.id)
    : "/food-invites/" + encodeURIComponent(item.id);
}

function hostName(item) {
  const name =
    item.host_name ||
    item.host?.name ||
    item.host?.full_name ||
    item.host?.username;

  return typeof name === "string" && !name.includes("@")
    ? name
    : "A FoodKindl member";
}

async function fetchSource(source, userId, signal) {
  let path = source.url;

  const items = new Map();
  const visited = new Set();

  while (path) {
    if (visited.has(path) || visited.size >= 100) {
      throw new Error("Incomplete invitation list");
    }

    visited.add(path);

    const { data } = await api.get(path, {
      signal,
      timeout: 12000
    });

    const rows = Array.isArray(data) ? data : data?.results;

    if (!Array.isArray(rows)) {
      throw new Error("Unexpected invitation response");
    }

    for (const event of rows) {
      if (
        !event ||
        event.id == null ||
        event.is_host ||
        String(event.host?.id ?? event.host_id ?? "") === String(userId)
      ) {
        continue;
      }

      const response = String(
        source.prefix === "dine"
          ? event.my_response_status || ""
          : event.my_invitation_status || "pending"
      ).toLowerCase();

      if (
        response !== "pending" ||
        (event.status &&
          String(event.status).toLowerCase() !== "published")
      ) {
        continue;
      }

      const key = source.prefix + "-" + event.id;

      items.set(key, {
        ...event,
        key,
        notificationType: source.type
      });
    }

    if (!Array.isArray(data) && data.next) {
      const next = new URL(data.next, window.location.origin);
      const base = source.url.split("?")[0];

      if (!next.pathname.endsWith(base)) {
        throw new Error("Unexpected pagination URL");
      }

      const params = new URLSearchParams(next.search);

      if (source.prefix === "cook") {
        params.set("status", "pending");
      }

      path = base + "?" + params.toString();
    } else {
      path = null;
    }
  }

  return [...items.values()];
}

export function InvitationNotificationsProvider({
  userId,
  children
}) {
  const location = useLocation();

  const storageKey =
    userId == null
      ? null
      : "foodkindl:invitation-read:v1:" + userId;

  const [readKeys, setReadKeys] = useState(() =>
    readSaved(storageKey)
  );

  const readRef = useRef(readKeys);

  const [bySource, setBySource] = useState(emptySources);
  const [failedSources, setFailedSources] = useState([]);
  const [loading, setLoading] = useState(userId != null);
  const [toast, setToast] = useState(null);

  const [reminders, setReminders] = useState([]);
  const [reminderFailed, setReminderFailed] = useState(false);
  const [reminderToast, setReminderToast] = useState(null);

  // Reminder fetching

  useEffect(() => {
    setReminders([]);
    setReminderToast(null);
    setReminderFailed(false);

    if (userId == null) return;

    let alive = true;
    let busy = false;

    const controller = new AbortController();

    const key = `foodkindl:reminder-alerts:v1:${userId}`;
    const alerted = new Set(readSaved(key));

    async function check() {
      if (busy || document.visibilityState !== "visible") return;

      busy = true;

      try {
        const { events, failed } = await fetchEvents(
          controller.signal
        );

        if (!alive) return;

        setReminderFailed(failed);

        const now = Date.now();

        const due = events
          .flatMap(event => {
            const start = eventStart(event);
            const left = (start - now) / 60000;

            if (!(left > 0 && left <= 1440)) return [];

            const minutes =
              left <= 15 ? 15 : left <= 60 ? 60 : 1440;

            return [
              {
                ...event,
                key: `reminder-${event.notificationType}-${event.id}-${start}-${minutes}`,
                minutes
              }
            ];
          })
          .sort((a, b) => eventStart(a) - eventStart(b));

        setReminders(due);

        const fresh = due.filter(
          event => !alerted.has(event.key)
        );

        if (fresh.length) {
          fresh.forEach(event => alerted.add(event.key));

          try {
            localStorage.setItem(
              key,
              JSON.stringify([...alerted])
            );
          } catch {}

          setReminderToast(fresh[0]);
        }
      } catch {
        if (alive) setReminderFailed(true);
      } finally {
        busy = false;
      }
    }

    check();

    const timer = window.setInterval(check, 60000);

    window.addEventListener("focus", check);

    document.addEventListener("visibilitychange", check);

    return () => {
      alive = false;
      controller.abort();

      clearInterval(timer);

      window.removeEventListener("focus", check);

      document.removeEventListener("visibilitychange", check);
    };
  }, [userId, location.pathname]);

  const snapshot = useRef(emptySources());
  const seen = useRef(new Set());
  const requestRef = useRef(null);
  const generation = useRef(0);
  const mounted = useRef(false);

  // Mark notifications as read

  const markRead = useCallback(
    keys => {
      if (!Array.isArray(keys) || !keys.length) return;

      const merged = [
        ...new Set([
          ...readRef.current,
          ...readSaved(storageKey),
          ...keys
        ])
      ];

      // Update ref and React state immediately
      readRef.current = merged;
      setReadKeys(merged);

      // Save read status in local storage
      if (storageKey) {
        try {
          localStorage.setItem(
            storageKey,
            JSON.stringify(merged)
          );
        } catch {}
      }

      // Remove matching invitation toast
      setToast(previous =>
        previous
          ? previous.filter(item => !keys.includes(item.key))
          : previous
      );

      // Remove matching reminder toast
      setReminderToast(previous =>
        previous && keys.includes(previous.key)
          ? null
          : previous
      );
    },
    [storageKey]
  );

  // Refresh invitations

  const refresh = useCallback(
    async (force = false) => {
      if (userId == null || !mounted.current) return;

      if (requestRef.current && !force) return;

      requestRef.current?.abort();

      const controller = new AbortController();

      requestRef.current = controller;

      const serial = ++generation.current;

      const results = await Promise.allSettled(
        sources.map(source =>
          fetchSource(source, userId, controller.signal)
        )
      );

      if (
        !mounted.current ||
        serial !== generation.current
      ) {
        return;
      }

      requestRef.current = null;

      const next = { ...snapshot.current };

      const failed = [];
      const newlySeen = [];

      results.forEach((result, index) => {
        const source = sources[index];

        if (result.status === "fulfilled") {
          next[source.prefix] = result.value;

          for (const item of result.value) {
            if (
              !seen.current.has(item.key) &&
              !readRef.current.includes(item.key)
            ) {
              newlySeen.push(item);
            }

            seen.current.add(item.key);
          }
        } else {
          failed.push(source.name);

          if (
            [401, 403].includes(
              result.reason?.response?.status
            )
          ) {
            next[source.prefix] = [];
          }
        }
      });

      snapshot.current = next;

      setBySource(next);
      setFailedSources(failed);
      setLoading(false);

      setToast(previous => {
        const active = new Set(
          Object.values(next)
            .flat()
            .map(item => item.key)
        );

        const retained = (previous || []).filter(
          item =>
            active.has(item.key) &&
            !readRef.current.includes(item.key)
        );

        const merged = [
          ...new Map(
            [...retained, ...newlySeen].map(item => [
              item.key,
              item
            ])
          ).values()
        ];

        return merged.length ? merged : null;
      });
    },
    [userId]
  );

  // Initial load and automatic refresh

  useEffect(() => {
    mounted.current = true;

    if (userId == null) {
      return () => {
        mounted.current = false;
      };
    }

    refresh();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    }, 15000);

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    };

    const onStorage = event => {
      if (event.key !== storageKey) return;

      const keys = readSaved(storageKey);

      readRef.current = keys;
      setReadKeys(keys);

      setToast(previous =>
        previous?.filter(item => !keys.includes(item.key)) || null
      );

      setReminderToast(previous =>
        previous && keys.includes(previous.key)
          ? null
          : previous
      );
    };

    window.addEventListener("focus", onVisible);

    document.addEventListener("visibilitychange", onVisible);

    window.addEventListener("storage", onStorage);

    return () => {
      mounted.current = false;

      generation.current += 1;

      requestRef.current?.abort();
      requestRef.current = null;

      window.clearInterval(interval);

      window.removeEventListener("focus", onVisible);

      document.removeEventListener("visibilitychange", onVisible);

      window.removeEventListener("storage", onStorage);
    };
  }, [userId, refresh, storageKey]);

  useEffect(() => {
    refresh();
  }, [location.pathname, refresh]);

  // Remove invitation

  const removeInvitation = useCallback(
    item => {
      const prefix =
        item.notificationType === "dine_out"
          ? "dine"
          : "cook";

      const next = {
        ...snapshot.current,
        [prefix]: snapshot.current[prefix].filter(
          value => value.key !== item.key
        )
      };

      snapshot.current = next;

      setBySource(next);

      markRead([item.key]);
    },
    [markRead]
  );

  // Invitation data

  const invitations = useMemo(
    () => [...bySource.cook, ...bySource.dine],
    [bySource]
  );

  const unread = useMemo(
    () =>
      invitations.filter(
        item => !readKeys.includes(item.key)
      ),
    [invitations, readKeys]
  );

  // Reminder unread state

  const reminderUnread = useMemo(
    () =>
      reminders.filter(
        event => !readKeys.includes(event.key)
      ),
    [reminders, readKeys]
  );

  // Combine invitation and reminder unread keys

  const allUnreadKeys = useMemo(
    () =>
      new Set([
        ...unread.map(item => item.key),
        ...reminderUnread.map(item => item.key)
      ]),
    [unread, reminderUnread]
  );

  const markAllRead = useCallback(
    () => {
      markRead([
        ...invitations,
        ...reminders
      ].map(item => item.key));
    },
    [invitations, reminders, markRead]
  );

  const dismiss = useCallback(
    () => setToast(null),
    []
  );

  // Context value

  const value = {
    invitations,
    unreadCount: unread.length + reminderUnread.length,
    reminders,
    reminderFailed,
    unreadKeys: allUnreadKeys,
    loading,
    failedSources,
    refresh,
    markRead,
    markAllRead,
    removeInvitation
  };

  return (
    <Context.Provider value={value}>

      {children}

      {userId != null &&
        reminderToast &&
        !toast?.length &&
        location.pathname !== "/notifications" &&
        !location.pathname.startsWith("/partner") && (

          <div className="fk-invite-toast" role="status">

            <span className="fk-invite-toast-icon">
              <Bell size={23} />
            </span>

            <div className="fk-invite-toast-body">

              <strong>Upcoming food gathering</strong>

              <span>
                {reminderToast.title ||
                  reminderToast.dish ||
                  "Your event"}{" "}
                starts within{" "}
                {reminderToast.minutes === 1440
                  ? "24 hours"
                  : reminderToast.minutes + " minutes"}.
              </span>

              <Link
                to={invitationPath(reminderToast)}
                onClick={() => {
                  markRead([reminderToast.key]);
                  setReminderToast(null);
                }}
              >
                View event
              </Link>

            </div>

            <button
              type="button"
              className="fk-invite-toast-close"
              aria-label="Dismiss reminder"
              onClick={() => {
                markRead([reminderToast.key]);
                setReminderToast(null);
              }}
            >
              <X size={18} />
            </button>

          </div>
        )}

      {userId != null && (
        <InvitationToast
          items={toast}
          dismiss={dismiss}
          markRead={markRead}
        />
      )}

    </Context.Provider>
  );
}

export function useInvitationNotifications() {
  const value = useContext(Context);

  if (!value) {
    throw new Error(
      "InvitationNotificationsProvider must wrap App"
    );
  }

  return value;
}

function InvitationToast({
  items,
  dismiss,
  markRead
}) {
  const location = useLocation();

  const [paused, setPaused] = useState(false);

  const visible =
    items?.length > 0 &&
    location.pathname !== "/notifications" &&
    !location.pathname.startsWith("/partner");

  useEffect(() => {
    if (!visible || paused) return;

    const timer = window.setTimeout(dismiss, 8000);

    return () => window.clearTimeout(timer);
  }, [visible, items, dismiss, paused]);

  if (!visible) return null;

  const item = items[0];

  const multiple = items.length > 1;

  const Icon = multiple
    ? Bell
    : item.notificationType === "dine_out"
      ? Utensils
      : ChefHat;

  const label =
    item.notificationType === "dine_out"
      ? "Dine & Connect"
      : "Cook Together";

  return (
    <div
      className="fk-invite-toast"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setPaused(false);
        }
      }}
    >

      <span className="fk-invite-toast-icon">
        <Icon size={23} aria-hidden="true" />
      </span>

      <div
        className="fk-invite-toast-body"
        role="status"
        aria-live="polite"
      >

        <strong>
          {multiple
            ? items.length + " new food invitations"
            : "You're invited to " + label + "!"}
        </strong>

        <span>
          {multiple
            ? "Your next shared food experience awaits."
            : hostName(item) + " invited you to join."}
        </span>

        <Link
          to={multiple ? "/notifications" : invitationPath(item)}
          onClick={() => {
            if (!multiple) {
              markRead([item.key]);
            }

            dismiss();
          }}
        >
          {multiple ? "View notifications" : "View invitation"}
          {" "}
          <span aria-hidden="true">→</span>
        </Link>

      </div>

      <button
        type="button"
        className="fk-invite-toast-close"
        onClick={dismiss}
        aria-label="Dismiss invitation alert"
      >
        <X size={18} />
      </button>

    </div>
  );
}
