import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bell, CalendarDays, Check, ChefHat, ChevronRight, CircleUserRound,
  Home, Leaf, MapPin, Newspaper, RefreshCw, ShieldAlert, Sparkles,
  UserPlus, UsersRound, Utensils, X } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api";
import { useInvitationNotifications } from "../context/InvitationNotifications";
import { useAuth } from "../context/AuthContext";
import PublicPosts from "../components/PublicPosts";
import KindliAssistant from "../components/KindliAssistant";
import "../styles/connect_dashboard.css";

const API_BASE = (import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const navigation = [
  { to: "/", name: "Home", Icon: Home },
  { to: "/discover", name: "Feeds", Icon: Newspaper },
  { to: "/connect", name: "Connect", Icon: UsersRound },
  { to: "/ai-kitchen", name: "AI Kitchen", Icon: Sparkles },
  { to: "/food-invites", name: "Food Invites", Icon: ChefHat },
  { to: "/calendar", name: "Calendar", Icon: CalendarDays },
  { to: "/notifications", name: "Notifications", Icon: Bell },
  { to: "/sos-safety", name: "SOS Alert", Icon: ShieldAlert, danger: true },
  { to: "/profile", name: "Profile", Icon: CircleUserRound },
];
const experiences = [
  { to: "/cook-together", name: "Cook Together", caption: "Cook with others", Icon: ChefHat, tone: "terracotta" },
  { to: "/dine-out", name: "Dine & Connect", caption: "Find your next table", Icon: Utensils, tone: "gold" },
  { to: "/food-walk", name: "Food Walk", caption: "Discover local flavours", Icon: MapPin, tone: "green" },
  { to: "/ai-kitchen", name: "AI Kitchen", caption: "Cook with what you have", Icon: Sparkles, tone: "violet" },
];
function rows(response) {
  const data = response?.data?.results ?? response?.data;
  return Array.isArray(data) ? data : [];
}
function nameOf(member) {
  const full = String(member?.full_name || member?.profile?.full_name || "").trim();
  const parts = [member?.first_name, member?.last_name].filter(Boolean).join(" ").trim();
  const username = String(member?.username || "").trim();
  return full || parts || (username && !username.includes("@") ? username : "") || "FoodKindl Member";
}
function locationOf(member) {
  return [member?.profile?.locality, member?.profile?.city].filter(Boolean).join(", ");
}
function isPartner(member) {
  return String(member?.profile?.account_type || member?.account_type || "").toLowerCase() === "partner";
}
function photoOf(member) {
  const value = member?.profile?.profile_image_1_url || member?.profile?.profile_image_1 ||
    member?.profile_image_1_url || member?.profile_image_1 || "";
  if (typeof value !== "string" || !value) return "";
  if (/^(https?:|blob:)/i.test(value) || value.startsWith("/.netlify/")) return value;
  return API_BASE + (value.startsWith("/") ? value : "/" + value);
}
function Avatar({ member, size = "normal" }) {
  const url = photoOf(member);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  return url && !failed ? (
    <img className={`fkd-avatar fkd-avatar--${size}`} src={url} alt={nameOf(member)} onError={() => setFailed(true)} />
  ) : (
    <span className={`fkd-avatar fkd-avatar--${size}`} aria-hidden="true">{nameOf(member).charAt(0).toUpperCase()}</span>
  );
}
function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}
function errorText(error) {
  const data = error?.response?.data;
  return typeof data === "string" ? data : data?.receiver_id?.[0] || data?.non_field_errors?.[0] ||
    data?.detail || data?.message || "Please try again.";
}

