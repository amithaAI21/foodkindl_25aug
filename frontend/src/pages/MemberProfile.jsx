import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle, ArrowLeft, ArrowUpRight, Ban, Building2, ChefHat, Heart,
  LockKeyhole, MapPin, MessageCircle, RefreshCw, ShieldCheck,
  UserRound, UsersRound, Utensils,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import "../styles/MemberProfile.css";
import { createPortal } from "react-dom";

const API_BASE = (import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

function formatFoodValues(value) {
  const items = Array.isArray(value) ? value : String(value ?? "").split(/[,;]/);
  return [...new Set(items.map(item => String(item ?? "").trim()).filter(Boolean))];
}
function formatLabel(value) {
  return String(value ?? "").replaceAll("_", " ").replace(/\b\w/g, letter => letter.toUpperCase());
}
function getMediaUrl(path) {
  if (typeof path !== "string" || !path.trim()) return "";
  if (/^(https?:|blob:)/i.test(path)) return path;
  if (path.startsWith("/.netlify/")) return path;
  return API_BASE + (path.startsWith("/") ? path : "/" + path);
}
function getMemberName(member) {
  return member?.full_name || [member?.first_name, member?.last_name].filter(Boolean).join(" ") || "FoodKindl Member";
}
function getErrorMessage(data, fallback = "The request could not be completed.") {
  if (typeof data === "string" && data.trim()) return data;
  const detail = data?.user_id?.[0] || data?.detail;
  return typeof detail === "string" && detail.trim() ? detail : fallback;
}

function PhotoWatermark({ viewerId, compact = false }) {
  return (
    <span aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", userSelect: "none", display: "grid", placeItems: "center" }}>
      <span style={{ display: "grid", gridTemplateColumns: compact ? "1fr" : "repeat(3, 1fr)", gap: compact ? 24 : 60, width: "140%", transform: "rotate(-30deg)", textAlign: "center" }}>
        {Array.from({ length: compact ? 5 : 21 }, (_, i) => (
          <span key={i} style={{ color: "rgba(255,255,255,.48)", textShadow: "0 1px 3px rgba(0,0,0,.8)", fontSize: compact ? 10 : 14, fontWeight: 700, whiteSpace: "nowrap" }}>
            FoodKindl · Private Profile<br />{viewerId != null ? `Viewer #${viewerId}` : "Do not share"}
          </span>
        ))}
      </span>
    </span>
  );
}

function MemberPhoto({ src, name, gallery = false, index = 1 }) {
  const { user } = useAuth();
  const [failed, setFailed] = useState(false);
  const [viewerFailed, setViewerFailed] = useState(false);
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    setFailed(false);
    setViewerFailed(false);
    if (dialogRef.current?.open) dialogRef.current.close();
  }, [src]);

  function openPhoto(event) {
    event.preventDefault();
    event.stopPropagation();
    setViewerFailed(false);
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }

  function closePhoto(event) {
    event?.preventDefault();
    event?.stopPropagation();
    dialogRef.current?.close();
  }

  if (!src || failed) {
    return (
      <div className={gallery ? "fkm-gallery-placeholder" : "fkm-avatar fkm-avatar-placeholder"}>
        <UserRound size={42} />
      </div>
    );
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={gallery ? "fkm-gallery-photo-button" : "fkm-avatar-link"}
        style={gallery ? { position: "relative", display: "block", width: "100%", padding: 0, border: 0, borderRadius: 14, overflow: "hidden", background: "#241a14", cursor: "zoom-in", WebkitTouchCallout: "none", userSelect: "none", aspectRatio: "1 / 1" } : { position: "relative", overflow: "hidden", borderRadius: "50%", WebkitTouchCallout: "none", userSelect: "none" }}
        onClick={openPhoto}
        onContextMenu={event => event.preventDefault()}
        onDragStart={event => event.preventDefault()}
        aria-label={`View ${name}'s profile photo ${index}`}
      >
        <img
          className={gallery ? "fkm-gallery-image" : "fkm-avatar"}
          style={gallery ? { display: "block", width: "100%", height: "100%", objectFit: "cover" } : undefined}
          src={src}
          alt={`${name} profile photo ${index}`}
          loading={gallery ? "lazy" : "eager"}
          draggable={false}
          onError={() => setFailed(true)}
        />
        <PhotoWatermark viewerId={user?.id} compact />
        {gallery && <span className="fkm-gallery-open"><ArrowUpRight size={18} aria-hidden="true" /></span>}
      </button>

      {createPortal(
        <dialog
          ref={dialogRef}
          aria-label={`${name}'s profile photo`}
          onClose={() => triggerRef.current?.focus()}
          onClick={event => event.stopPropagation()}
          onContextMenu={event => event.preventDefault()}
          onDragStart={event => event.preventDefault()}
          style={{
            position: "fixed", inset: 0, margin: 0, padding: 0,
            width: "100%", maxWidth: "none", height: "100dvh",
            maxHeight: "none", border: 0, borderRadius: 0,
            background: "#0b0908", color: "#fff", overflow: "hidden",
            boxSizing: "border-box"
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
            <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "calc(12px + env(safe-area-inset-top, 0px)) 14px 12px", borderBottom: "1px solid #59402e" }}>
              <button type="button" autoFocus onClick={closePhoto}
                style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "#302219", color: "#fff", border: "1px solid #59402e", borderRadius: 10, cursor: "pointer" }}>
                <ArrowLeft size={18} aria-hidden="true" /> Back to profile details
              </button>
              <button type="button" onClick={closePhoto} aria-label="Close photo"
                style={{ background: "#302219", color: "#fff", border: "1px solid #59402e", borderRadius: 10, fontSize: 24, padding: "4px 12px", cursor: "pointer" }}>×</button>
            </header>
            <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 12, overflow: "hidden" }}>
              {viewerFailed ? (
                <p role="alert">This photo could not be loaded. Please return to profile details.</p>
              ) : (
                <div style={{ position: "relative", display: "grid", placeItems: "center", width: "100%", height: "100%", minHeight: 0, overflow: "hidden", userSelect: "none", WebkitTouchCallout: "none" }}>
                  <img src={src} alt={`${name} profile photo ${index}`} draggable={false}
                    onError={() => setViewerFailed(true)}
                    style={{ display: "block", width: "100%", height: "100%", minHeight: 0, objectFit: "contain", pointerEvents: "none" }} />
                  <PhotoWatermark viewerId={user?.id} />
                </div>
              )}
            </div>
            <footer style={{ textAlign: "center", padding: "12px 16px calc(12px + env(safe-area-inset-bottom, 0px))" }}>
              <strong>{name}</strong>
              <div style={{ color: "#b6a396", fontSize: 13 }}>Profile photo {index}</div>
            </footer>
          </div>
        </dialog>,
        document.body
      )}
    </>
  );
}

