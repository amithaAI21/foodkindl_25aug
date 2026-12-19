import {
  ArrowRight,
  Bike,
  Car,
  Check,
  ChefHat,
  Facebook,
  Footprints,
  Heart,
  Instagram,
  Linkedin,
  Lock,
  MapPin,
  MessageCircle,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Utensils,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/landing_page_unique.css";
import "../styles/landing_sections_unique.css";
import GuestExperiences from "../pages/GuestExperiences";
import "../styles/LandingPageAlignment.css";
import "../styles/CommunityValues.css";
import "../styles/FoodKindlFooter.css";
import KindliAssistant from "../components/KindliAssistant";

/*
  Social Dining styles are included below.
  You do not need to import social_dining_image.css.
*/
const SOCIAL_DINING_STYLES = `
  .fk-landing .fk-social-image-section {
    width: 100%;
    max-width: none;
    margin: 0;
    padding: clamp(24px, 4vw, 56px) clamp(12px, 3vw, 40px);
    background: #100e0b;
    box-sizing: border-box;
  }
  .fk-social-image-inner {
    max-width: 1440px;
    margin: 0 auto;
    text-align: center;
  }
  .fk-social-image {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 18px;
  }
  .fk-social-image-cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    margin-top: 22px;
    padding: 16px 32px;
    min-height: 48px;
    background: #ff6318;
    color: #180e06;
    font: 700 18px/1.3 Arial, sans-serif;
    border-radius: 999px;
    text-decoration: none;
    box-sizing: border-box;
  }
  .fk-social-image-cta {
    background: #ff853e;
  }
  .fk-social-image-cta {
    outline: 3px solid #fff5e8;
    outline-offset: 5px;
  }
  @media (max-width: 600px) {
    .fk-landing .fk-social-image-section {
      padding: 24px 12px;
    }
    .fk-social-image {
      border-radius: 10px;
    }
    .fk-social-image-cta {
      padding: 14px 26px;
      font-size: 16px;
    }
  }
`;

const INTERACTIVE_CARD_STYLES = `
.fk-landing .fk-interactive-card { display:flex; flex-direction:column; text-decoration:none; color:inherit; cursor:pointer; overflow:hidden; transition:transform .25s ease, border-color .25s ease, box-shadow .25s ease; }
.fk-landing .fk-interactive-card:hover { transform:translateY(-5px); border-color:#ff781f; box-shadow:0 8px 25px #ff63182b; }
.fk-landing .fk-experience-connect:hover { border-color:#70c94b; box-shadow:0 8px 25px #70c94b2b; }
.fk-landing .fk-interactive-card:focus-visible { outline:3px solid #ff853e; outline-offset:4px; }
.fk-landing .fk-interactive-card .fk-experience-visual { margin-bottom:12px; }
.fk-landing .fk-interactive-card img { transition:transform .35s ease; }
.fk-landing .fk-interactive-card:hover img { transform:scale(1.04); }
.fk-landing .fk-card-action { display:flex; align-items:center; justify-content:center; gap:7px; min-height:44px; margin-top:auto; padding:10px 8px; border:1px solid #ff853e; border-radius:999px; color:#fff; font-size:13px; font-weight:600; text-align:center; box-sizing:border-box; }
.fk-landing .fk-experience-connect .fk-card-action { border-color:#70c94b; }
.fk-landing .fk-experience-walk .fk-card-action { background:#e95108; font-weight:700; }
.fk-landing .fk-guest-access { display:flex; align-items:center; justify-content:center; gap:6px; margin:4px auto 10px; color:#a5e66b; font-size:12px; font-weight:600; }
.fk-landing .fk-next-route { display:block; margin-top:8px; text-align:center; }
@media(max-width:768px) { .fk-landing .fk-experience-grid { grid-template-columns:1fr; } .fk-landing .fk-card-action { min-height:48px; } }
@media(prefers-reduced-motion:reduce) { .fk-landing .fk-interactive-card, .fk-landing .fk-interactive-card img { transition:none; } .fk-landing .fk-interactive-card:hover, .fk-landing .fk-interactive-card:hover img { transform:none; } }
`;

const LEARN_SHARE_STYLES = `
.fk-landing .fk-learn-share-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;max-width:1200px;margin:24px auto 0;}
.fk-landing .fk-learn-share-card {min-width:0;overflow:hidden;border:1px solid #68452d;border-radius:18px;background:#21170f;color:#fff;}
.fk-landing .fk-learn-share-card video,.fk-landing .fk-learn-share-card img,.fk-landing .fk-learn-share-placeholder {display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#15110e;}
.fk-landing .fk-learn-share-placeholder {display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#cbb9aa;}
.fk-landing .fk-learn-share-copy {padding:16px;overflow-wrap:anywhere;}
.fk-landing .fk-learn-share-copy h3 {margin:0 0 8px;}
.fk-landing .fk-learn-share-copy small {color:#d0b9a7;}
@media(max-width:768px){.fk-landing .fk-learn-share-grid {grid-template-columns:1fr;}}
`;

const FOOD_WALK_VIDEO_STYLES = `
.fk-landing #food-walk .fk-foodwalk-demo-video {
  display: block !important;
  width: 100% !important;
  max-width: 800px !important;
  min-width: 0 !important;
  height: auto !important;
  max-height: none !important;
  aspect-ratio: auto !important;
  object-fit: contain !important;
  object-position: center !important;
  margin: 0 auto !important;
  border-radius: 16px;
  background: #000;
  box-sizing: border-box;
}
`;

const HOW_STEPS = [
  {
    number: "01",
    icon: Users,
    title: "Discover People Nearby",
    text:
      "Create your profile, add food interests and discover people in your local community.",
    visual: {
      name: "Asha",
      detail: "People nearby",
      tag: "South Indian",
    },
  },
  {
    number: "02",
    icon: Send,
    title: "Connect & Send a Food Invite",
    text:
      "Message a person or group and invite them to Cook Together, Dine Out or join a Food Walk.",
    visual: {
      name: "Kerala Dinner",
      detail: "Saturday · 7:30 PM",
      tag: "Example invite",
    },
  },
  {
    number: "03",
    icon: Utensils,
    title: "Cook, Meet & Eat Together",
    text:
      "Meet at the planned venue, prepare a meal together or explore a restaurant.",
    visual: {
      name: "Dinner Together",
      detail: "Rajajinagar",
      tag: "Table for 4",
    },
  },
  {
    number: "04",
    icon: Heart,
    title: "Share the Experience",
    text:
      "Post photos, videos, recipes and food stories to inspire the FoodKindl community.",
    visual: {
      name: "Sunday Lunch",
      detail: "Photos and food stories",
      tag: "Share a memory",
    },
  },
];
const KINDLI_SUGGESTIONS = [
  "What is FoodKindl?",
  "How does Food Walk work?",
  "What can AI Kitchen do?",
];
function getKindliFallbackReply(question) {
  const q = String(question || "").trim().toLowerCase();
  if (q.includes("food walk")) {
    return (
      "Food Walk helps you discover food places around a location " +
      "or along a route. It can be used for walks, bike rides and road trips."
    );
  }
  if (q.includes("invite")) {
    return (
      "Food Invites help you plan Cook Together, Dine Out " +
      "or Food Walk experiences with other members."
    );
  }
  if (q.includes("ai kitchen") || q.includes("recipe")) {
    return (
      "AI Kitchen helps you explore recipe ideas based on " +
      "your ingredients and food preferences."
    );
  }
  if (
    q.includes("verify") ||
    q.includes("verification") ||
    q.includes("government id") ||
    q.includes("govt id")
  ) {
    return (
      "Check your profile and the Safety Centre for the current " +
      "verification requirements and how your information is handled."
    );
  }
  if (q.includes("safe") || q.includes("safety")) {
    return (
      "Visit the Safety Centre to learn about participation controls, " +
      "verification and the safeguards available for gatherings."
    );
  }
  if (
    q.includes("share") ||
    q.includes("video") ||
    q.includes("post")
  ) {
    return (
      "You can share food photos, cooking videos, recipes " +
      "and memories from your meals and meetups."
    );
  }
  if (q.includes("connect") || q.includes("people")) {
    return (
      "FoodKindl helps you discover people with shared food interests, " +
      "connect with them and make food plans together."
    );
  }
  if (
    q.includes("product") ||
    q.includes("spice") ||
    q.includes("buy")
  ) {
    return (
      "Food-related products and commerce are future ideas. " +
      "Explore the current features through the FoodKindl dashboard."
    );
  }
  if (
    q.includes("what is foodkindl") ||
    q.includes("about foodkindl")
  ) {
    return (
      "FoodKindl helps people connect through food: cook together, " +
      "dine out, explore food stops and share their experiences."
    );
  }
  return (
    "I can help explain FoodKindl features, navigation and community. " +
    "Try asking about Cook Together, Dine Out, Food Walk or sharing."
  );
}
function getKindliApiUrl() {
  const explicitUrl = import.meta.env.VITE_KINDLI_API_URL;
  if (explicitUrl) {
    return explicitUrl;
  }
  const backendUrl = import.meta.env.VITE_BACKEND_URL;
  if (backendUrl) {
    // Correct regular expression for removing trailing slashes.
    return `${backendUrl.replace(/\/+$/, "")}/api/kindli/chat/`;
  }
  return "/api/kindli/chat/";
}
export default function LandingPage() {
  const { user } = useAuth();
  const joinUrl = user ? "/connect-dashboard" : "/register";
  const loginUrl = "/login";
  const [homepageVideo, setHomepageVideo] = useState(null);
  const [learnShare, setLearnShare] = useState([]);
  const [learnLoading, setLearnLoading] = useState(true);
  const [learnError, setLearnError] = useState(false);
  const [failedVideoUrl, setFailedVideoUrl] = useState(null);

  const [kindliOpen, setKindliOpen] = useState(false);
  const [showKindliLauncher, setShowKindliLauncher] = useState(false);
  const [kindliInput, setKindliInput] = useState("");
  const [kindliThinking, setKindliThinking] = useState(false);
  const [kindliMessages, setKindliMessages] = useState([
    {
      id: "kindli-welcome",
      role: "assistant",
      text:
        "Hi! I'm Kindli 👋 Ask me about FoodKindl, Cook Together, " +
        "Dine Out, Food Walk, AI Kitchen or sharing food experiences.",
    },
  ]);
  const kindliChatRef = useRef(null);
  const kindliBusyRef = useRef(false);
  const kindliAbortRef = useRef(null);
  useEffect(() => {
    let mounted = true;
    const controllers = new Set();
    const backend = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "");
    const endpoints = [
      [import.meta.env.VITE_HOMEPAGE_VIDEO_API_URL || `${backend}/api/website/homepage-video/`, "homepage"],
      [import.meta.env.VITE_LEARN_SHARE_API_URL || `${backend}/api/website/learn-share/`, "learn"],
    ];
    let busy = false;
    async function loadMedia() {
      if (busy || document.hidden) return;
      busy = true;
      await Promise.all(endpoints.map(async ([url, kind]) => {
        const controller = new AbortController();
        controllers.add(controller);
        const timeout = window.setTimeout(() => controller.abort(), 20000);
        try {
          const response = await fetch(url, { signal: controller.signal, cache: "no-store", headers: { Accept: "application/json" } });
          if (!response.ok) throw new Error(`Media request failed: ${response.status}`);
          const data = await response.json();
          if (!mounted) return;
          if (kind === "homepage") setHomepageVideo(data.video || null);
          else {
            setLearnShare(Array.isArray(data.content) ? data.content : []);
            setLearnError(false);
          }
        } catch (error) {
          if (mounted && kind === "learn") setLearnError(true);
        } finally {
          window.clearTimeout(timeout);
          controllers.delete(controller);
          if (mounted && kind === "learn") setLearnLoading(false);
        }
      }));
      busy = false;
    }
    loadMedia();
    const interval = window.setInterval(loadMedia, 30000);
    window.addEventListener("focus", loadMedia);
    document.addEventListener("visibilitychange", loadMedia);
    return () => {
      mounted = false;
      window.clearInterval(interval);
      controllers.forEach(controller => controller.abort());
      window.removeEventListener("focus", loadMedia);
      document.removeEventListener("visibilitychange", loadMedia);
    };
  }, []);
  useEffect(() => {
    function syncPageVisibility() {
      document.documentElement.setAttribute(
        "data-page-hidden",
        document.hidden ? "true" : "false"
      );
    }
    syncPageVisibility();
    document.addEventListener("visibilitychange", syncPageVisibility);
    return () => {
      document.removeEventListener(
        "visibilitychange",
        syncPageVisibility
      );
      document.documentElement.removeAttribute("data-page-hidden");
    };
  }, []);
  useEffect(() => {
    const node = kindliChatRef.current;
    if (!kindliOpen || !node) {
      return;
    }
    node.scrollTop = node.scrollHeight;
  }, [kindliOpen, kindliMessages, kindliThinking]);
  useEffect(() => {
    return () => {
      kindliAbortRef.current?.abort();
    };
  }, []);
  async function askKindli(question) {
    const cleanQuestion = String(question || "").trim();
    if (!cleanQuestion || kindliBusyRef.current) {
      return;
    }
    kindliBusyRef.current = true;
    setKindliThinking(true);
    setKindliInput("");
    setKindliMessages((current) => [
      ...current,
      {
        id: `kindli-user-${Date.now()}`,
        role: "user",
        text: cleanQuestion,
      },
    ]);
    const controller = new AbortController();
    kindliAbortRef.current = controller;
    let timedOut = false;
    const timeoutHandle = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 20000);
    try {
      const response = await fetch(getKindliApiUrl(), {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          message: cleanQuestion,
          page: "landing",
          user: user
            ? {
                id: user.id,
                email: user.email,
                first_name: user.first_name,
              }
            : null,
          context: {
            product: "FoodKindl",
            assistant: "Kindli",
            known_features: [
              "Connect",
              "Food Invites",
              "Food Walk",
              "AI Kitchen",
              "Community",
              "Profiles",
              "Verification",
              "Safety",
              "Share",
            ],
          },
        }),
      });
      if (!response.ok) {
        throw new Error(`Kindli request failed: ${response.status}`);
      }
      const data = await response.json();
      const answer = data?.reply || data?.message || data?.answer;
      setKindliMessages((current) => [
        ...current,
        {
          id: `kindli-assistant-${Date.now()}`,
          role: "assistant",
          text:
            typeof answer === "string" && answer.trim()
              ? answer
              : getKindliFallbackReply(cleanQuestion),
        },
      ]);
    } catch (error) {
      // Do not update the UI after an unmount-triggered abort.
      if (error?.name === "AbortError" && !timedOut) {
        return;
      }
      setKindliMessages((current) => [
        ...current,
        {
          id: `kindli-fallback-${Date.now()}`,
          role: "assistant",
          text: getKindliFallbackReply(cleanQuestion),
        },
      ]);
    } finally {
      window.clearTimeout(timeoutHandle);
      kindliBusyRef.current = false;
      if (!controller.signal.aborted || timedOut) {
        setKindliThinking(false);
      }
      if (kindliAbortRef.current === controller) {
        kindliAbortRef.current = null;
      }
    }
  }
  function submitKindli(event) {
    event.preventDefault();
    askKindli(kindliInput);
  }
  return (
    <main className="fk-landing">
      <style>{SOCIAL_DINING_STYLES + INTERACTIVE_CARD_STYLES + LEARN_SHARE_STYLES + FOOD_WALK_VIDEO_STYLES}</style>
      {/* 1. MEET PEOPLE THROUGH FOOD */}
      <section className="fk-hero" id="connect">
        <div
          className="fk-hero-glow fk-hero-glow-one"
          aria-hidden="true"
        />
        <div
          className="fk-hero-glow fk-hero-glow-two"
          aria-hidden="true"
        />
        <div className="fk-hero-inner">
          <div className="fk-hero-copy">
            <div className="fk-status-pill">FOODKINDL CONNECT</div>
            <h1>
              Meet people
              <br />
              through food.
            </h1>
            <p className="fk-hero-description">
              Discover like-minded people nearby. Cook together,
              dine out and explore Food Walks.
            </p>
            <div className="fk-hero-actions">
              <Link className="fk-primary-button" to={joinUrl}>
                {user ? "Explore FoodKindl" : "Join FoodKindl"}
                <ArrowRight size={18} />
              </Link>
              <a
                className="fk-secondary-button"
                href="#social-dining"
              >
                <Play size={17} />
                See How It Works
              </a>
            </div>
            <div className="fk-hero-proof">
              <span>
                <Users size={18} />
                Real people
              </span>
              <span>
                <Utensils size={18} />
                Shared experiences
              </span>
              <span>
                <Heart size={18} />
                Connect over food
              </span>
            </div>
          </div>
          <div className="fk-experience-panel">

  <div className="fk-experience-panel-head">
    <h2>Two ways to connect through food</h2>
    <p>People. Places. Shared experiences.</p>
  </div>

      <div className="fk-experience-grid fk-two-experience-grid">

        {[
          {
            title: "Cook Together",
            subtitle: "Cook and share a meal",
            icon: ChefHat,
            image: "/images/landingpage-cooktogether.webp",
            kind: "connect",
            visual: "people",
            path: "/cook-together",
            action: "Cook Together",
            guestAction: "Log in to cook together",
          },
          {
            title: "Dine Out",
            subtitle: "Meet over a shared meal",
            icon: Utensils,
            image: "/images/dineout1.webp",
            kind: "dine",
            visual: "dine",
            path: "/dine-out",
            action: "Plan a Dine Out",
            guestAction: "Log in to dine out",
          },
        ].map(
          ({
            title,
            subtitle,
            icon: Icon,
            image,
            kind,
            visual,
            path,
            action,
            guestAction,
          }) => {
            const needsLogin = !user;

            return (
              <Link
                key={kind}
                to={loginUrl}
                state={{ from: path }}
                className={`fk-experience-card fk-experience-${kind} fk-interactive-card`}
              >
                <div className="fk-experience-title">
                  <span>
                    <Icon size={22} />
                  </span>

                  <div>
                    <h3>{title}</h3>
                    <p>{subtitle}</p>
                  </div>
                </div>

                <div
                  className={`fk-experience-visual fk-${visual}-visual`}
                >
                  <img
                    src={image}
                    alt={subtitle}
                    loading="eager"
                    decoding="async"
                  />
                </div>

                <div className="fk-card-action">
                  {needsLogin && <Lock size={17} />}

                  <span>
                    {needsLogin ? guestAction : action}
                  </span>

                  <ArrowRight size={18} />
                </div>
              </Link>
            );
          }
        )}
      </div>

      <div className="fk-experience-footer">
        <span>Shared interests</span>
        <i />
        <span>Shared tables</span>
        <i />
        <span>Brighter days</span>
        <Heart size={13} />
      </div>

    </div>
        </div>
      </section>
      {/* 2. SOCIAL DINING, SIMPLIFIED */}
      <section
        className="fk-social-image-section"
        id="social-dining"
        aria-label="Social Dining, Simplified"
      >
        <div className="fk-social-image-inner">
          {/* <img
            className="fk-social-image"
            src="public/images/social-dining-simplified.png"
            loading="lazy"
            decoding="async"
          /> */}
          {/* <Link className="fk-social-image-cta" to={joinUrl}>
            {user ? "Explore FoodKindl" : "Join FoodKindl"}
            <ArrowRight size={19} aria-hidden="true" />
          </Link> */}
        </div>
      </section>
      {/* 3. AI KITCHEN */}
      {/* 3. FOOD WALK & AI KITCHEN — GUEST ACCESS */}

<GuestExperiences
  foodWalkTo="/food-walk"
  aiKitchenTo="/ai-kitchen"
/>
<section
  className="fk-section fk-community-values"
  id="trust-safety"
>
  <div className="fk-values-heading">
    <h2>
      Good company, <span>thoughtful experiences.</span>
    </h2>
  </div>

  <div className="fk-values-item">
    <Users size={20} aria-hidden="true" />

    <h3>Host-led gatherings</h3>

    <p>
      Participate through host approval and clear
      gathering details.
    </p>
  </div>

  <div className="fk-values-item">
    <ShieldCheck size={20} aria-hidden="true" />

    <h3>Safety-conscious design</h3>

    <p>
      Account-based participation and women-only
      options for applicable gatherings.
    </p>
  </div>

  <div className="fk-values-item">
    <MessageCircle size={20} aria-hidden="true" />

    <h3>Food-first community</h3>

    <p>
      Food-related content standards and community
      reporting.
    </p>
  </div>
</section>

{/* FOODKINDL EDITORIAL */}

<section
  className="fk-section fk-learn-share-section fk-editorial-section"
  id="learn-create-share"
>
  <div className="fk-section-heading fk-editorial-heading">
    <h2>
      From FoodKindl <span>Editorial</span>
    </h2>

    <p>
      Stories, flavours and experiences that bring people together.
    </p>
  </div>

  

  <div className="fk-learn-share-grid fk-editorial-grid">

    {/* FIRST CARD — EXISTING IMAGE */}

    {[2].map((position) => {
      const item = learnShare.find(
        (entry) =>
          Number(entry.display_order) === position &&
          entry.content_type === "image"
      );

      return (
        <article
          className="fk-learn-share-card fk-editorial-card"
          key={position}
        >
          <div className="fk-editorial-media">
            {item?.image_url ? (
              <img
                src={item.image_url}
                alt={item.title || "Local Flavours"}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="fk-learn-share-placeholder">
                <Utensils size={28} />

                <span>
                  {learnLoading
                    ? "Loading..."
                    : learnError
                    ? "Temporarily unavailable"
                    : "Coming soon"}
                </span>
              </div>
            )}
          </div>

          <div className="fk-learn-share-copy">
            <h3>{item?.title || "Local Flavours"}</h3>

            {item?.description &&
              item.description.trim().toLowerCase() !==
                item.title?.trim().toLowerCase() && (
                <p>{item.description}</p>
              )}

            {item?.source_name &&
              item.source_name.trim().toLowerCase() !==
                "foodkindl editorial" && (
                <small>{item.source_name}</small>
              )}
          </div>
        </article>
      );
    })}

    {/* SECOND CARD — FOOD WALK VIDEO */}

    <article
      className="fk-learn-share-card fk-editorial-card"
      id="food-walk"
    >
      <div className="fk-editorial-media">
        <video
          key={
            homepageVideo?.video_url &&
            failedVideoUrl !== homepageVideo.video_url
              ? homepageVideo.video_url
              : "/videos/video_new.mp4"
          }
          src={
            homepageVideo?.video_url &&
            failedVideoUrl !== homepageVideo.video_url
              ? homepageVideo.video_url
              : "/videos/video_new.mp4"
          }
          poster={homepageVideo?.poster_url || undefined}
          controls
          playsInline
          preload="metadata"
          aria-label="Food Walk demonstration"
          onError={() => {
            if (
              homepageVideo?.video_url &&
              failedVideoUrl !== homepageVideo.video_url
            ) {
              setFailedVideoUrl(homepageVideo.video_url);
            }
          }}
        >
          Your browser does not support video playback.
        </video>
      </div>

      <div className="fk-learn-share-copy">
        <h3>Beyond the Table</h3>

        <p>
          Food is more than a meal. It is an opportunity
          to meet new people, build friendships and find
          a sense of belonging. FoodKindl aims to make
          meaningful human connections easier, one shared
          food experience at a time.
        </p>
      </div>
    </article>

  </div>
</section>

      {/* LEGACY VISUAL TRACK — RETAINED BUT HIDDEN */}
      <section
        className="fk-section fk-how-legacy"
        hidden
      >
        <div className="fk-section-heading">
          <span className="fk-section-kicker">
            FROM DISCOVERY TO THE TABLE
          </span>
          <h2>
            How FoodKindl <span>Connect Works</span>
          </h2>
        </div>
        <div className="fk-how-track">
          {HOW_STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <article
                className="fk-how-card"
                key={step.number}
              >
                <div className="fk-how-number">
                  {step.number}
                </div>
                <div className="fk-how-icon">
                  <Icon size={20} />
                </div>
                <div className="fk-how-mini-visual">
                  <div className="fk-mini-avatar">
                    {step.visual.name.slice(0, 1)}
                  </div>
                  <div>
                    <strong>{step.visual.name}</strong>
                    <small>{step.visual.detail}</small>
                  </div>
                  <span>{step.visual.tag}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                {index < HOW_STEPS.length - 1 && (
                  <div className="fk-how-connector">
                    <ArrowRight size={16} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
      

      {/* COMMUNITY VALUES */}



      {/* FINAL CTA */}
      {/* <section className="fk-final-cta">
        <div>
          <span>YOUR NEXT FOOD STORY CAN START NEARBY</span>
          <h2>
            Find people. Share food. Build real connections.
          </h2>
          <p>
            Discover a new way to meet people through food.
          </p>
        </div>
        <Link className="fk-primary-button" to={joinUrl}>
          {user ? "Explore FoodKindl" : "Join FoodKindl"}
          <ArrowRight size={18} />
        </Link>
      </section> */}



      {/* FOODKINDL FOOTER */}

<footer className="fk-footer fk-footer-custom">
  <div className="fk-footer-grid">

    {/* BRAND */}

    <div className="fk-footer-brand">
      <img
        src="/images/icon.webp"
        alt="FoodKindl"
        loading="lazy"
        decoding="async"
        width="64"
        height="64"
      />

      {/* <p>Where Food Connects People &amp; Planet</p> */}

      {/* <button
        type="button"
        className="fk-footer-kindli"
        onClick={() => {
          setShowKindliLauncher(true);
          setKindliOpen(true);
        }}
      >
        <MessageCircle size={18} />
        Ask Kindli
      </button> */}

      {/* <small className="fk-footer-kindli-description">
        Your FoodKindl assistant
      </small> */}
    </div>

    {/* EXPLORE */}

    <div>
      <h4>Explore FoodKindl</h4>

      <Link to="/food-walk">Food Walk</Link>

      <Link to="/ai-kitchen">AI Kitchen</Link>

      <Link
        to={loginUrl}
        state={{ from: "/cook-together" }}
      >
        Cook Together
      </Link>

      <Link
        to={loginUrl}
        state={{ from: "/dine-out" }}
      >
        Dine Out
      </Link>
    </div>

    {/* COMPANY */}

    <div>
      <h4>Company</h4>

      <Link to="/about">About FoodKindl</Link>

      <Link to="/contact">Contact Us</Link>

      <Link to="/contact">
        Partnership Enquiries
      </Link>

      <Link to="/contact">
        Investor Enquiries
      </Link>
    </div>

    {/* COMMUNITY AND SAFETY */}

    <div>
      <h4>Community &amp; Safety</h4>

      <Link to="/community-guidelines">
        Community Guidelines
      </Link>

      <Link to="/safety">
        Safety Centre
      </Link>
    </div>

    {/* LEGAL */}

    <div>
      <h4>Legal</h4>

      <Link to="/privacy">Privacy Policy</Link>

      <Link to="/terms">Terms of Use</Link>
    </div>

    {/* SOCIAL MEDIA */}

    <div className="fk-footer-social-column">
      <h4>Follow FoodKindl</h4>

      <a
        href="https://www.instagram.com/foodkindl"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Instagram size={16} />
        Instagram
      </a>

      <a
        href="https://facebook.com/KnightnKindlfoodkindl"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Facebook size={16} />
        Facebook
      </a>

      <a
        href="https://www.linkedin.com/company/foodkindl/"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Linkedin size={16} />
        LinkedIn
      </a>
    </div>

  </div>

  {/* COPYRIGHT */}

  <div className="fk-footer-bottom">
    <p>
      © {new Date().getFullYear()} KnightnKindle Pvt Ltd.
      All rights reserved.
    </p>

    <p>
      FoodKindl and its associated name, logo and visual
      identity are owned by KnightnKindle Pvt Ltd.
    </p>
  </div>
</footer>
<KindliAssistant />

</main>
);
}