export default function ConnectDashboard() {
  const { user } = useAuth();
  const { unreadCount, failedSources: invitationFailures } = useInvitationNotifications();
  const [counts, setCounts] = useState({ members: null, incoming: null, accepted: null });
  const [incoming, setIncoming] = useState([]);
  const [failed, setFailed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const revision = useRef(0);
  const actionLock = useRef(false);
  const userId = user?.id;

  const load = useCallback(async () => {
    const current = ++revision.current;
    setLoading(true);
    const endpoints = ["/members/", "/connections/incoming/", "/connections/accepted/"];
    const results = await Promise.allSettled(endpoints.map(url => api.get(url)));
    if (current !== revision.current) return;
    const [members, requests, accepted] = results.map(result =>
      result.status === "fulfilled" ? rows(result.value) : null);
    const uniqueMembers = members && new Set(members.filter(member => member?.id != null && !isPartner(member)).map(member => String(member.id)));
    const visibleConnections = accepted && accepted.filter(connection => {
      const other = Number(connection?.sender?.id) === Number(userId) ? connection?.receiver : connection?.sender;
      return other && !isPartner(other);
    });
    setCounts({ members: uniqueMembers?.size ?? null, incoming: requests?.length ?? null, accepted: visibleConnections?.length ?? null });
    setIncoming(requests || []);
    setFailed(endpoints.filter((_, i) => results[i].status === "rejected"));
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    setCounts({ members: null, incoming: null, accepted: null });
    setIncoming([]);
    load();
    return () => { revision.current += 1; };
  }, [load]);

  async function respond(id, action) {
    if (id == null || actionLock.current || loading) return;
    actionLock.current = true;
    setBusy(id);
    setFeedback(null);
    try {
      await api.post(`/connections/${id}/${action}/`);
      setFeedback({ type: "success", text: action === "accept" ? "Connection request accepted." : "Connection request declined." });
      await load();
    } catch (err) {
      setFeedback({ type: "error", text: String(errorText(err)) });
    } finally {
      actionLock.current = false;
      setBusy(null);
    }
  }

  const firstName = user ? nameOf(user).split(" ")[0] : "there";
  const stats = [
    { to: "/connect?tab=connections", name: "Connections", value: counts.accepted },
    { to: "/connect?tab=requests", name: "Requests", value: counts.incoming },
    { to: "/connect?tab=discover", name: "Members", value: counts.members },
  ];

  return (
    <div className="fkd-app">
      <div className="fkd-layout">
        <aside className="fkd-sidebar" aria-label="Main navigation">
          <nav className="fkd-nav">
            {navigation.map(({ to, name, Icon, danger }) => (
              <Link key={to} to={to} className={`fkd-nav-link${to === "/discover" ? " fkd-nav-active" : ""}${danger ? " fkd-nav-danger" : ""}${to === "/notifications" && unreadCount > 0 ? " fk-nav-unread" : ""}`} aria-current={to === "/discover" ? "page" : undefined} aria-label={to === "/notifications" ? `Notifications${unreadCount ? `, ${unreadCount} unread invitations` : ""}${invitationFailures.length ? ", some updates unavailable" : ""}` : undefined}>
                <Icon size={20} aria-hidden="true" /><span>{name}</span>
                {to === "/notifications" && unreadCount > 0 && <span className="fk-notification-badge" aria-hidden="true">{unreadCount > 99 ? "99+" : unreadCount}</span>}
              </Link>
            ))}
          </nav>
          <div className="fkd-sidebar-foot"><Leaf size={18} /><span>Where food connects people and planet.</span></div>
        </aside>

        <main className="fkd-main">
          <header className="fkd-top">
            <div><p className="fkd-page-label">Feeds</p><h1>{greeting()}, {firstName}!</h1><p>What food moment will you share today?</p></div>
            <Link to="/connect" className="fkd-top-connect"><UsersRound size={18} /> Find people <ArrowUpRight size={15}/></Link>
          </header>

          {feedback && <div className={`fkd-alert fkd-alert--${feedback.type}`} role={feedback.type === "error" ? "alert" : "status"}>
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss"><X size={18}/></button>
          </div>}

          <section className="fkd-feature-card" aria-labelledby="fkd-feature-title">
            <img src="/images/fkd-shared-table-v3.webp" alt="Friends sharing a colourful home-cooked meal" />
            <div className="fkd-feature-content">
              <span className="fkd-feature-kicker"><Utensils size={16}/> Shared experiences</span>
              <h2 id="fkd-feature-title">Make room at the table.</h2>
              <p>Good meals bring people together. Find someone to cook with or meet over a meal.</p>
              <div className="fkd-feature-actions">
                <Link to="/dine-out" className="fkd-primary">Explore Dine & Connect <ArrowUpRight size={16}/></Link>
                <Link to="/cook-together" className="fkd-text-link">Cook Together <ChevronRight size={16}/></Link>
              </div>
            </div>
          </section>

          <section className="fkd-mobile-circle" aria-label="Your food circle">
            {stats.map(stat => <Link key={stat.to} to={stat.to}><strong>{loading || stat.value == null ? "—" : stat.value}</strong><span>{stat.name}</span></Link>)}
          </section>

          
<section className="fkd-feed" aria-label="Community stories">
  <div className="fkd-feed-heading">
    <div>
      <h2>Community Stories</h2>
      <p>Discover what people are sharing about food.</p>
    </div>

    <Link to="/discover" className="fkd-view-all">
      View all stories <ArrowUpRight size={16} />
    </Link>
  </div>

  <div className="fkd-feed-content">
    <PublicPosts
      dashboardPreview={true}
      randomLimit={5}
    />
  </div>
</section>

        </main>

        <aside className="fkd-right" aria-label="Your community and experiences">
          <section className="fkd-panel">
            <Link to="/profile" className="fkd-profile">
              <Avatar member={user} size="large" />
              <div><h2>{nameOf(user)}</h2><p>{user?.profile?.role || "Food Explorer"}</p>
                {locationOf(user) && <span className="fkd-location"><MapPin size={13}/>{locationOf(user)}</span>}
              </div>
              <ChevronRight size={17} className="fkd-chevron" />
            </Link>
            <div className="fkd-stats">
              {stats.map(stat => <Link key={stat.to} to={stat.to}><strong>{loading || stat.value == null ? "—" : stat.value}</strong><span>{stat.name}</span></Link>)}
            </div>
            {failed.length > 0 && <div className="fkd-small-error">Some community data is unavailable. <button onClick={load} disabled={loading} type="button"><RefreshCw size={14}/> Retry</button></div>}
          </section>

          <section className="fkd-panel">
            <div className="fkd-panel-heading"><h2><UserPlus size={18}/> Recent requests</h2><Link to="/connect?tab=requests">View all</Link></div>
            {loading ? <p className="fkd-empty">Checking requests…</p> : counts.incoming == null ? (
              <p className="fkd-empty">Requests could not be loaded.</p>
            ) : incoming.length === 0 ? <p className="fkd-empty">No new connection requests.</p> : (
              <div className="fkd-request-list">
                {incoming.slice(0, 4).map(connection => connection?.sender && (
                  <div key={connection.id} className="fkd-request">
                    <Link to={`/connect/member/${connection.sender.id}`} className="fkd-request-member"><Avatar member={connection.sender}/><span><strong>{nameOf(connection.sender)}</strong><small>{locationOf(connection.sender) || "FoodKindl Member"}</small></span></Link>
                    <div className="fkd-request-actions">
                      <button className="fkd-accept" type="button" aria-label={`Accept ${nameOf(connection.sender)}`} disabled={busy != null || loading} onClick={() => respond(connection.id, "accept")}><Check size={16}/></button>
                      <button type="button" aria-label={`Decline ${nameOf(connection.sender)}`} disabled={busy != null || loading} onClick={() => respond(connection.id, "decline")}><X size={16}/></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="fkd-panel fkd-discovery-panel">
            <div className="fkd-panel-heading"><h2>Explore experiences</h2></div>
            <div className="fkd-experiences">
              {experiences.map(({ to, name, caption, Icon, tone }) => (
                <Link key={to} to={to} className={`fkd-experience fkd-experience--${tone}`}>
                  <span className="fkd-experience-icon"><Icon size={21}/></span>
                  <span><strong>{name}</strong><small>{caption}</small></span><ChevronRight size={17}/>
                </Link>
              ))}
            </div>
          </section>
          <section className="fkd-planet"><Leaf size={24}/><div><h2>People &amp; planet</h2><p>Eat consciously. Connect meaningfully.</p></div></section>
        </aside>
      </div>
      <KindliAssistant />
    </div>
  );
}