function FoodPreference({ icon: Icon, label, values, dietary = false }) {
  return (
    <article className="fkm-preference">
      <span className={`fkm-preference-icon${dietary ? " fkm-green-icon" : ""}`}><Icon size={21} aria-hidden="true" /></span>
      <div className="fkm-preference-content">
        <h3>{label}</h3>
        {values.length ? <div className="fkm-tags">{values.map(value => <span key={value} className={dietary ? "fkm-diet-tag" : ""}>{formatLabel(value)}</span>)}</div>
          : <p className="fkm-not-provided">Not shared yet</p>}
      </div>
    </article>
  );
}

export default function MemberProfile() {
  const { memberId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const targetKey = String(memberId ?? "");
  const ownRoute = user?.id != null && String(user.id) === targetKey;
  const [member, setMember] = useState(null);
  const [memberKey, setMemberKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [blockState, setBlockState] = useState({ key: "", status: "checking", blockedByMe: false, interactionBlocked: true });
  const [busyAction, setBusyAction] = useState("");
  const actionLock = useRef(false);
  const memberVersion = useRef(0);
  const blockVersion = useRef(0);
  const targetRef = useRef(targetKey);
  targetRef.current = targetKey;

  const loadMember = useCallback(async () => {
    const version = ++memberVersion.current;
    setLoading(true);
    setLoadError("");
    setMember(null);
    if (!targetKey) {
      setLoadError("This member was not found.");
      setMemberKey(targetKey);
      setLoading(false);
      return;
    }
    try {
      const response = await api.get(`/members/${memberId}/`);
      if (version !== memberVersion.current) return;
      const data = response?.data;
      if (!data || data.id == null || String(data.id) !== targetKey) {
        setLoadError("Member profile could not be loaded.");
      } else setMember(data);
    } catch (requestError) {
      if (version !== memberVersion.current) return;
      setLoadError(requestError.response?.status === 404 ? "This member was not found." :
        getErrorMessage(requestError.response?.data, "Member profile could not be loaded."));
    } finally {
      if (version === memberVersion.current) {
        setMemberKey(targetKey);
        setLoading(false);
      }
    }
  }, [memberId, targetKey]);

  const checkBlockStatus = useCallback(async () => {
    const version = ++blockVersion.current;
    setBlockState({ key: targetKey, status: "checking", blockedByMe: false, interactionBlocked: true });
    if (!targetKey || !user?.id) {
      setBlockState({ key: targetKey, status: "unknown", blockedByMe: false, interactionBlocked: true });
      return false;
    }
    if (ownRoute) {
      setBlockState({ key: targetKey, status: "known", blockedByMe: false, interactionBlocked: false });
      return true;
    }
    try {
      const response = await api.get(`/auth/block-status/${memberId}/`);
      if (version !== blockVersion.current) return false;
      const data = response?.data;
      if (typeof data?.blocked_by_me !== "boolean" || typeof data?.interaction_blocked !== "boolean") throw new Error("Status not verified");
      setBlockState({ key: targetKey, status: "known", blockedByMe: data.blocked_by_me, interactionBlocked: data.interaction_blocked || data.blocked_by_me });
      return true;
    } catch {
      if (version === blockVersion.current) {
        setBlockState({ key: targetKey, status: "unknown", blockedByMe: false, interactionBlocked: true });
      }
      return false;
    }
  }, [memberId, targetKey, ownRoute, user?.id]);

  useEffect(() => {
    targetRef.current = targetKey;
    setError("");
    setMessage("");
    loadMember();
    return () => {
      memberVersion.current += 1;
      if (targetRef.current === targetKey) targetRef.current = "";
    };
  }, [loadMember, targetKey]);
  useEffect(() => {
    checkBlockStatus();
    return () => { blockVersion.current += 1; };
  }, [checkBlockStatus]);

  const sameMember = memberKey === targetKey && member && String(member.id) === targetKey;
  const isOwnProfile = sameMember && user?.id != null && String(member.id) === String(user.id);
  const statusCurrent = blockState.key === targetKey;
  const blockKnown = statusCurrent && blockState.status === "known";
  const blockChecking = !statusCurrent || blockState.status === "checking";
  const blockedByMe = blockKnown && blockState.blockedByMe;
  const interactionBlocked = !blockKnown || blockState.interactionBlocked || blockedByMe;
  const controlsBusy = Boolean(busyAction);
  const canInteract = Boolean(user?.id && sameMember && !isOwnProfile && blockKnown && !controlsBusy);

  async function changeBlock(shouldBlock) {
    if (actionLock.current || !canInteract || (shouldBlock ? blockedByMe : !blockedByMe)) return;
    if (shouldBlock && !window.confirm(`Block ${getMemberName(member)}?`)) return;
    actionLock.current = true;
    setBusyAction(shouldBlock ? "block" : "unblock");
    setError("");
    setMessage("");
    try {
      if (shouldBlock) {
        await api.post(`/auth/block/${member.id}/`);
        if (targetRef.current !== targetKey) return;
        blockVersion.current += 1;
        setBlockState({ key: targetKey, status: "known", blockedByMe: true, interactionBlocked: true });
        setMessage("Member blocked.");
      } else {
        await api.post(`/auth/unblock/${member.id}/`);
        if (targetRef.current !== targetKey) return;
        const confirmed = await checkBlockStatus();
        if (targetRef.current !== targetKey) return;
        if (confirmed) setMessage("Unblock request completed.");
        else setError("Unblock request completed, but interaction status could not be verified. Refresh status before messaging.");
      }
    } catch (requestError) {
      if (targetRef.current === targetKey) {
        setError(getErrorMessage(requestError.response?.data, shouldBlock ? "Unable to block this member." : "Unable to unblock this member."));
        // A network failure may have happened after the server processed the request.
        await checkBlockStatus();
      }
    } finally {
      actionLock.current = false;
      setBusyAction("");
    }
  }

  async function sendConnectionRequest() {
    if (actionLock.current || !canInteract || interactionBlocked ||
        ["connected", "request_sent", "request_received"].includes(member?.connection_status)) return;
    actionLock.current = true;
    setBusyAction("connect");
    setError("");
    setMessage("");
    try {
      await api.post("/connections/", { receiver_id: member.id });
      if (targetRef.current !== targetKey) return;
      setMessage("Connection request sent.");
      await loadMember();
    } catch (requestError) {
      if (targetRef.current === targetKey) setError(getErrorMessage(requestError.response?.data, "Unable to send connection request."));
    } finally {
      actionLock.current = false;
      setBusyAction("");
    }
  }

  async function messageMember() {
    if (actionLock.current || !canInteract || interactionBlocked) return;
    actionLock.current = true;
    setBusyAction("message");
    setError("");
    setMessage("");
    try {
      const response = await api.post("/conversations/", { user_id: member.id });
      if (targetRef.current !== targetKey) return;
      // The API returns the conversation ID, which is different from the member ID.
      const conversationId = response.data?.id;
      if (conversationId == null || String(conversationId).trim() === "") {
        throw new Error("Invalid conversation response.");
      }
      const params = new URLSearchParams({
        tab: "messages",
        conversation: String(conversationId),
      });
      navigate(`/connect-dashboard?${params.toString()}`);
    } catch (requestError) {
      if (targetRef.current === targetKey) setError(getErrorMessage(requestError.response?.data, "Unable to open this conversation."));
    } finally {
      actionLock.current = false;
      setBusyAction("");
    }
  }

  return (
    <main className="member-profile-page fkm-profile">
      <div className="fkm-container">
        <Link to="/connect" className="fkm-back"><ArrowLeft size={17} aria-hidden="true" /> Back to Connect</Link>
        {loading || memberKey !== targetKey ? (
          <section className="fkm-state" role="status"><RefreshCw className="fkm-spin" size={29} aria-hidden="true" /><h1>Loading member profile…</h1></section>
        ) : !sameMember ? (
          <section className="fkm-state" role="alert"><AlertCircle size={29} aria-hidden="true" /><h1>Profile unavailable</h1><p>{loadError || "This profile could not be loaded."}</p><button type="button" className="fkm-secondary" onClick={loadMember}><RefreshCw size={16} /> Try again</button></section>
        ) : (() => {
          const profile = member.profile || {};
          const name = getMemberName(member);
          const connected = member.connection_status === "connected";
          const isPrivate = String(profile.profile_visibility || member.profile_visibility || "").toLowerCase() === "private";
          const limited = !isOwnProfile && isPrivate && member.can_view_full_profile !== true;
          const visible = limited ? {
            profile_image_1: profile.profile_image_1,
            profile_image_1_url: profile.profile_image_1_url,
            city: profile.city,
            is_verified: profile.is_verified,
          } : profile;
          const photo = getMediaUrl(visible.profile_image_1_url || visible.profile_image_1);
          const additionalImages = [...new Set([visible.profile_image_2_url || visible.profile_image_2, visible.profile_image_3_url || visible.profile_image_3].map(getMediaUrl).filter(src => src && src !== photo))];
          const location = [visible.locality, visible.city].filter(Boolean).join(", ");
          const dietary = visible.dietary_preference && visible.dietary_preference !== "none" ? [visible.dietary_preference] : [];
          const cuisines = formatFoodValues(visible.favorite_cuisines);
          const interests = formatFoodValues(visible.interests);
          const preferences = formatFoodValues(visible.food_connection_preferences);
          return (
            <>
              <header className="fkm-hero">
                <div className="fkm-identity">

                  <MemberPhoto src={photo} name={name} />
                  <div className="fkm-identity-copy">
                    <p className="fkm-member-label"><ChefHat size={15} aria-hidden="true" /> FoodKindl member</p>
                    <h1>{name}</h1>
                    {visible.role && <p className="fkm-role">{visible.role}</p>}
                    {location && <p className="fkm-location"><MapPin size={16} aria-hidden="true" /> {location}</p>}
                    {visible.is_verified && <span className="fkm-connected"><ShieldCheck size={15} aria-hidden="true" /> Verified member</span>}
                    {connected && <span className="fkm-connected"><UsersRound size={15} aria-hidden="true" /> Connected</span>}
                  </div>
                  {!isOwnProfile && <div className="fkm-hero-actions">
                    {limited ? (member.connection_status === "request_received" ?
                      <Link to="/connect?tab=requests" className="fkm-primary"><UsersRound size={18} aria-hidden="true" /> Review request</Link> :
                      <button type="button" className="fkm-primary" onClick={sendConnectionRequest} disabled={!canInteract || interactionBlocked || member.connection_status === "request_sent"}><UsersRound size={18} aria-hidden="true" />{busyAction === "connect" ? "Sending…" : member.connection_status === "request_sent" ? "Request sent" : "Request to connect"}</button>) : <button type="button" className="fkm-primary" onClick={messageMember} disabled={!canInteract || interactionBlocked}><MessageCircle size={18} aria-hidden="true" />{busyAction === "message" ? "Opening chat…" : "Message"}</button>}
                  </div>}
                </div>
              </header>

              {error && <div className="fkm-feedback fkm-error" role="alert"><AlertCircle size={19} /><span>{error}</span></div>}
              {message && <div className="fkm-feedback fkm-success" role="status"><ShieldCheck size={19} /><span>{message}</span></div>}

              <div className="fkm-layout">
                <div className="fkm-main-column">
                  {limited ? <section className="fkm-panel fkm-private"><LockKeyhole size={29} aria-hidden="true" /><h2>Private profile</h2><p>This member shares additional profile details with their connections.</p></section> : (
                    <>
                      <section className="fkm-panel" aria-labelledby="fkm-food-heading">
                        <div className="fkm-panel-heading"><span className="fkm-section-icon"><Utensils size={23} aria-hidden="true" /></span><div><h2 id="fkm-food-heading">Food identity</h2><p>Tastes, interests and ways to connect through food.</p></div></div>
                        <div className="fkm-food-grid">
                          <FoodPreference icon={ChefHat} label="Favourite cuisines" values={cuisines} />
                          <FoodPreference icon={Utensils} label="Dietary preference" values={dietary.length ? dietary : ["No preference added"]} dietary />
                          <FoodPreference icon={Heart} label="Food interests" values={interests} />
                          <FoodPreference icon={UsersRound} label="Connect through food" values={preferences} />
                        </div>
                      </section>

                      <section className="fkm-panel fkm-about" aria-labelledby="fkm-about-heading">
                        <h2 id="fkm-about-heading">About {member.first_name || "this member"}</h2>
                        <p>{visible.bio || "This member has not added a bio yet."}</p>
                      </section>

                    {additionalImages.length > 0 && (
                      <section
                        className="fkm-panel"
                        aria-labelledby="fkm-gallery-heading"
                      >
                        <h2 id="fkm-gallery-heading">
                          FoodKindl gallery
                        </h2>

                        <div className="fkm-gallery">
                          {additionalImages.map((src, index) => (
                            <MemberPhoto
                              key={src}
                              src={src}
                              name={name}
                              gallery={true}
                              index={index + 2}
                            />
                          ))}
                        </div>
                      </section>
                    )}    
                    </>
                  )}
                </div>

                <aside className="fkm-side-column">
                  {!limited && <section className="fkm-panel fkm-details" aria-labelledby="fkm-details-heading">
                    <h2 id="fkm-details-heading">Member details</h2>
                    <div className="fkm-detail-item"><span className="fkm-detail-icon"><MapPin size={20} aria-hidden="true" /></span><div><span>Location</span><strong>{location || "Not shared"}</strong></div></div>
                    <div className="fkm-detail-item"><span className="fkm-detail-icon"><Building2 size={20} aria-hidden="true" /></span><div><span>College or workplace</span><strong>{visible.college_workplace || "Not shared"}</strong></div></div>
                    {isOwnProfile && visible.postcode && <div className="fkm-detail-item"><span className="fkm-detail-icon"><MapPin size={20} aria-hidden="true" /></span><div><span>Postcode</span><strong>{visible.postcode}</strong></div></div>}
                  </section>}

                  {!isOwnProfile && <section className="fkm-panel fkm-safety" aria-labelledby="fkm-safety-heading">
                    <div className="fkm-panel-heading"><span className="fkm-section-icon fkm-green-icon"><ShieldCheck size={22} aria-hidden="true" /></span><div><h2 id="fkm-safety-heading">Privacy & safety</h2><p>Manage interactions with this member.</p></div></div>
                    <div className="fkm-safety-status" role="status">
                      <span className={`fkm-status-dot${blockKnown && !interactionBlocked ? " is-available" : ""}`} aria-hidden="true" />
                      {blockChecking ? "Checking interaction status…" : !blockKnown ? "Interaction status unverified" : blockedByMe ? "You have blocked this member" : interactionBlocked ? "Interactions unavailable" : "Interactions available"}
                    </div>
                    {!blockKnown ? <button type="button" className="fkm-secondary" disabled={blockChecking || controlsBusy} onClick={checkBlockStatus}><RefreshCw size={16} /> Refresh status</button>
                      : <button type="button" className={blockedByMe ? "fkm-secondary" : "fkm-block"} disabled={!canInteract} onClick={() => changeBlock(!blockedByMe)}><Ban size={17} />{busyAction === "block" ? "Blocking…" : busyAction === "unblock" ? "Unblocking…" : blockedByMe ? "Unblock member" : "Block member"}</button>}
                  </section>}
                </aside>
              </div>
            </>
          );
        })()}
      </div>
    </main>
  );
}
