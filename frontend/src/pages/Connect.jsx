import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle, ArrowUpRight, BriefcaseBusiness, Check, ChefHat, Clock3,
  MapPin, RefreshCw, Search, SlidersHorizontal, UserCheck, UserMinus,
  UserPlus, UsersRound, Utensils, X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import "../styles/Connect.css";
import { ArrowLeft } from "lucide-react";
const FOOD_OPTIONS = ["All", "Vegetarian", "Non Vegetarian", "Vegan", "Eggetarian"];
const LOCATION_OPTIONS = ["All", "Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune", "Kochi"];
const VALID_TABS = ["discover", "requests", "connections"];
const API_BASE = (import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

function normalizeMatchText(value) {
  return String(value ?? "").trim().toLowerCase().replaceAll("_", " ")
    .replace(/\s+/g, " ").replace(/\bbangalore\b/g, "bengaluru");
}

function getCuisineList(value) {
  const items = Array.isArray(value) ? value : String(value ?? "").split(/[,;]/);
  return [...new Set(items.map(normalizeMatchText).filter(Boolean))];
}

function displayList(value) {
  const items = Array.isArray(value) ? value : String(value ?? "").split(/[,;]/);
  return [...new Set(items.map(item => String(item ?? "").trim()).filter(Boolean))];
}

function normalizeDiet(value) {
  const text = normalizeMatchText(value).replace(/-/g, " ").replace(/\s+/g, " ");
  const aliases = {
    veg: "vegetarian", vegetarian: "vegetarian",
    "non veg": "non vegetarian", "non vegetarian": "non vegetarian",
    nonvegetarian: "non vegetarian", nonveg: "non vegetarian",
    vegan: "vegan", eggetarian: "eggetarian",
  };
  return aliases[text] || text;
}

// Retains the supplied planner's 40/25/15/10/5/5 weighting.
// This is a profile-overlap estimate, not a prediction of personal compatibility.
function calculateFoodMatch(myProfile, otherProfile) {
  if (!myProfile || !otherProfile) return null;
  const reasons = [];
  let score = 0;
  let hasComparableData = false;
  const mine = new Set(getCuisineList(myProfile.favorite_cuisines));
  const theirs = new Set(getCuisineList(otherProfile.favorite_cuisines));
  if (mine.size && theirs.size) {
    hasComparableData = true;
    const common = [...mine].filter(cuisine => theirs.has(cuisine));
    const union = new Set([...mine, ...theirs]);
    score += Math.round(common.length / union.size * 40);
    if (common.length) reasons.push(`Both enjoy ${common.slice(0, 3).join(", ")}`);
  }
  const exactMatch = (field, points, reason) => {
    const a = normalizeMatchText(myProfile[field]);
    const b = normalizeMatchText(otherProfile[field]);
    if (!a || !b) return;
    hasComparableData = true;
    if (a === b) { score += points; reasons.push(reason); }
  };
  exactMatch("dietary_preference", 25, "Same dietary preference");
  exactMatch("locality", 15, "Same locality");
  exactMatch("city", 10, "Same city");
  exactMatch("college_workplace", 5, "Same workplace");
  exactMatch("role", 5, "Same role");
  return hasComparableData ? { food_match: Math.max(0, Math.min(100, score)), match_reasons: reasons } : null;
}

function getRows(response) {
  const data = response?.data;
  return Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
}
// A connection can expose nested user objects or direct user IDs.
function memberId(value) {
  const id = typeof value === "object" ? value?.id : value;
  return id == null || id === "" ? "" : String(id);
}
function connectionPartyId(connection, party) {
  return memberId(connection?.[party]) || memberId(connection?.[`${party}_id`]);
}
function otherMemberId(connection, currentUserId) {
  const me = memberId(currentUserId);
  const sender = connectionPartyId(connection, "sender");
  const receiver = connectionPartyId(connection, "receiver");
  if (!me) return "";
  return sender === me ? receiver : receiver === me ? sender : "";
}
function normalizedConnectionStatus(member) {
  const status = normalizeMatchText(member?.connection_status);
  if (status === "connected" || status === "accepted" || member?.is_connected === true) {
    return "connected";
  }
  if (status === "request sent") return "request_sent";
  if (status === "request received") return "request_received";
  return "none";
}
function getMemberName(member) {
  const username = typeof member?.username === "string" && !/[^\s@]+@[^\s@]+\.[^\s@]+/.test(member.username)
    ? member.username : "";
  return member?.full_name || [member?.first_name, member?.last_name].filter(Boolean).join(" ") ||
    username || "FoodKindl Member";
}
function getMemberPhoto(member) {
  const p = member?.profile;
  const value = p?.profile_image_1_url || p?.profile_image_1 || member?.profile_image_1_url || member?.profile_image_1;
  if (typeof value !== "string" || !value) return "";
  if (/^(https?:|blob:)/i.test(value) || value.startsWith("/.netlify/")) return value;
  return API_BASE + (value.startsWith("/") ? value : "/" + value);
}
function getLocation(member) {
  return [member?.profile?.locality, member?.profile?.city].filter(Boolean).join(", ");
}
function getDiet(member) {
  const diet = normalizeDiet(member?.profile?.dietary_preference);
  return diet.replace(/\b\w/g, char => char.toUpperCase());
}
function isPartner(member) {
  return normalizeMatchText(member?.profile?.account_type || member?.account_type) === "partner";
}
function getErrorMessage(data) {
  if (typeof data === "string") return data;
  const detail = data?.receiver_id?.[0] || data?.non_field_errors?.[0] || data?.detail || data?.message;
  return typeof detail === "string" ? detail : "The request could not be completed.";
}

function MemberAvatar({ member }) {
  const photo = getMemberPhoto(member);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photo]);

  return (
    <img
      src={
        photo && !failed
          ? photo
          : "/images/default-avatar.svg"
      }
      alt={getMemberName(member)}
      className="fk-avatar"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export default function Connect({ embedded = false }) {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const initialTab = VALID_TABS.includes(requestedTab) ? requestedTab : "discover";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [members, setMembers] = useState([]);

  const [otherMembersPage, setOtherMembersPage] = useState(1);
  const OTHER_MEMBERS_PER_PAGE = 8;

  const [incomingRequests, setIncomingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [connections, setConnections] = useState([]);
  const [selectedFood, setSelectedFood] = useState("All");
  const [selectedLocation, setSelectedLocation] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [membersReady, setMembersReady] = useState(false);
  const [connectionsReady, setConnectionsReady] = useState(false);
  const [acceptedReady, setAcceptedReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const actionRef = useRef(false);
  const requestVersion = useRef(0);
  const PageTag = embedded ? "div" : "main";
  const HeroHeading = embedded ? "h2" : "h1";

  useEffect(() => { setActiveTab(initialTab); }, [initialTab]);

  function getOtherMember(connection) {
    const id = otherMemberId(connection, user?.id);
    if (!id) return null;
    const party = [connection?.sender, connection?.receiver].find(
      item => typeof item === "object" && memberId(item) === id
    );
    return party || members.find(member => memberId(member) === id) || { id };
  }
  const loadPage = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setLoadError("");
    const results = await Promise.allSettled([
      api.get("/members/"),
      api.get("/connections/incoming/"),
      api.get("/connections/sent/"),
      api.get("/connections/accepted/"),
    ]);
    if (version !== requestVersion.current) return;
    const [memberResult, incoming, sent, accepted] = results;
    const membersOK = memberResult.status === "fulfilled";
    const connectionsOK = [incoming, sent, accepted].every(result => result.status === "fulfilled");
    const rows = result => result.status === "fulfilled" ? getRows(result.value) : [];
    const unique = new Map(rows(memberResult).filter(member => member?.id != null && !isPartner(member))
      .map(member => [String(member.id), member]));
    setMembers([...unique.values()]);
    setIncomingRequests(rows(incoming));
    setSentRequests(rows(sent));
    const acceptedOK = accepted.status === "fulfilled";
    if (acceptedOK) {
      setConnections(rows(accepted).filter(connection => {
        const id = otherMemberId(connection, user?.id);
        if (!id) return false;
        const other = [connection?.sender, connection?.receiver].find(
          item => typeof item === "object" && memberId(item) === id
        ) || unique.get(id);
        return !isPartner(other);
      }));
    }
    setAcceptedReady(acceptedOK);
    setMembersReady(membersOK);
    setConnectionsReady(connectionsOK);
    setLoadError(!membersOK && !connectionsOK ? "Members and connection requests could not be loaded. Please refresh." :
      !membersOK ? "Member discovery could not be loaded. Please refresh." :
      !connectionsOK ? "Some connection details could not be verified. Refresh before sending or changing requests." : "");
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    loadPage();
    return () => { requestVersion.current += 1; };
  }, [loadPage]);

  const connectedMemberIds = useMemo(() => {
    return new Set(connections
      .map(connection => otherMemberId(connection, user?.id))
      .filter(Boolean));
  }, [connections, user?.id]);

  // Both suggested members and the rest of Discover use this same list.
  // Wait until accepted connections are verified to avoid showing connected people.
  const discoverableMembers = useMemo(() => {
    if (!acceptedReady) return [];
    return members.filter(member =>
      memberId(member) !== memberId(user?.id) &&
      normalizedConnectionStatus(member) !== "connected" &&
      !connectedMemberIds.has(memberId(member))
    );
  }, [members, user?.id, connectedMemberIds, acceptedReady]);

  const filteredMembers = useMemo(() => {
    const query = normalizeMatchText(searchQuery);
    return discoverableMembers.filter(member => {
      const profile = member.profile || {};
      const location = normalizeMatchText([profile.locality, profile.city, profile.state, profile.postcode].filter(Boolean).join(" "));
      const foodPass = selectedFood === "All" || normalizeDiet(profile.dietary_preference) === normalizeDiet(selectedFood);
      const locationPass = selectedLocation === "All" || location.includes(normalizeMatchText(selectedLocation));
      const searchable = normalizeMatchText([getMemberName(member), getLocation(member), profile.role,
        getDiet(member), ...displayList(profile.favorite_cuisines), ...displayList(profile.interests)].filter(Boolean).join(" "));
      const searchPass = !query || query.split(" ").every(token => searchable.includes(token));
      return foodPass && locationPass && searchPass;
    });
  }, [discoverableMembers, selectedFood, selectedLocation, searchQuery]);

  
  // ==========================================
  // DEFAULT MEMBER SORTING
  // ==========================================

  const sortedMembers = useMemo(() => {
    const myProfile = user?.profile || {};

    const myCity = normalizeMatchText(myProfile.city);
    const myLocality = normalizeMatchText(myProfile.locality);

    return filteredMembers
      .map(member => {
        const profile = member.profile || {};

        const match = calculateFoodMatch(
          myProfile,
          profile
        );

        const sameLocality = Boolean(
          myLocality &&
          myCity &&
          normalizeMatchText(profile.city) === myCity &&
          normalizeMatchText(profile.locality) === myLocality
        );

        const sameCity = Boolean(
          myCity &&
          normalizeMatchText(profile.city) === myCity
        );

        return {
          member,
          match,
          score: match?.food_match ?? -1,
          sameLocality,
          sameCity,
          hasPhoto: Boolean(getMemberPhoto(member)),
        };
      })
      .sort((a, b) => {
        return (
          b.score - a.score ||

          Number(b.sameLocality) -
          Number(a.sameLocality) ||

          Number(b.sameCity) -
          Number(a.sameCity) ||

          Number(b.hasPhoto) -
          Number(a.hasPhoto) ||

          getMemberName(a.member).localeCompare(
            getMemberName(b.member)
          )
        );
      });

  }, [filteredMembers, user?.profile]);


  // PEOPLE YOU MAY KNOW

  const bestMatches = useMemo(() => {
    return sortedMembers
      .filter(item => item.score >= 60)
      .slice(0, 4);
  }, [sortedMembers]);


  // FEATURED MEMBER IDS

  const featuredIds = new Set(
    bestMatches.map(item => String(item.member.id))
  );


  // EXPLORE MORE MEMBERS

  const otherMembers = sortedMembers
    .filter(
      item => !featuredIds.has(String(item.member.id))
    )
    .map(item => item.member);


  // Pagination
  const totalOtherMembersPages = Math.ceil(
    otherMembers.length / OTHER_MEMBERS_PER_PAGE
  );

  const paginatedOtherMembers = otherMembers.slice(
    (otherMembersPage - 1) * OTHER_MEMBERS_PER_PAGE,
    otherMembersPage * OTHER_MEMBERS_PER_PAGE
  );

  // Reset pagination when filters change
  useEffect(() => {
    setOtherMembersPage(1);
  }, [searchQuery, selectedFood, selectedLocation]);

  const blocked = loading || Boolean(busyKey) || !connectionsReady;
  const hasFilters =
    selectedFood !== "All" ||
    selectedLocation !== "All" ||
    Boolean(searchQuery.trim());


  function resetFilters() {
    setSelectedFood("All");
    setSelectedLocation("All");
    setSearchQuery("");
  }
  function getMemberConnectionState(member) {
    const id = memberId(member);
    const accepted = connections.find(connection => otherMemberId(connection, user?.id) === id);
    if (accepted) return { status: "connected", connectionId: accepted.id };
    const status = normalizedConnectionStatus(member);
    if (status === "connected") return { status, connectionId: member?.connection_id || null };
    const sent = sentRequests.find(connection => connectionPartyId(connection, "receiver") === id);
    if (sent) return { status: "request_sent", connectionId: sent.id };
    const incoming = incomingRequests.find(connection => connectionPartyId(connection, "sender") === id);
    if (incoming) return { status: "request_received", connectionId: incoming.id };
    return { status, connectionId: status === "none" ? null : member?.connection_id || null };
  }

  async function updateConnection(key, url, body, successMessage, onSuccess) {
    if (actionRef.current || loading || !connectionsReady) return;
    actionRef.current = true;
    setBusyKey(key);
    setError("");
    setMessage("");
    try {
      await api.post(url, body);
      onSuccess?.();
      setMessage(successMessage);
      await loadPage();
    } catch (requestError) {
      setError(getErrorMessage(requestError?.response?.data));
    } finally {
      actionRef.current = false;
      setBusyKey("");
    }
  }
  async function sendRequest(memberId) {
    if (memberId == null || Number(memberId) === Number(user?.id)) return;
    const member = members.find(item => String(item.id) === String(memberId));
    if (!member || getMemberConnectionState(member).status !== "none") return;
    await updateConnection(`send-${memberId}`, "/connections/", { receiver_id: memberId }, "Connection request sent.");
  }
  async function acceptRequest(id) {
    if (id == null) return;
    const request = incomingRequests.find(item => String(item.id) === String(id));
    await updateConnection(`accept-${id}`, `/connections/${id}/accept/`, undefined, "Connection request accepted.", () => {
      // Hide the newly connected member as soon as the server confirms acceptance.
      if (request) {
        setConnections(previous => [
          ...previous.filter(item => String(item.id) !== String(id)),
          { ...request, status: "accepted" },
        ]);
        setIncomingRequests(previous => previous.filter(item => String(item.id) !== String(id)));
      }
    });
  }
  async function declineRequest(id) {
    if (id != null) await updateConnection(`decline-${id}`, `/connections/${id}/decline/`, undefined, "Connection request declined.");
  }
  async function cancelRequest(id) {
    if (id != null) await updateConnection(`cancel-${id}`, `/connections/${id}/cancel/`, undefined, "Connection request cancelled.");
  }
  async function removeConnection(id) {
    if (blocked || id == null || !window.confirm("Remove this member from your circle?")) return;
    await updateConnection(`remove-${id}`, `/connections/${id}/remove/`, undefined, "Connection removed.");
  }
  function refresh() { setError(""); setMessage(""); loadPage(); }

  function MemberActions({ member }) {
    const { status, connectionId } = getMemberConnectionState(member);
    return (
      <div className="fk-member-actions">
        <Link to={`/connect/member/${member.id}`} className="fk-btn fk-btn-secondary">View profile <ArrowUpRight size={15} aria-hidden="true" /></Link>
        {status === "connected" ? <span className="fk-connected"><UserCheck size={17} /> Connected</span> :
          status === "request_sent" ? (
            <button type="button" className="fk-btn fk-btn-pending" disabled={blocked || !connectionId} onClick={() => cancelRequest(connectionId)} title="Cancel pending request"><Clock3 size={16} /> Cancel request</button>
          ) : status === "request_received" ? (
            <button type="button" className="fk-btn fk-btn-primary" onClick={() => setActiveTab("requests")}><UserPlus size={16} /> Review request</button>
          ) : <button type="button" className="fk-btn fk-btn-primary" disabled={blocked} onClick={() => sendRequest(member.id)}><UserPlus size={17} /> {busyKey === `send-${member.id}` ? "Sending…" : "Connect"}</button>}
      </div>
    );
  }

  function MemberCard({ member, featured = false }) {
    const profile = member.profile || {};
    const match = calculateFoodMatch(user?.profile, member.profile);
    const cuisine = displayList(profile.favorite_cuisines);
    const interests = displayList(profile.interests);
    const location = getLocation(member);
    const diet = getDiet(member);

    return (
      <article className={`fk-person-card${featured ? " featured" : ""}`}>
        <div className="fkc-person-header">
          <MemberAvatar member={member} />
          <div className="fkc-person-identity">
            <h3>{getMemberName(member)}</h3>
            <p>{profile.role || "FoodKindl member"}</p>
            {location && (
              <p className="fkc-person-location">
                <MapPin size={13} aria-hidden="true" /> {location}
              </p>
            )}
            {Boolean(diet || cuisine.length || interests.length) && (
              <div className="fk-person-tags">
                {diet && <span className="fkc-diet"><Utensils size={12} aria-hidden="true" /> {diet}</span>}
                {cuisine.slice(0, 2).map(item => <span key={`cuisine-${item}`}>{item}</span>)}
                {interests.slice(0, 1).map(item => <span key={`interest-${item}`}>{item}</span>)}
              </div>
            )}
            {match && (
              <p className="fkc-match-inline">
                <ChefHat size={13} aria-hidden="true" />
                {match.food_match}% profile similarity
              </p>
            )}
          </div>
        </div>
        <MemberActions member={member} />
      </article>
    );
  }

  function RequestCard({ connection, type }) {
    const member = type === "incoming" ? connection?.sender : connection?.receiver;
    if (!member) return null;
    return (
      <article className="fk-request-card">
        <div className="fk-request-person"><MemberAvatar member={member} /><div><h3>{getMemberName(member)}</h3><p>{getLocation(member) || getDiet(member) || "FoodKindl member"}</p></div></div>
        <div className="fk-request-actions">
          <Link to={`/connect/member/${member.id}`} className="fk-btn fk-btn-secondary">Profile</Link>
          {type === "incoming" ? <>
            <button type="button" className="fk-btn fk-btn-secondary" disabled={blocked} onClick={() => declineRequest(connection.id)}><X size={16} /> Decline</button>
            <button type="button" className="fk-btn fk-btn-primary" disabled={blocked} onClick={() => acceptRequest(connection.id)}><Check size={16} /> Accept</button>
          </> : <button type="button" className="fk-btn fk-btn-pending" disabled={blocked} onClick={() => cancelRequest(connection.id)}><Clock3 size={16} /> Cancel request</button>}
        </div>
      </article>
    );
  }

  const tabs = [
    { value: "discover", label: "Discover", icon: UsersRound, count: loading || !membersReady || !acceptedReady ? "—" : discoverableMembers.length },
    { value: "requests", label: "Requests", icon: UserPlus, count: loading || !connectionsReady ? "—" : incomingRequests.length },
    { value: "connections", label: "My Circle", icon: UserCheck, count: loading || !connectionsReady ? "—" : connections.length },
  ];

  return (
    <PageTag className={`connect-page fkc-connect${embedded ? " connect-page-embedded" : ""}`}>
      <div className="fkc-shell">
        {!embedded && (
  <div className="fkc-page-back">
    <Link to="/dashboard" className="fk-btn fk-btn-secondary">
    <ArrowLeft size={17} aria-hidden="true" />
Back to Dashboard
    </Link>
  </div>
)}
        <section className="fk-connect-hero" aria-label="Connect through food">
          <img className="fkc-hero-photo" src="/images/foodkindl-connect-hero.webp" alt="" />
          <div className="fkc-hero-copy">
            <p className="fkc-eyebrow"><ChefHat size={16} aria-hidden="true" /> FoodKindl Connect</p>
            <HeroHeading>Shared tastes.<br /><em>New connections.</em></HeroHeading>
            <p>Find people who enjoy the food, places and experiences you love.</p>
          </div>
        </section>

        <nav className="fk-connect-tabs" aria-label="Connect navigation">
          {tabs.map(({ value, label, icon: Icon, count }) =>
            <button key={value} type="button" className={activeTab === value ? "active" : ""} aria-pressed={activeTab === value} onClick={() => setActiveTab(value)}>
              <span className="fkc-tab-icon"><Icon size={20} aria-hidden="true" /></span>
              <span className="fkc-tab-label">{label}</span><strong className="fk-tab-count">{count}</strong>
            </button>
          )}
        </nav>

        {loadError && <div className="fkc-feedback fkc-warning" role="alert"><AlertCircle size={20} /><span>{loadError}</span></div>}
        {error && <div className="fkc-feedback fkc-error" role="alert"><AlertCircle size={20} /><span>{error}</span></div>}
        {message && <div className="fkc-feedback fkc-success" role="status"><Check size={20} /><span>{message}</span><button type="button" aria-label="Dismiss message" onClick={() => setMessage("")}><X size={17} /></button></div>}

        {activeTab === "discover" && (
          <section id="discover-people-section" className="fk-section" aria-labelledby="fkc-discover-heading" aria-busy={loading}>
            <div className="fk-section-heading">
              <div><h2 id="fkc-discover-heading">Suggested members</h2><p>Meet people who share your food interests, preferences and location.</p></div>
              <div className="fkc-heading-actions">
                <button className="fkc-refresh" type="button" onClick={refresh} disabled={loading || Boolean(busyKey)}><RefreshCw size={16} className={loading ? "fkc-spin" : ""} /> Refresh</button>
                <button className="fk-filter-toggle" type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(value => !value)}><SlidersHorizontal size={16} /> Filters</button>
              </div>
            </div>
            <div className="fk-filter-panel">
              <div className="fk-filter-grid">
                <label className="fkc-search-control"><span><Search size={15} aria-hidden="true" /> Find members</span><input type="search" value={searchQuery} placeholder="Name, cuisine or city…" onChange={event => setSearchQuery(event.target.value)} /></label>
                {filtersOpen && <>
                  <label className="fk-filter-control"><span><Utensils size={15} aria-hidden="true" /> Food preference</span><select value={selectedFood} onChange={event => setSelectedFood(event.target.value)}>{FOOD_OPTIONS.map(option => <option key={option} value={option}>{option === "All" ? "Any preference" : option}</option>)}</select></label>
                  <label className="fk-filter-control"><span><MapPin size={15} aria-hidden="true" /> Location</span><select value={selectedLocation} onChange={event => setSelectedLocation(event.target.value)}>{LOCATION_OPTIONS.map(option => <option key={option} value={option}>{option === "All" ? "Any location" : option}</option>)}</select></label>
                </>}
              </div>
              <div className="fk-filter-footer">
                <span>{loading ? "Finding members…" : !membersReady ? "Members unavailable" : !acceptedReady ? "Connections unavailable" : `${filteredMembers.length} ${filteredMembers.length === 1 ? "member" : "members"} shown`}</span>
                {hasFilters && <button type="button" onClick={resetFilters}><RefreshCw size={15} /> Reset filters</button>}
              </div>
            </div>

            {loading && (!members.length || !acceptedReady) ? <div className="fk-empty-state"><RefreshCw className="fkc-spin" size={26} /><h3>Finding your food community…</h3></div> :
              !membersReady ? <div className="fk-empty-state"><AlertCircle size={28} /><h3>Members could not be loaded</h3><p>Refresh to try again.</p><button type="button" className="fk-btn fk-btn-primary" disabled={loading || Boolean(busyKey)} onClick={refresh}>Try again</button></div> :
              !acceptedReady ? <div className="fk-empty-state"><AlertCircle size={28} /><h3>Connections could not be verified</h3><p>Refresh to see members you have not connected with.</p><button type="button" className="fk-btn fk-btn-primary" disabled={loading || Boolean(busyKey)} onClick={refresh}>Try again</button></div> :
              filteredMembers.length === 0 ? <div className="fk-empty-state"><UsersRound size={28} /><h3>{hasFilters ? "No members match these filters" : "Your next food connection is still to come"}</h3><p>{hasFilters ? "Try a different name, preference or location." : "New FoodKindl members will appear here as they join."}</p>{hasFilters && <button type="button" className="fk-btn fk-btn-primary" onClick={resetFilters}>Reset filters</button>}</div> :
              <>
                {bestMatches.length > 0 && <div className="fkc-member-section">
                  <div className="fkc-subheading"><span className="fkc-subheading-icon"><ChefHat size={19} /></span><div><h3>People you may know</h3><p>Suggestions based on shared food interests and profile details.</p></div></div>
                  <div className="fk-best-match-grid">{bestMatches.map(({ member }) => <MemberCard key={member.id} member={member} featured />)}</div>
                </div>}
                {otherMembers.length > 0 && <div className="fkc-member-section">
                  {bestMatches.length > 0 && <div className="fkc-subheading"><span className="fkc-subheading-icon"><UsersRound size={19} /></span><div><h3>Explore more members</h3></div></div>}
                  <div className="fk-people-grid">
  {paginatedOtherMembers.map(member => (
    <MemberCard key={member.id} member={member} />
  ))}
</div>

{totalOtherMembersPages > 1 && (
  <div className="fkc-pagination">
    <button
      type="button"
      disabled={otherMembersPage === 1}
      onClick={() => setOtherMembersPage(page => page - 1)}
    >
      Previous
    </button>

    <span>
      Page {otherMembersPage} of {totalOtherMembersPages}
    </span>

    <button
      type="button"
      disabled={otherMembersPage === totalOtherMembersPages}
      onClick={() => setOtherMembersPage(page => page + 1)}
    >
      Next
    </button>
  </div>
)}
                </div>}
                <p className="fkc-match-note">Profile similarity is a profile-based estimate using shared cuisines, dietary preferences, locality, city, workplace and role. It is not a guarantee of compatibility.</p>
              </>}
          </section>
        )}

        {activeTab === "requests" && (
          <section className="fk-section" aria-labelledby="fkc-requests-heading" aria-busy={loading}>
            <div className="fk-section-heading"><div><h2 id="fkc-requests-heading">Connection requests</h2><p>Review incoming requests and manage the requests you've sent.</p></div><button type="button" className="fkc-refresh" disabled={loading || Boolean(busyKey)} onClick={refresh}><RefreshCw size={16} /> Refresh</button></div>
            <div className="fk-request-columns">
              {[{ label: "Incoming", rows: incomingRequests, type: "incoming" }, { label: "Sent by you", rows: sentRequests, type: "sent" }].map(({ label, rows, type }) =>
                <div className="fk-request-column" key={type}>
                  <div className="fk-column-title"><h3>{label}</h3><span>{loading || !connectionsReady ? "—" : rows.length}</span></div>
                  {rows.length > 0 ? rows.map(connection => <RequestCard key={connection.id} connection={connection} type={type} />) :
                    <div className="fk-mini-empty">{loading ? "Checking requests…" : !connectionsReady ? "Request status unavailable" : type === "incoming" ? "No new requests." : "No pending sent requests."}</div>}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "connections" && (
          <section className="fk-section" aria-labelledby="fkc-circle-heading" aria-busy={loading}>
            <div className="fk-section-heading"><div><h2 id="fkc-circle-heading">Your food circle</h2><p>People you've connected with on FoodKindl.</p></div><button type="button" className="fkc-refresh" disabled={loading || Boolean(busyKey)} onClick={refresh}><RefreshCw size={16} /> Refresh</button></div>
            {connections.length ? <div className="fk-circle-grid">{connections.map(connection => {
              const member = getOtherMember(connection);
              if (!member) return null;
              return <article className="fk-circle-card" key={connection.id}>
                <MemberAvatar member={member} /><div className="fk-circle-info"><h3>{getMemberName(member)}</h3><p>{getLocation(member) || getDiet(member) || "FoodKindl member"}</p><span className="fk-connected"><UserCheck size={15} /> Connected</span></div>
                <div className="fk-circle-actions"><Link to={`/connect/member/${member.id}`} className="fk-btn fk-btn-secondary">View profile</Link><button type="button" className="fk-icon-button danger" aria-label={`Remove ${getMemberName(member)} from your circle`} disabled={blocked} onClick={() => removeConnection(connection.id)}><UserMinus size={18} /></button></div>
              </article>;
            })}</div> : <div className="fk-empty-state"><UsersRound size={30} /><h3>{loading ? "Checking your food circle…" : !connectionsReady ? "Your circle could not be checked" : "Your circle is just getting started"}</h3><p>{connectionsReady ? "Connect with members who share your food interests." : "Refresh to check your connections."}</p>{connectionsReady && <button type="button" className="fk-btn fk-btn-primary" onClick={() => setActiveTab("discover")}>Discover people</button>}</div>}
          </section>
        )}
      </div>
    </PageTag>
  );
}
