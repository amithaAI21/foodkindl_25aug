
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChefHat,
  Inbox,
  MapPin,
  RefreshCw,
  Utensils,
  X,
  AlertCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import api from "../api";
import {
  useInvitationNotifications,
  addCalendar
} from "../context/InvitationNotifications";

import "../styles/NotificationsCenter.css";

const COOK_TOGETHER_URL = "/cook-togethers/";
const DINE_OUT_URL = "/dineout/dine-outs/";

function getRows(response) {
  const data = response?.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;

  return [];
}

function getHostName(event) {
  return (
    event.host_name ||
    event.host?.name ||
    event.host?.full_name ||
    event.host?.username ||
    "A FoodKindl member"
  );
}

function getEventName(event, type) {
  if (type === "dine_out") {
    return event.title || event.restaurant_name || "Dine & Connect";
  }

  return event.title || event.dish || "Cook Together";
}

function getEventDate(event) {
  let value = null;

  if (event.starts_at) {
    value = new Date(event.starts_at);
  } else if (event.event_date) {
    value = new Date(
      `${event.event_date}T${event.start_time || "00:00:00"}`
    );
  }

  if (!value || Number.isNaN(value.getTime())) {
    return "Date not specified";
  }

  return value.toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function getDetailsPath(invitation) {
  return invitation.notificationType === "dine_out"
    ? `/dine-out/${invitation.id}`
    : `/food-invites/${invitation.id}`;
}

function errorText(error, fallback) {
  const detail = error?.response?.data?.detail;

  return typeof detail === "string" && detail.trim()
    ? detail
    : fallback;
}

const filters = [
  { value: "all", label: "All invitations" },
  { value: "cook_together", label: "Cook Together" },
  { value: "dine_out", label: "Dine & Connect" }
];

export default function Notifications() {
  const navigate = useNavigate();

  const {
    reminders,
    reminderFailed,
    invitations,
    unreadCount,
    unreadKeys,
    markRead,
    markAllRead,
    removeInvitation,
    refresh,
    failedSources,
    loading: invitationsLoading
  } = useInvitationNotifications();

  const [visitPrompts, setVisitPrompts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("all");
  const [visitUnavailable, setVisitUnavailable] = useState(false);

  const actionLock = useRef(false);
  const loadVersion = useRef(0);

  const loadNotifications = useCallback(async () => {
    const version = ++loadVersion.current;

    setLoading(true);

    const [, visitResult] = await Promise.allSettled([
      refresh(true),
      api.get(`${DINE_OUT_URL}visit-feedback-due/`)
    ]);

    if (version !== loadVersion.current) return;

    setVisitUnavailable(visitResult.status !== "fulfilled");

    setVisitPrompts(
      visitResult.status === "fulfilled"
        ? getRows(visitResult.value).map(event => ({
            ...event,
            key: `visit-${event.id}`
          }))
        : []
    );

    setLoading(false);
  }, [refresh]);

  useEffect(() => {
    loadNotifications();

    return () => {
      loadVersion.current += 1;
    };
  }, [loadNotifications]);

  async function respondToInvitation(invitation, action) {
    if (actionLock.current || loading) return;

    actionLock.current = true;

    setBusyKey(invitation.key);
    setError("");
    setMessage("");

    try {
      if (invitation.notificationType === "cook_together") {
        const actionPath =
          action === "accept"
            ? "accept-invitation"
            : "decline-invitation";

        await api.post(
          `${COOK_TOGETHER_URL}${invitation.id}/${actionPath}/`
        );
      } else {
        await api.post(
          `${DINE_OUT_URL}${invitation.id}/${action}/`
        );
      }

      removeInvitation(invitation);

      setMessage(
        action === "accept"
          ? "Invitation accepted."
          : "Invitation declined."
      );

      await loadNotifications();

    } catch (requestError) {
      setError(
        errorText(
          requestError,
          "Unable to update this invitation. Please try again."
        )
      );

    } finally {
      actionLock.current = false;
      setBusyKey("");
    }
  }

  async function answerVisitPrompt(event, visited) {
    if (actionLock.current || loading) return;

    actionLock.current = true;

    setBusyKey(event.key);
    setError("");
    setMessage("");

    try {
      await api.post(
        `${DINE_OUT_URL}${event.id}/visit-feedback/`,
        { visited }
      );

      setVisitPrompts(previous =>
        previous.filter(item => item.key !== event.key)
      );

      setMessage("Your visit response has been saved.");

      await loadNotifications();

    } catch (requestError) {
      setError(
        errorText(
          requestError,
          "Unable to save your visit response. Please try again."
        )
      );

    } finally {
      actionLock.current = false;
      setBusyKey("");
    }
  }

  const visibleInvitations =
    filter === "all"
      ? invitations
      : invitations.filter(
          invitation => invitation.notificationType === filter
        );

  const countFor = value =>
    value === "all"
      ? invitations.length
      : invitations.filter(
          invitation => invitation.notificationType === value
        ).length;

  const visibleSourceFailed =
    filter === "all"
      ? failedSources.length > 0
      : failedSources.includes(
          filter === "cook_together"
            ? "Cook Together"
            : "Dine & Connect"
        );

  const blocked =
    loading || invitationsLoading || Boolean(busyKey);

  const total = invitations.length + visitPrompts.length;

  const hasUnavailable =
    failedSources.length > 0 || visitUnavailable;

  return (
    <main className="fk-notifications-page fkn-inbox">

      <div className="fkn-shell">

        {/* HEADER */}

        <header className="fkn-header">

          <div className="fkn-heading">

            <span className="fkn-header-icon">
              <Bell size={27} aria-hidden="true" />
            </span>

            <div>
              <h1>Notifications</h1>
              <p>Stay connected to your food experiences.</p>
            </div>

          </div>

          <button
            type="button"
            className="fkn-refresh"
            onClick={() => {
              setError("");
              setMessage("");
              loadNotifications();
            }}
            disabled={blocked}
          >
            <RefreshCw
              size={17}
              className={loading ? "fkn-spinning" : ""}
              aria-hidden="true"
            />

            {loading ? "Refreshing…" : "Refresh"}
          </button>

        </header>

        {/* OVERVIEW */}

        <div className="fkn-overview" role="status">

          <span className="fkn-overview-icon">
            {loading || total || hasUnavailable
              ? <Inbox size={22} aria-hidden="true" />
              : <CheckCircle2 size={22} aria-hidden="true" />
            }
          </span>

          <div>

            <strong>
              {loading
                ? "Checking your inbox"
                : total
                  ? `${total} ${total === 1 ? "item needs" : "items need"} your response`
                  : hasUnavailable
                    ? "Some updates could not be checked"
                    : "You're all caught up"
              }
            </strong>

            <span>
              {loading
                ? "Loading invitations and visit confirmations…"
                : total
                  ? "Respond to invitations and confirm your recent visits."
                  : hasUnavailable
                    ? "Refresh to check for more updates."
                    : "New invitations and visit reminders will appear here."
              }
            </span>

          </div>

        </div>

        {/* FEEDBACK */}

        {failedSources.length > 0 && (
          <div className="fkn-feedback fkn-warning" role="alert">
            <AlertCircle size={19} />
            <span>
              Unable to load {failedSources.join(" and ")} invitations.
              Refresh to try again.
            </span>
          </div>
        )}

        {error && (
          <div className="fkn-feedback fkn-error" role="alert">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="fkn-feedback fkn-success" role="status">
            <CheckCircle2 size={19} />
            <span>{message}</span>

            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setMessage("")}
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* UPCOMING EVENT REMINDERS */}

        <section className="fkn-panel fkn-reminders">

          <div className="fkn-panel-heading">
            <div>
              <h2>Upcoming event reminders</h2>
              <p>
                Confirmed gatherings within the next 24 hours.
              </p>
            </div>
          </div>

          {reminderFailed && (
            <p>Some events could not be checked.</p>
          )}

          {!reminders.length && (
            <p>No reminders due right now.</p>
          )}

          <div className="fkn-reminder-list">

            {reminders.map(event => {
              const isUnread = unreadKeys.has(event.key);

              return (
                <article
                  className={`fkn-card fkn-reminder-card ${
                    !isUnread ? "fkn-reminder-read" : ""
                  }`}
                  key={event.key}
                >

                  <div className="fkn-reminder-info">

                    <h3>
                      {getEventName(
                        event,
                        event.notificationType
                      )}
                    </h3>

                    <p>
                      {getEventDate(event)}
                      {" · Within "}
                      {event.minutes === 1440
                        ? "24 hours"
                        : `${event.minutes} minutes`
                      }
                    </p>

                  </div>

                  <div className="fkn-actions">

                    <button
                      type="button"
                      className="fkn-detail"
                      onClick={() => {
                        markRead([event.key]);
                        navigate(getDetailsPath(event));
                      }}
                    >
                      View event
                    </button>

                    <button
                      type="button"
                      className="fkn-detail"
                      onClick={() => addCalendar(event)}
                    >
                      Add to calendar
                    </button>

                    <button
                      type="button"
                      className="fkn-detail"
                      disabled={!isUnread}
                      aria-label={
                        isUnread
                          ? `Mark ${getEventName(event, event.notificationType)} as read`
                          : "Already read"
                      }
                      onClick={() => markRead([event.key])}
                    >
                      {isUnread ? "Mark read" : "Read ✓"}
                    </button>

                  </div>

                </article>
              );
            })}

          </div>

        </section>

        {/* MAIN LAYOUT */}

        <div className="fkn-layout">

          {/* YOUR INVITATIONS */}

          <section
            className="fkn-panel fkn-invitations"
            aria-labelledby="fkn-invites-heading"
            aria-busy={loading}
          >

            <div className="fkn-panel-heading">

              <div>
                <h2 id="fkn-invites-heading">
                  Your invitations
                </h2>

                <p>
                  Choose your next shared food experience.
                </p>
              </div>

              <div className="fk-inbox-controls">

                <span className="fkn-count">
                  {loading || invitationsLoading
                    ? "…"
                    : `${invitations.length} pending`
                  }
                </span>

                {unreadCount > 0 && (
                  <>
                    <span className="fk-inbox-unread">
                      {unreadCount} unread
                    </span>

                    <button
                      type="button"
                      className="fk-inbox-read-all"
                      onClick={markAllRead}
                    >
                      Mark all as read
                    </button>
                  </>
                )}

              </div>

            </div>

            {/* FILTERS */}

            <div
              className="fkn-filters"
              role="group"
              aria-label="Filter invitations"
            >

              {filters.map(item => (
                <button
                  type="button"
                  key={item.value}
                  className={
                    filter === item.value ? "is-selected" : ""
                  }
                  aria-pressed={filter === item.value}
                  onClick={() => setFilter(item.value)}
                >
                  {item.label}

                  <span className="fkn-filter-count">
                    {loading ? "…" : countFor(item.value)}
                  </span>
                </button>
              ))}

            </div>

            {/* INVITATION LIST */}

            <div className="fkn-list">

              {loading && !visibleInvitations.length ? (

                <div className="fkn-loading" role="status">
                  <span className="fkn-skeleton" />
                  <span className="fkn-skeleton" />
                  <p>Loading invitations…</p>
                </div>

              ) : !visibleInvitations.length ? (

                <div className="fkn-empty">

                  <span className="fkn-empty-icon">
                    <Inbox size={28} aria-hidden="true" />
                  </span>

                  <h3>
                    {visibleSourceFailed
                      ? "Invitations could not be checked"
                      : "No pending invitations"
                    }
                  </h3>

                  <p>
                    {visibleSourceFailed
                      ? "Refresh to see if there are new invitations."
                      : filter === "all"
                        ? "When someone invites you to cook or dine together, you'll see it here."
                        : "There are no pending invitations in this category."
                    }
                  </p>

                  {filter !== "all" && (
                    <button
                      className="fkn-text-button"
                      type="button"
                      onClick={() => setFilter("all")}
                    >
                      View all invitations
                    </button>
                  )}

                </div>

              ) : (

                visibleInvitations.map(invitation => {
                  const dine =
                    invitation.notificationType === "dine_out";

                  const TypeIcon = dine ? Utensils : ChefHat;

                  const place = dine
                    ? invitation.restaurant_address ||
                      invitation.restaurant_name
                    : invitation.location_name ||
                      invitation.exact_address;

                  const updating = busyKey === invitation.key;

                  return (
                    <article
                      className={`fkn-card ${
                        dine ? "fkn-dine" : "fkn-cook"
                      }${
                        unreadKeys.has(invitation.key)
                          ? " fk-inbox-unread-card"
                          : ""
                      }`}
                      key={invitation.key}
                    >

                      <div className="fkn-card-header">

                        <span className="fkn-event-icon">
                          <TypeIcon size={24} aria-hidden="true" />
                        </span>

                        <div className="fkn-event-main">

                          <p className="fkn-type">
                            {dine
                              ? "Dine & Connect"
                              : "Cook Together"
                            }
                          </p>

                          <h3>
                            {getEventName(
                              invitation,
                              invitation.notificationType
                            )}
                          </h3>

                          <p className="fkn-host">
                            Invited by{" "}
                            <strong>
                              {getHostName(invitation)}
                            </strong>
                          </p>

                        </div>

                        <div>

                          {unreadKeys.has(invitation.key) && (
                            <span className="fk-inbox-new">
                              New
                            </span>
                          )}

                          <span className="fkn-pending">
                            <i aria-hidden="true" />
                            Pending
                          </span>

                        </div>

                      </div>

                      <div className="fkn-event-meta">

                        <p>
                          <CalendarDays size={17} aria-hidden="true" />
                          <span>{getEventDate(invitation)}</span>
                        </p>

                        {place && (
                          <p>
                            <MapPin size={17} aria-hidden="true" />
                            <span>{place}</span>
                          </p>
                        )}

                      </div>

                      <div className="fkn-actions">

                        <button
                          type="button"
                          className="fkn-detail"
                          disabled={Boolean(busyKey)}
                          onClick={() => {
                            markRead([invitation.key]);
                            navigate(getDetailsPath(invitation));
                          }}
                        >
                          View details
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </button>

                        <div className="fkn-response-actions">

                          <button
                            type="button"
                            className="fkn-decline"
                            disabled={blocked}
                            onClick={() =>
                              respondToInvitation(
                                invitation,
                                "decline"
                              )
                            }
                          >
                            <X size={17} aria-hidden="true" />
                            Decline
                          </button>

                          <button
                            type="button"
                            className="fkn-accept"
                            disabled={blocked}
                            onClick={() =>
                              respondToInvitation(
                                invitation,
                                "accept"
                              )
                            }
                          >
                            <Check size={17} aria-hidden="true" />
                            Accept
                          </button>

                        </div>

                        {updating && (
                          <span className="fkn-updating" role="status">
                            Saving response…
                          </span>
                        )}

                      </div>

                    </article>
                  );
                })

              )}

            </div>

          </section>

          {/* VISIT CONFIRMATIONS */}

          <aside
            className="fkn-panel fkn-visits"
            aria-labelledby="fkn-visits-heading"
            aria-busy={loading}
          >

            <div className="fkn-panel-heading">

              <span className="fkn-visits-icon">
                <CheckCircle2 size={22} aria-hidden="true" />
              </span>

              <div>
                <h2 id="fkn-visits-heading">
                  Visit confirmations
                </h2>

                <p>
                  Did your Dine & Connect take place?
                </p>
              </div>

              <span className="fkn-count fkn-visit-count">
                {loading
                  ? "…"
                  : visitUnavailable
                    ? "—"
                    : visitPrompts.length
                }
              </span>

            </div>

            <div className="fkn-visit-list">

              {loading && !visitPrompts.length ? (

                <p className="fkn-visit-empty">
                  Checking your visits…
                </p>

              ) : visitUnavailable ? (

                <div className="fkn-visit-empty">
                  <AlertCircle size={24} aria-hidden="true" />

                  <h3>Not available right now</h3>

                  <p>
                    Visit confirmations could not be loaded.
                    Try refreshing.
                  </p>
                </div>

              ) : !visitPrompts.length ? (

                <div className="fkn-visit-empty">
                  <CheckCircle2 size={28} aria-hidden="true" />

                  <h3>No visits to confirm</h3>

                  <p>
                    After a Dine & Connect, you can confirm
                    whether you visited here.
                  </p>
                </div>

              ) : (

                visitPrompts.map(event => (
                  <article
                    className="fkn-visit-card"
                    key={event.key}
                  >

                    <p className="fkn-type">
                      Dine & Connect follow-up
                    </p>

                    <h3>
                      {event.restaurant_name ||
                        event.title ||
                        "Dine & Connect"}
                    </h3>

                    <p className="fkn-visit-date">
                      <CalendarDays size={15} aria-hidden="true" />
                      {getEventDate(event)}
                    </p>

                    <div className="fkn-visit-actions">

                      <button
                        type="button"
                        className="fkn-decline"
                        disabled={blocked}
                        onClick={() =>
                          answerVisitPrompt(event, false)
                        }
                      >
                        No
                      </button>

                      <button
                        type="button"
                        className="fkn-accept"
                        disabled={blocked}
                        onClick={() =>
                          answerVisitPrompt(event, true)
                        }
                      >
                        <Check size={16} aria-hidden="true" />
                        Yes, I visited
                      </button>

                    </div>

                    {busyKey === event.key && (
                      <p className="fkn-updating" role="status">
                        Saving response…
                      </p>
                    )}

                  </article>
                ))

              )}

            </div>

          </aside>

        </div>

      </div>

    </main>
  );
}
