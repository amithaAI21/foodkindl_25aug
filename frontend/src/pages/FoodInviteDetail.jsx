import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, CalendarDays, Check, ChefHat, Clock, MapPin, RefreshCw, Users, X } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import "../styles/FoodInvites.css";
import "../styles/FoodInviteCompact.css";

const ENDPOINT = "/cook-togethers/";

function backendError(error, fallback) {
  const data = error?.response?.data;
  if (typeof data?.detail === "string") return data.detail;
  if (typeof data?.error === "string") return data.error;
  if (data && typeof data === "object") {
    const first = Object.values(data)[0];
    if (Array.isArray(first)) return first.join(" ");
    if (typeof first === "string") return first;
  }
  return fallback;
}

function formatDate(value) {
  if (!value) return "Date to be confirmed";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}
function formatTime(value) {
  if (!value) return "Time to be confirmed";
  const parts = String(value).split(":");
  if (parts.length < 2) return value;
  const date = new Date();
  date.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

function coordinates(invite) {
  const lat = invite.latitude ?? invite.lat ?? invite.venue_latitude;
  const lng = invite.longitude ?? invite.lng ?? invite.lon ?? invite.venue_longitude;
  if (lat == null || lng == null || String(lat).trim() === "" || String(lng).trim() === "") return null;
  const latitude = Number(lat), longitude = Number(lng);
  return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
    ? { latitude, longitude } : null;
}

export default function FoodInviteDetail() {
  const { id, inviteId } = useParams();
  const key = inviteId || id;
  return <InviteContent key={key || "missing"} inviteId={key} />;
}

function InviteContent({ inviteId }) {
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const generation = useRef(0);
  const active = useRef(true);
  const actionLock = useRef(false);

  const loadInvite = useCallback(async (quiet = false) => {
    if (!inviteId) {
      setError("Invitation ID is missing.");
      setLoading(false);
      return;
    }
    const request = ++generation.current;
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await api.get(`${ENDPOINT}${inviteId}/`);
      if (active.current && request === generation.current) setInvite(response.data);
    } catch (requestError) {
      if (active.current && request === generation.current) {
        if ([401, 403, 404].includes(requestError?.response?.status)) setInvite(null);
        setError(backendError(requestError, "Unable to load this Cook Together."));
      }
    } finally {
      if (active.current && request === generation.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [inviteId]);

  useEffect(() => {
    active.current = true;
    loadInvite();
    return () => { active.current = false; generation.current += 1; };
  }, [loadInvite]);

  async function respond(action) {
    if (actionLock.current || refreshing) return;
    actionLock.current = true;
    setActionLoading(true); setError(""); setMessage("");
    try {
      const actionEndpoint = action === "accept" ? "accept-invitation" : "decline-invitation";
      await api.post(`${ENDPOINT}${inviteId}/${actionEndpoint}/`);
      if (!active.current) return;
      if (action === "decline") {
        navigate("/food-invites", { replace: true });
        return;
      }
      setMessage("Invitation accepted.");
      await loadInvite(true);
    } catch (requestError) {
      if (active.current) setError(backendError(requestError, "Unable to update this invitation."));
    } finally {
      actionLock.current = false;
      if (active.current) setActionLoading(false);
    }
  }

  async function deleteInvite() {
    if (actionLock.current || refreshing || !window.confirm("Delete this Cook Together? This cannot be undone.")) return;
    actionLock.current = true;
    setActionLoading(true); setError("");
    try {
      await api.delete(`${ENDPOINT}${inviteId}/`);
      if (active.current) navigate("/food-invites", { replace: true });
    } catch (requestError) {
      if (active.current) setError(backendError(requestError, "Unable to delete this Cook Together."));
    } finally {
      actionLock.current = false;
      if (active.current) setActionLoading(false);
    }
  }

  if (loading || !invite) return (
    <main className="fick-page">
      <section className="fick-state" role={error ? "alert" : "status"}>
        {loading ? "Loading Cook Together…" : error || "Cook Together not found."}
        {!loading && <button className="fick-button" onClick={() => navigate("/food-invites")} type="button">Back to Food Invites</button>}
      </section>
    </main>
  );

  const isHost = Boolean(invite.is_host);
  const myStatus = String(invite.my_invitation_status || invite.status || "open").toLowerCase();
  const isApproved = invite.my_invitation_status === "approved";
  const isPendingInvitation = !isHost && invite.is_invited && invite.my_invitation_status === "pending";
  const canSeeExactAddress = isHost || isApproved;
  // Enforce the display-side restriction as well; the backend remains authoritative.
  const exactAddress = canSeeExactAddress ? invite.exact_address || "" : "";
  const coords = canSeeExactAddress ? coordinates(invite) : null;
  const area = invite.location_name || "";
  const query = coords ? `${coords.latitude},${coords.longitude}` : [exactAddress, area].filter(Boolean).join(", ");
  const mapEmbed = query ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=${canSeeExactAddress && (exactAddress || coords) ? 16 : 13}&output=embed` : "";
  const mapOpen = query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : "";
  const countValue = Number(invite.approved_guest_count);
  const capacityValue = Number(invite.maximum_guests);
  const count = Number.isFinite(countValue) ? Math.max(0, countValue) : 0;
  const capacity = Number.isFinite(capacityValue) && capacityValue > 0 ? capacityValue : null;
  const invitedCount = invite.invited_guest_count ?? (isHost && Array.isArray(invite.invited_members) ? invite.invited_members.length : null);
  const isFull = capacity !== null && count >= capacity;
  const statusLabel = isHost ? (myStatus === "published" ? "Hosting" : myStatus) : isApproved ? "Confirmed" : isPendingInvitation ? "Invitation pending" : myStatus;
  const statusTone = isApproved ? "confirmed" : isPendingInvitation ? "pending" : isHost ? "host" : myStatus === "declined" ? "declined" : "neutral";
  const busy = actionLoading || refreshing;

  return (
    <main className="fick-page">
      <div className="fick-shell">
        <nav className="fick-nav" aria-label="Invitation navigation">
          <button type="button" onClick={() => navigate("/food-invites")}><ArrowLeft size={16}/> All invitations</button>
          <span className={`fick-status fick-status--${statusTone}`}>{isApproved && <Check size={14}/>} {statusLabel}</span>
        </nav>

        <header className="fick-hero">
          <div className="fick-hero-copy">
            <span className="fick-eyebrow"><ChefHat size={16}/> COOK TOGETHER</span>
            <h1>{invite.title || invite.dish || "Cook Together"}</h1>
            <p>{invite.description || `Join ${invite.host_name || "a FoodKindl member"} for a shared cooking experience.`}</p>
          </div>
          <div className="fick-hero-meta">
            <span><CalendarDays size={18}/><span><small>Date</small><strong>{formatDate(invite.event_date)}</strong></span></span>
            <span><Clock size={18}/><span><small>Time</small><strong>{formatTime(invite.start_time)}</strong></span></span>
          </div>
        </header>

        {error && <div className="fick-notice fick-notice--error" role="alert">{error}</div>}
        {message && <div className="fick-notice fick-notice--success" role="status">{message}</div>}

        <div className="fick-layout">
          <div className="fick-column">
            <section className="fick-card fick-meeting" aria-labelledby="fick-meeting-title">
              <div className="fick-card-top">
                <h2 id="fick-meeting-title">The gathering</h2>
                {invite.women_only && <span className="fick-tag">Women-only gathering</span>}
                {invite.verified_only && <span className="fick-tag">Verified profiles only</span>}
              </div>
              <div className="fick-fact">
                <span className="fick-fact-icon"><ChefHat size={19}/></span>
                <div><small>What we're cooking</small><strong>{invite.dish || "Not specified"}</strong></div>
              </div>
              <div className="fick-fact">
                <span className="fick-fact-icon"><MapPin size={19}/></span>
                <div>
                  <small>Area or venue</small><strong>{area || "Not specified"}</strong>
                  <small className="fick-address-label">Exact address</small>
                  <span className="fick-address">{exactAddress || (canSeeExactAddress ? "The host has not added an exact address yet." : "Shared after your seat is confirmed.")}</span>
                </div>
              </div>
              {invite.dietary_notes && <div className="fick-diet"><strong>Dietary notes</strong><p>{invite.dietary_notes}</p></div>}
              {mapEmbed && (
                <section className="fick-map" aria-label="Meeting location">
                  <iframe title="Cook Together meeting location" src={mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen/>
                  <div className="fick-map-footer">
                    <span>{coords ? "Pinned using exact coordinates" : canSeeExactAddress && exactAddress ? "Located using the address" : "Approximate meeting area"}
                      {coords && <small>{coords.latitude.toFixed(6)}, {coords.longitude.toFixed(6)}</small>}
                    </span>
                    <a href={mapOpen} target="_blank" rel="noopener noreferrer">Google Maps <ArrowUpRight size={14}/></a>
                  </div>
                </section>
              )}
            </section>
          </div>
          <div className="fick-column">
            <InviteParticipants invite={invite} count={count} capacity={capacity} invitedCount={invitedCount} onRefresh={() => loadInvite(true)} busy={busy} refreshing={refreshing}/>
            {(isPendingInvitation || isHost || isApproved) && (
              <section className={`fick-response${isApproved && !isHost ? " fick-response--confirmed" : ""}`} aria-labelledby="fick-response-heading">
                <div className="fick-response-heading">
                  <h2 id="fick-response-heading">{isHost ? "Manage invitation" : isApproved ? "Your seat is confirmed" : "Your response"}</h2>
                  {isApproved && !isHost && <Check size={21} aria-hidden="true"/>}
                </div>
                {isHost ? (
                  <button type="button" className="fick-button fick-button--danger" disabled={busy} onClick={deleteInvite}>{actionLoading ? "Please wait…" : "Delete invitation"}</button>
                ) : isPendingInvitation ? (
                  <>
                    {isFull && <p className="fick-response-note">All guest spots are filled.</p>}
                    <div className="fick-response-actions">
                      <button type="button" className="fick-button fick-button--primary" disabled={busy || isFull} onClick={() => respond("accept")}><Check size={17}/>{actionLoading ? "Please wait…" : "Accept invitation"}</button>
                      <button type="button" className="fick-button" disabled={busy} onClick={() => respond("decline")}><X size={17}/> Decline</button>
                    </div>
                  </>
                ) : <p className="fick-response-note">You're on the guest list.</p>}
              </section>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function ParticipantAvatar({ name, photo }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photo]);
  const usable = typeof photo === "string" && (/^https?:\/\//i.test(photo) || (photo.startsWith("/") && !photo.startsWith("//")));
  return usable && !failed
    ? <img className="fick-avatar" src={photo} alt="" loading="lazy" onError={() => setFailed(true)}/>
    : <span className="fick-avatar fick-avatar--fallback" aria-hidden="true">{String(name || "FoodKindl Member").charAt(0).toUpperCase()}</span>;
}

function ParticipantRow({ person, label, tone }) {
  const name = person.name || "FoodKindl Member";
  return (
    <div className="fick-person">
      <ParticipantAvatar name={name} photo={person.avatar_url}/>
      <div className="fick-person-info">
        <strong>{name}{person.is_me && <span className="fick-you"> (You)</span>}</strong>
        {person.id != null && !person.is_me && <a href={`/connect/member/${encodeURIComponent(person.id)}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${name}'s profile (opens in new tab)`}>View profile <ArrowUpRight size={11}/></a>}
      </div>
      <span className={`fick-status fick-status--${tone}`}>{label}</span>
    </div>
  );
}

function InviteParticipants({ invite, count, capacity, invitedCount, onRefresh, busy, refreshing }) {
  const visible = invite.participants_visible === true;
  const roster = visible && Array.isArray(invite.participants) ? invite.participants : [];
  const confirmed = roster.filter(person => person.status === "confirmed");
  const pending = roster.filter(person => person.status === "pending");
  const selected = roster.filter(person => person.status === "selected");
  const remaining = capacity === null ? null : Math.max(0, capacity - count);
  const host = { id: invite.host?.id, name: invite.host_name || invite.host?.name || "FoodKindl Member", avatar_url: invite.host?.avatar_url, is_me: Boolean(invite.is_host) };

  return (
    <section className="fick-card fick-guests" aria-labelledby="fick-guest-title" aria-busy={refreshing}>
      <div className="fick-card-top"><h2 id="fick-guest-title"><Users size={18}/> Who's joining?</h2><button className="fick-refresh" type="button" onClick={onRefresh} disabled={busy} aria-label="Refresh guests"><RefreshCw size={15} className={refreshing ? "fick-spin" : ""}/><span>{refreshing ? "Refreshing" : "Refresh"}</span></button></div>
      <div className="fick-capacity">
        <div className="fick-capacity-top"><span><strong>{count}</strong>{capacity !== null ? ` / ${capacity}` : ""} confirmed</span>{invitedCount !== null && <span>{invitedCount} invited</span>}</div>
        {capacity !== null && <div className="fick-progress" role="progressbar" aria-label="Confirmed guest capacity" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={Math.min(count,capacity)}><span style={{width: `${Math.min(100, count / capacity * 100)}%`}}/></div>}
        <div className="fick-capacity-bottom"><span>{remaining !== null ? remaining === 0 ? "All guest spots filled" : `${remaining} ${remaining === 1 ? "spot" : "spots"} available` : "Guest limit not specified"}</span><span>Host excluded</span></div>
      </div>
      <div className="fick-host"><ParticipantRow person={host} label="Host" tone="host"/></div>
      {visible ? (
        <>
          {confirmed.length > 0 && <div className="fick-person-group" aria-label="Confirmed guests">{confirmed.map(person => <ParticipantRow key={person.id} person={person} label="Confirmed" tone="confirmed"/>)}</div>}
          {pending.length > 0 && <div className="fick-person-group" aria-label="Awaiting response">{pending.map(person => <ParticipantRow key={person.id} person={person} label="Pending" tone="pending"/>)}</div>}
          {selected.length > 0 && <div className="fick-person-group" aria-label="Selected guests not yet invited">{selected.map(person => <ParticipantRow key={person.id} person={person} label="Not sent" tone="pending"/>)}</div>}
          <div className="fick-roster-summary">{pending.length ? `${pending.length} awaiting response` : "No outstanding invitations"}{confirmed.length === 0 && count === 0 ? " · No guests confirmed yet" : ""}</div>
        </>
      ) : <p className="fick-roster-summary">{invite.participants_visible === false ? "Guest names are shared with the host, invited members and confirmed guests." : "Guest list unavailable. Please refresh once the updated server is running."}</p>}
    </section>
  );
}
