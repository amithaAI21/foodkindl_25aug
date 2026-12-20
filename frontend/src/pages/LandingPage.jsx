// import {
//   ArrowRight,
//   Bike,
//   Car,
//   Check,
//   ChefHat,
//   Facebook,
//   Footprints,
//   Heart,
//   Instagram,
//   Linkedin,
//   Lock,
//   MapPin,
//   MessageCircle,
//   Play,
//   Send,
//   ShieldCheck,
//   Sparkles,
//   Store,
//   UserCheck,
//   Users,
//   Utensils,
//   X,
// } from "lucide-react";
// import { useEffect, useRef, useState } from "react";
// import { Link } from "react-router-dom";
// import { useAuth } from "../context/AuthContext";
// import "../styles/landing_page_unique.css";
// import "../styles/landing_sections_unique.css";
// import GuestExperiences from "../pages/GuestExperiences";
// import "../styles/LandingPageAlignment.css";
// import "../styles/CommunityValues.css";
// import "../styles/FoodKindlFooter.css";
// import KindliAssistant from "../components/KindliAssistant";
// import CommunityExperiences from "../components/CommunityExperiences";

// /*
//   Social Dining styles are included below.
//   You do not need to import social_dining_image.css.
// */
// const PURPOSE_STYLES = `
// .fk-landing .fk-purpose-combined {
//   width: min(1440px, calc(100% - 48px));
//   margin: 32px auto;
//   padding: clamp(16px, 3vw, 36px);
//   box-sizing: border-box;
//   border-radius: 24px;
//   color: #fff5eb;

//   background:
//     linear-gradient(
//       90deg,
//       rgba(16,10,5,.86),
//       rgba(16,10,5,.74) 50%,
//       rgba(16,10,5,.88)
//     ),
//     url('/images/foodkindl-purpose-bg.webp')
//     center / cover no-repeat;

//   background-color: #17110d;
// }

// /* TWO COLUMN LAYOUT */

// .fk-landing .fk-purpose-panel {
//   display: grid !important;
//   grid-template-columns:
//     minmax(0, 1fr) minmax(0, 1fr) !important;
//   gap: 32px;
//   align-items: center;
//   width: 100%;
//   padding: clamp(20px, 3vw, 40px);
//   box-sizing: border-box;
//   border: 1px solid rgba(255,135,62,.55);
//   border-radius: 20px;
//   background: rgba(28,19,12,.16);
// }

// /* LEFT COLUMN */

// .fk-purpose-panel > div:first-child {
//   min-width: 0;
//   width: 100%;
// }

// .fk-purpose-panel h2 {
//   font-size: clamp(25px, 2.6vw, 40px);
//   line-height: 1.2;
//   margin: 12px 0 16px;
//   color: #fff5eb;
//   letter-spacing: -.5px;
// }

// .fk-purpose-panel h2 span,
// .fk-purpose-kicker {
//   color: #ff873e;
// }

// .fk-purpose-kicker {
//   font-size: 13px;
//   font-weight: 700;
//   letter-spacing: 1.5px;
// }

// .fk-purpose-panel p {
//   color: #f0e3d7;
//   line-height: 1.7;
//   margin: 0;
//   font-size: 15px;
// }

// .fk-purpose-panel p + p {
//   margin-top: 14px;
// }

// /* PURPOSE ICONS */

// .fk-purpose-icons {
//   display: grid;
//   grid-template-columns: repeat(3, minmax(0, 1fr));
//   margin-top: 28px;
//   text-align: center;
// }

// .fk-purpose-icons div {
//   display: flex;
//   flex-direction: column;
//   align-items: center;
//   gap: 12px;
//   padding: 10px;
//   font-size: 13px;
//   font-weight: 600;
// }

// .fk-purpose-icons div:not(:last-child) {
//   border-right: 1px solid #a56a43;
// }

// .fk-purpose-icons svg,
// .fk-unique-grid svg {
//   color: #ff9b50;
//   flex-shrink: 0;
// }

// /* RIGHT COLUMN */

// .fk-landing .fk-unique-side {
//   min-width: 0;
//   width: 100%;
//   padding-left: 32px;
//   box-sizing: border-box;
//   border-left: 1px solid rgba(255,135,62,.4);
// }

// .fk-unique-side h2 {
//   font-size: clamp(24px, 2.3vw, 34px);
// }

// .fk-unique-grid {
//   display: grid;
//   grid-template-columns: minmax(0, 1fr);
//   gap: 18px;
//   margin-top: 22px;
// }

// .fk-unique-grid article {
//   display: flex;
//   align-items: center;
//   gap: 14px;
//   min-width: 0;
// }

// .fk-unique-grid article > div:last-child {
//   flex: 1;
//   min-width: 0;
// }

// .fk-unique-icon {
//   display: grid;
//   place-items: center;
//   width: 52px;
//   height: 52px;
//   flex-shrink: 0;
//   border: 1px solid rgba(255,135,62,.5);
//   border-radius: 13px;
//   background: rgba(255,135,62,.07);
// }

// .fk-unique-grid h3 {
//   font-size: 17px;
//   margin: 0 0 4px;
//   color: #fff5eb;
// }

// .fk-unique-grid p {
//   font-size: 14px;
//   line-height: 1.55;
//   overflow-wrap: anywhere;
// }

// /* TABLET */

// @media (max-width: 1100px) {
//   .fk-landing .fk-purpose-panel {
//     gap: 20px;
//     padding: 24px;
//   }

//   .fk-landing .fk-unique-side {
//     padding-left: 20px;
//   }
// }

// /* MOBILE ONLY — STACK COLUMNS */

// @media (max-width: 768px) {
//   .fk-landing .fk-purpose-panel {
//     grid-template-columns: minmax(0, 1fr) !important;
//     gap: 24px;
//   }

//   .fk-landing .fk-unique-side {
//     padding-left: 0;
//     padding-top: 24px;
//     border-left: none;
//     border-top: 1px solid rgba(255,135,62,.4);
//   }
// }

// @media (max-width: 600px) {
//   .fk-landing .fk-purpose-combined {
//     width: calc(100% - 24px);
//     padding: 12px;
//   }

//   .fk-landing .fk-purpose-panel {
//     padding: 20px 14px;
//   }

//   .fk-purpose-icons div {
//     font-size: 11px;
//     padding: 6px;
//   }

//   .fk-unique-icon {
//     width: 42px;
//     height: 42px;
//   }

//   .fk-unique-grid h3 {
//     font-size: 15px;
//   }
// }
// `;

// const SOCIAL_DINING_STYLES = `
//   .fk-landing .fk-social-image-section {
//     width: 100%;
//     max-width: none;
//     margin: 0;
//     padding: clamp(24px, 4vw, 56px) clamp(12px, 3vw, 40px);
//     background: #100e0b;
//     box-sizing: border-box;
//   }
//   .fk-social-image-inner {
//     max-width: 1440px;
//     margin: 0 auto;
//     text-align: center;
//   }
//   .fk-social-image {
//     display: block;
//     width: 100%;
//     height: auto;
//     border-radius: 18px;
//   }
//   .fk-social-image-cta {
//     display: inline-flex;
//     align-items: center;
//     justify-content: center;
//     gap: 16px;
//     margin-top: 22px;
//     padding: 16px 32px;
//     min-height: 48px;
//     background: #ff6318;
//     color: #180e06;
//     font: 700 18px/1.3 Arial, sans-serif;
//     border-radius: 999px;
//     text-decoration: none;
//     box-sizing: border-box;
//   }
//   .fk-social-image-cta {
//     background: #ff853e;
//   }
//   .fk-social-image-cta {
//     outline: 3px solid #fff5e8;
//     outline-offset: 5px;
//   }
//   @media (max-width: 600px) {
//     .fk-landing .fk-social-image-section {
//       padding: 24px 12px;
//     }
//     .fk-social-image {
//       border-radius: 10px;
//     }
//     .fk-social-image-cta {
//       padding: 14px 26px;
//       font-size: 16px;
//     }
//   }
// `;

// const INTERACTIVE_CARD_STYLES = `
// .fk-landing .fk-interactive-card { display:flex; flex-direction:column; text-decoration:none; color:inherit; cursor:pointer; overflow:hidden; transition:transform .25s ease, border-color .25s ease, box-shadow .25s ease; }
// .fk-landing .fk-interactive-card:hover { transform:translateY(-5px); border-color:#ff781f; box-shadow:0 8px 25px #ff63182b; }
// .fk-landing .fk-experience-connect:hover { border-color:#70c94b; box-shadow:0 8px 25px #70c94b2b; }
// .fk-landing .fk-interactive-card:focus-visible { outline:3px solid #ff853e; outline-offset:4px; }
// .fk-landing .fk-interactive-card .fk-experience-visual { margin-bottom:12px; }
// .fk-landing .fk-interactive-card img { transition:transform .35s ease; }
// .fk-landing .fk-interactive-card:hover img { transform:scale(1.04); }
// .fk-landing .fk-card-action { display:flex; align-items:center; justify-content:center; gap:7px; min-height:44px; margin-top:auto; padding:10px 8px; border:1px solid #ff853e; border-radius:999px; color:#fff; font-size:13px; font-weight:600; text-align:center; box-sizing:border-box; }
// .fk-landing .fk-experience-connect .fk-card-action { border-color:#70c94b; }
// .fk-landing .fk-experience-walk .fk-card-action { background:#e95108; font-weight:700; }
// .fk-landing .fk-guest-access { display:flex; align-items:center; justify-content:center; gap:6px; margin:4px auto 10px; color:#a5e66b; font-size:12px; font-weight:600; }
// .fk-landing .fk-next-route { display:block; margin-top:8px; text-align:center; }
// @media(max-width:768px) { .fk-landing .fk-experience-grid { grid-template-columns:1fr; } .fk-landing .fk-card-action { min-height:48px; } }
// @media(prefers-reduced-motion:reduce) { .fk-landing .fk-interactive-card, .fk-landing .fk-interactive-card img { transition:none; } .fk-landing .fk-interactive-card:hover, .fk-landing .fk-interactive-card:hover img { transform:none; } }
// `;

// const LEARN_SHARE_STYLES = `
// .fk-landing .fk-learn-share-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;max-width:1200px;margin:24px auto 0;}
// .fk-landing .fk-learn-share-card {min-width:0;overflow:hidden;border:1px solid #68452d;border-radius:18px;background:#21170f;color:#fff;}
// .fk-landing .fk-learn-share-card video,.fk-landing .fk-learn-share-card img,.fk-landing .fk-learn-share-placeholder {display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#15110e;}
// .fk-landing .fk-learn-share-placeholder {display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#cbb9aa;}
// .fk-landing .fk-learn-share-copy {padding:16px;overflow-wrap:anywhere;}
// .fk-landing .fk-learn-share-copy h3 {margin:0 0 8px;}
// .fk-landing .fk-learn-share-copy small {color:#d0b9a7;}
// @media(max-width:768px){.fk-landing .fk-learn-share-grid {grid-template-columns:1fr;}}
// `;

// const FOOD_WALK_VIDEO_STYLES = `
// .fk-landing #food-walk .fk-foodwalk-demo-video {
//   display: block !important;
//   width: 100% !important;
//   max-width: 800px !important;
//   min-width: 0 !important;
//   height: auto !important;
//   max-height: none !important;
//   aspect-ratio: auto !important;
//   object-fit: contain !important;
//   object-position: center !important;
//   margin: 0 auto !important;
//   border-radius: 16px;
//   background: #000;
//   box-sizing: border-box;
// }
// `;

// const HOW_STEPS = [
//   { number: "01", image: "/images/how-discover.webp", icon: MapPin, title: "Discover", text: "Explore food experiences, local flavours and people who share your interests." },
//   { number: "02", image: "/images/how-connect.webp", icon: Users, title: "Connect", text: "Join or host a cooking or dining experience with like-minded people." },
//   { number: "03", image: "/images/how-experience-belong.webp", icon: Utensils, title: "Experience & Belong", text: "Share meals, exchange stories and build meaningful connections across generations." },
// ];

// const HOW_WORKS_STYLES = `
// .fk-landing .fk-new-how { width:min(1440px,calc(100% - 48px)); margin:48px auto; padding:clamp(24px,4vw,56px); box-sizing:border-box; border:1px solid #68452d; border-radius:24px; background:linear-gradient(135deg,#21160e,#110e0b); color:#fff5eb; scroll-margin-top:100px; }
// .fk-new-how header {text-align:center;max-width:780px;margin:0 auto 32px;}
// .fk-new-how h2,.fk-audience h2,.fk-closing h2 {font-size:clamp(28px,3vw,42px);line-height:1.2;margin:12px 0;color:#fff5eb;}
// .fk-new-how h2 span,.fk-audience h2 span {color:#ff873e;}
// .fk-new-how p,.fk-audience p,.fk-closing p {font-size:16px;line-height:1.7;color:#e0d1c4;margin:8px 0;}
// .fk-new-how-grid,.fk-audience-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;}
// .fk-new-how-card,.fk-audience-card {position:relative;padding:26px;border:1px solid #68452d;border-radius:18px;background:#21170f;min-width:0;}
// .fk-new-how-card h3,.fk-audience-card h3 {font-size:21px;color:#fff5eb;margin:16px 0 8px;}
// .fk-new-how-icon {display:grid;place-items:center;width:64px;height:64px;border-radius:18px;background:#392316;color:#ff9b50;border:1px solid #92532c;}
// .fk-new-how-number {position:absolute;right:24px;top:24px;color:#ff9b50;font-size:25px;font-weight:700;}
// .fk-new-how-note {text-align:center;margin-top:28px;}
// .fk-new-how-note a {color:#ffab70;text-decoration:underline;text-underline-offset:4px;}
// .fk-audience {width:min(1440px,calc(100% - 48px));margin:48px auto;text-align:center;}
// .fk-audience-grid {grid-template-columns:repeat(4,minmax(0,1fr));margin-top:24px;text-align:left;}
// .fk-audience-card svg {color:#ff9b50;}
// .fk-closing {width:min(1440px,calc(100% - 48px));margin:48px auto;padding:clamp(28px,5vw,64px);box-sizing:border-box;border-radius:24px;border:1px solid #68452d;text-align:center;background:linear-gradient(90deg,rgba(16,10,5,.88),rgba(16,10,5,.79)),url('/images/foodkindl-purpose-bg.webp') center/cover no-repeat;background-color:#21170f;}
// .fk-closing .fk-primary-button {display:inline-flex;margin-top:20px;}
// .fk-new-how:focus-visible {outline:2px solid #ff9b50;outline-offset:4px;}
// @media(max-width:900px){.fk-audience-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}
// @media(max-width:650px){.fk-landing .fk-new-how,.fk-audience,.fk-closing{width:calc(100% - 24px);margin:28px auto;}.fk-new-how-grid,.fk-audience-grid{grid-template-columns:1fr;}.fk-new-how-card,.fk-audience-card{padding:20px;}}

// /* Image-led How It Works cards */
// .fk-landing .fk-new-how-card {padding:0;overflow:hidden;display:flex;flex-direction:column;}
// .fk-landing .fk-new-how-media {width:100%;aspect-ratio:16/9;overflow:hidden;background:#21170f;}
// .fk-landing .fk-new-how-media img {display:block;width:100%;height:100%;object-fit:cover;transition:transform .3s ease;}
// .fk-landing .fk-new-how-card:hover .fk-new-how-media img {transform:scale(1.035);}
// .fk-landing .fk-new-how-copy {padding:20px;flex:1;}
// .fk-landing .fk-new-how-meta {display:flex;align-items:center;justify-content:space-between;gap:12px;}
// .fk-landing .fk-new-how-number {position:static;}
// .fk-landing .fk-new-how-icon {width:44px;height:44px;border-radius:12px;}
// @media(max-width:900px){.fk-landing .fk-new-how-grid{grid-template-columns:1fr;max-width:600px;margin-inline:auto;}}
// @media(prefers-reduced-motion:reduce){.fk-landing .fk-new-how-media img{transition:none;}.fk-landing .fk-new-how-card:hover .fk-new-how-media img{transform:none;}}
// `;

// const KINDLI_SUGGESTIONS = [
//   "What is FoodKindl?",
//   "How does Food Walk work?",
//   "What can AI Kitchen do?",
// ];
// function getKindliFallbackReply(question) {
//   const q = String(question || "").trim().toLowerCase();
//   if (q.includes("food walk")) {
//     return (
//       "Food Walk helps you discover food places around a location " +
//       "or along a route. It can be used for walks, bike rides and road trips."
//     );
//   }
//   if (q.includes("invite")) {
//     return (
//       "Food Invites help you plan Cook Together, Dine & Connect " +
//       "or Food Walk experiences with other members."
//     );
//   }
//   if (q.includes("ai kitchen") || q.includes("recipe")) {
//     return (
//       "AI Kitchen helps you explore recipe ideas based on " +
//       "your ingredients and food preferences."
//     );
//   }
//   if (
//     q.includes("verify") ||
//     q.includes("verification") ||
//     q.includes("government id") ||
//     q.includes("govt id")
//   ) {
//     return (
//       "Check your profile and the Safety Centre for the current " +
//       "verification requirements and how your information is handled."
//     );
//   }
//   if (q.includes("safe") || q.includes("safety")) {
//     return (
//       "Visit the Safety Centre to learn about participation controls, " +
//       "verification and the safeguards available for gatherings."
//     );
//   }
//   if (
//     q.includes("share") ||
//     q.includes("video") ||
//     q.includes("post")
//   ) {
//     return (
//       "You can share food photos, cooking videos, recipes " +
//       "and memories from your meals and meetups."
//     );
//   }
//   if (q.includes("connect") || q.includes("people")) {
//     return (
//       "FoodKindl helps you discover people with shared food interests, " +
//       "connect with them and make food plans together."
//     );
//   }
//   if (
//     q.includes("product") ||
//     q.includes("spice") ||
//     q.includes("buy")
//   ) {
//     return (
//       "Food-related products and commerce are future ideas. " +
//       "Explore the current features through the FoodKindl dashboard."
//     );
//   }
//   if (
//     q.includes("what is foodkindl") ||
//     q.includes("about foodkindl")
//   ) {
//     return (
//       "FoodKindl helps people connect through food: cook together, " +
//       "dine out, explore food stops and share their experiences."
//     );
//   }
//   return (
//     "I can help explain FoodKindl features, navigation and community. " +
//     "Try asking about Cook Together, Dine & Connect, Food Walk or sharing."
//   );
// }
// function getKindliApiUrl() {
//   const explicitUrl = import.meta.env.VITE_KINDLI_API_URL;
//   if (explicitUrl) {
//     return explicitUrl;
//   }
//   const backendUrl = import.meta.env.VITE_BACKEND_URL;
//   if (backendUrl) {
//     // Correct regular expression for removing trailing slashes.
//     return `${backendUrl.replace(/\/+$/, "")}/api/kindli/chat/`;
//   }
//   return "/api/kindli/chat/";
// }
// export default function LandingPage() {
//   const { user } = useAuth();
//   const joinUrl = user ? "/connect-dashboard" : "/register";
//   const loginUrl = "/login";
//   const [homepageVideo, setHomepageVideo] = useState(null);
//   const [learnShare, setLearnShare] = useState([]);
//   const [learnLoading, setLearnLoading] = useState(true);
//   const [learnError, setLearnError] = useState(false);
//   const [failedVideoUrl, setFailedVideoUrl] = useState(null);
//   const [failedImageUrl, setFailedImageUrl] = useState(null);
//   const [imageRetry, setImageRetry] = useState(0);

//   const [kindliOpen, setKindliOpen] = useState(false);
//   const [showKindliLauncher, setShowKindliLauncher] = useState(false);
//   const [kindliInput, setKindliInput] = useState("");
//   const [kindliThinking, setKindliThinking] = useState(false);
//   const [kindliMessages, setKindliMessages] = useState([
//     {
//       id: "kindli-welcome",
//       role: "assistant",
//       text:
//         "Hi! I'm Kindli 👋 Ask me about FoodKindl, Cook Together, " +
//         "Dine & Connect, Food Walk, AI Kitchen or sharing food experiences.",
//     },
//   ]);
//   const kindliChatRef = useRef(null);
//   const kindliBusyRef = useRef(false);
//   const kindliAbortRef = useRef(null);
//   useEffect(() => {
//     let mounted = true;
//     const controllers = new Set();
//     const backend = (import.meta.env.VITE_BACKEND_URL?.trim() ||
//       (import.meta.env.DEV ? "http://127.0.0.1:8000" : "https://foodkindl-25aug-uns4.onrender.com"))
//       .replace(/\/+$/, "").replace(/\/api$/i, "");
//     const endpoints = [
//       [import.meta.env.VITE_HOMEPAGE_VIDEO_API_URL || `${backend}/api/website/homepage-video/`, "homepage"],
//       [import.meta.env.VITE_LEARN_SHARE_API_URL || `${backend}/api/website/learn-share/`, "learn"],
//     ];
//     let busy = false;
//     async function loadMedia() {
//       if (busy || document.hidden) return;
//       busy = true;
//       await Promise.all(endpoints.map(async ([url, kind]) => {
//         const controller = new AbortController();
//         controllers.add(controller);
//         const timeout = window.setTimeout(() => controller.abort(), 60000);
//         try {
//           const response = await fetch(url, { signal: controller.signal, cache: "no-store", headers: { Accept: "application/json" } });
//           if (!response.ok) throw new Error(`Media request failed: ${response.status}`);
//           const data = await response.json();
//           if (!mounted) return;
//           if (kind === "homepage") setHomepageVideo(data.video || null);
//           else {
//             if (!Array.isArray(data.content)) throw new Error("Invalid editorial response");
//             setLearnShare(data.content);
//             setLearnError(false);
//           }
//         } catch (error) {
//           if (mounted && kind === "learn") setLearnError(true);
//           if (mounted) console.warn(`FoodKindl ${kind} media request failed`, error);
//         } finally {
//           window.clearTimeout(timeout);
//           controllers.delete(controller);
//           if (mounted && kind === "learn") setLearnLoading(false);
//         }
//       }));
//       busy = false;
//     }
//     loadMedia();
//     const interval = window.setInterval(loadMedia, 30000);
//     window.addEventListener("focus", loadMedia);
//     document.addEventListener("visibilitychange", loadMedia);
//     return () => {
//       mounted = false;
//       window.clearInterval(interval);
//       controllers.forEach(controller => controller.abort());
//       window.removeEventListener("focus", loadMedia);
//       document.removeEventListener("visibilitychange", loadMedia);
//     };
//   }, []);
//   useEffect(() => {
//     function syncPageVisibility() {
//       document.documentElement.setAttribute(
//         "data-page-hidden",
//         document.hidden ? "true" : "false"
//       );
//     }
//     syncPageVisibility();
//     document.addEventListener("visibilitychange", syncPageVisibility);
//     return () => {
//       document.removeEventListener(
//         "visibilitychange",
//         syncPageVisibility
//       );
//       document.documentElement.removeAttribute("data-page-hidden");
//     };
//   }, []);
//   useEffect(() => {
//     const node = kindliChatRef.current;
//     if (!kindliOpen || !node) {
//       return;
//     }
//     node.scrollTop = node.scrollHeight;
//   }, [kindliOpen, kindliMessages, kindliThinking]);
//   useEffect(() => {
//     return () => {
//       kindliAbortRef.current?.abort();
//     };
//   }, []);
//   async function askKindli(question) {
//     const cleanQuestion = String(question || "").trim();
//     if (!cleanQuestion || kindliBusyRef.current) {
//       return;
//     }
//     kindliBusyRef.current = true;
//     setKindliThinking(true);
//     setKindliInput("");
//     setKindliMessages((current) => [
//       ...current,
//       {
//         id: `kindli-user-${Date.now()}`,
//         role: "user",
//         text: cleanQuestion,
//       },
//     ]);
//     const controller = new AbortController();
//     kindliAbortRef.current = controller;
//     let timedOut = false;
//     const timeoutHandle = window.setTimeout(() => {
//       timedOut = true;
//       controller.abort();
//     }, 20000);
//     try {
//       const response = await fetch(getKindliApiUrl(), {
//         method: "POST",
//         signal: controller.signal,
//         headers: {
//           "Content-Type": "application/json",
//           Accept: "application/json",
//         },
//         body: JSON.stringify({
//           message: cleanQuestion,
//           page: "landing",
//           user: user
//             ? {
//                 id: user.id,
//                 email: user.email,
//                 first_name: user.first_name,
//               }
//             : null,
//           context: {
//             product: "FoodKindl",
//             assistant: "Kindli",
//             known_features: [
//               "Connect",
//               "Food Invites",
//               "Food Walk",
//               "AI Kitchen",
//               "Community",
//               "Profiles",
//               "Verification",
//               "Safety",
//               "Share",
//             ],
//           },
//         }),
//       });
//       if (!response.ok) {
//         throw new Error(`Kindli request failed: ${response.status}`);
//       }
//       const data = await response.json();
//       const answer = data?.reply || data?.message || data?.answer;
//       setKindliMessages((current) => [
//         ...current,
//         {
//           id: `kindli-assistant-${Date.now()}`,
//           role: "assistant",
//           text:
//             typeof answer === "string" && answer.trim()
//               ? answer
//               : getKindliFallbackReply(cleanQuestion),
//         },
//       ]);
//     } catch (error) {
//       // Do not update the UI after an unmount-triggered abort.
//       if (error?.name === "AbortError" && !timedOut) {
//         return;
//       }
//       setKindliMessages((current) => [
//         ...current,
//         {
//           id: `kindli-fallback-${Date.now()}`,
//           role: "assistant",
//           text: getKindliFallbackReply(cleanQuestion),
//         },
//       ]);
//     } finally {
//       window.clearTimeout(timeoutHandle);
//       kindliBusyRef.current = false;
//       if (!controller.signal.aborted || timedOut) {
//         setKindliThinking(false);
//       }
//       if (kindliAbortRef.current === controller) {
//         kindliAbortRef.current = null;
//       }
//     }
//   }
//   function submitKindli(event) {
//     event.preventDefault();
//     askKindli(kindliInput);
//   }
//   return (
//     <main className="fk-landing">
//       <style>{PURPOSE_STYLES + SOCIAL_DINING_STYLES + INTERACTIVE_CARD_STYLES + LEARN_SHARE_STYLES + FOOD_WALK_VIDEO_STYLES + HOW_WORKS_STYLES}</style>
//       {/* 1. MEET PEOPLE THROUGH FOOD */}
//       <section className="fk-hero" id="connect">
//         <div
//           className="fk-hero-glow fk-hero-glow-one"
//           aria-hidden="true"
//         />
//         <div
//           className="fk-hero-glow fk-hero-glow-two"
//           aria-hidden="true"
//         />
//         <div className="fk-hero-inner">
//           <div className="fk-hero-copy">
//             <div className="fk-status-pill">FOODKINDL CONNECT</div>
//             <h1>
//               Meet people
//               <br />
//               through food.
//             </h1>
//             <p className="fk-hero-description">
//               Discover like-minded people nearby. Cook together,
//               dine out and explore Food Walks.
//             </p>
//             <div className="fk-hero-actions">
//               <Link className="fk-primary-button" to={joinUrl}>
//                 {user ? "Explore FoodKindl" : "Join FoodKindl"}
//                 <ArrowRight size={18} />
//               </Link>
//               <a
//                 className="fk-secondary-button"
//                 href="#how-it-works"
//                 onClick={(event) => {
//                   const section = document.getElementById("how-it-works");
//                   if (!section) return;
//                   event.preventDefault();
//                   window.history.replaceState(window.history.state, "", "#how-it-works");
//                   section.focus({ preventScroll: true });
//                   section.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
//                 }}
//               >
//                 <Play size={17} />
//                 See How It Works
//               </a>
//             </div>
//             <div className="fk-hero-proof">
//               <span>
//                 <Users size={18} />
//                 Real people
//               </span>
//               <span>
//                 <Utensils size={18} />
//                 Shared experiences
//               </span>
//               <span>
//                 <Heart size={18} />
//                 Connect over food
//               </span>
//             </div>
//           </div>
//           <div className="fk-experience-panel">

//   <div className="fk-experience-panel-head">
//     <h2>Two ways to connect through food</h2>
//     <p>People. Places. Shared experiences.</p>
//   </div>

//       <div className="fk-experience-grid fk-two-experience-grid">

//         {[
//           {
//             title: "Cook Together",
//             subtitle: "Cook and share a meal",
//             icon: ChefHat,
//             image: "/images/landingpage-cooktogether.webp",
//             kind: "connect",
//             visual: "people",
//             path: "/cook-together",
//             action: "Cook Together",
//             guestAction: "Log in to cook together",
//           },
//           {
//             title: "Dine & Connect",
//             subtitle: "Meet over a shared meal",
//             icon: Utensils,
//             image: "/images/dineout1.webp",
//             kind: "dine",
//             visual: "dine",
//             path: "/dine-out",
//             action: "Plan a Dine & Connect",
//             guestAction: "Log in to dine out",
//           },
//         ].map(
//           ({
//             title,
//             subtitle,
//             icon: Icon,
//             image,
//             kind,
//             visual,
//             path,
//             action,
//             guestAction,
//           }) => {
//             const needsLogin = !user;

//             return (
//               <Link
//                 key={kind}
//                 to={user ? path : loginUrl}
//                 state={user ? undefined : { from: path }}
//                 className={`fk-experience-card fk-experience-${kind} fk-interactive-card`}
//               >
//                 <div className="fk-experience-title">
//                   <span>
//                     <Icon size={22} />
//                   </span>

//                   <div>
//                     <h3>{title}</h3>
//                     <p>{subtitle}</p>
//                   </div>
//                 </div>

//                 <div
//                   className={`fk-experience-visual fk-${visual}-visual`}
//                 >
//                   <img
//                     src={image}
//                     alt={subtitle}
//                     loading="eager"
//                     decoding="async"
//                   />
//                 </div>

//                 <div className="fk-card-action">
//                   {needsLogin && <Lock size={17} />}

//                   <span>
//                     {needsLogin ? guestAction : action}
//                   </span>

//                   <ArrowRight size={18} />
//                 </div>
//               </Link>
//             );
//           }
//         )}
//       </div>

//       <div className="fk-experience-footer">
//         <span>Shared interests</span>
//         <i />
//         <span>Shared tables</span>
//         <i />
//         <span>Brighter days</span>
//         <Heart size={13} />
//       </div>

//     </div>
//         </div>
//       </section>
//       {/* FOOD WALK & AI KITCHEN — GUEST ACCESS */}
//       <GuestExperiences foodWalkTo="/food-walk" aiKitchenTo="/ai-kitchen" />

//       <section className="fk-purpose-combined" id="our-purpose" aria-labelledby="fk-purpose-title">
//         <div className="fk-purpose-panel">
//           <div className="fk-purpose-side">
//             <span className="fk-purpose-kicker">OUR PURPOSE</span>
//             <h2 id="fk-purpose-title">Building a more connected world <span>through food.</span></h2>
//             <p>FoodKindl is a purpose-driven technology platform that transforms everyday food experiences into opportunities for meaningful human connection.</p>
//             <p>Through shared cooking, dining experiences, intelligent food discovery and AI-powered tools, we aim to reduce social isolation, connect generations and strengthen local food economies.</p>
//             <div className="fk-purpose-icons">
//               <div><Heart size={32} aria-hidden="true" />Meaningful connections</div>
//               <div><Users size={32} aria-hidden="true" />Connect generations</div>
//               <div><Store size={32} aria-hidden="true" />Empower local businesses</div>
//             </div>
//           </div>
//           <div className="fk-unique-side" id="trust-safety">
//             <span className="fk-purpose-kicker">WHY FOODKINDL IS UNIQUE</span>
//             <h2>Where food, technology and <span>human connection meet.</span></h2>
//             <div className="fk-unique-grid">
//               {[
//                 { icon: Utensils, title: "Beyond digital connections", text: "Turn online interactions into meaningful real-world experiences through shared cooking and dining." },
//                 { icon: Heart, title: "Built for every generation", text: "An inclusive food ecosystem where people of all ages can connect, discover, learn and share." },
//                 { icon: Sparkles, title: "Intelligent food experiences", text: "AI-powered recipe discovery, personalised food exploration and intelligent content filtering." },
//                 { icon: Store, title: "Empowering local food economies", text: "Connecting communities with independent cafés, restaurants and local food businesses." },
//               ].map(({ icon: Icon, title, text }) => (
//                 <article key={title}>
//                   <div className="fk-unique-icon"><Icon size={26} aria-hidden="true" /></div>
//                   <div><h3>{title}</h3><p>{text}</p></div>
//                 </article>
//               ))}
//             </div>
//           </div>
//         </div>
//       </section>

//       {/* HOW FOODKINDL WORKS */}
//       <section id="how-it-works" className="fk-new-how" tabIndex={-1} aria-labelledby="fk-how-title">
//         <header>
//           <span className="fk-purpose-kicker">HOW FOODKINDL WORKS</span>
//           <h2 id="fk-how-title">Good food. New connections. <span>Three simple steps.</span></h2>
//           <p>Your next meaningful connection starts here.</p>
//         </header>
//         <div className="fk-new-how-grid">
//           {HOW_STEPS.map(({ number, icon: Icon, title, text, image }) => (
//             <article className="fk-new-how-card" key={number}>
//               <div className="fk-new-how-media">
//                 <img src={image} alt="" loading="lazy" decoding="async" width={960} height={540} />
//               </div>
//               <div className="fk-new-how-copy">
//                 <div className="fk-new-how-meta">
//                   <div className="fk-new-how-icon"><Icon size={24} aria-hidden="true" /></div>
//                   <span className="fk-new-how-number">{number}</span>
//                 </div>
//                 <h3>{title}</h3><p>{text}</p>
//               </div>
//             </article>
//           ))}
//         </div>
//         <div className="fk-new-how-note">
//           <p>Just exploring? Try <Link to="/food-walk">Food Walk</Link> and <Link to="/ai-kitchen">AI Kitchen</Link> without signing up.</p>
//         </div>
//       </section>

//       <section className="fk-audience" aria-labelledby="fk-audience-title">
//         <span className="fk-purpose-kicker">A PLACE FOR EVERYONE</span>
//         <h2 id="fk-audience-title">Whatever your age, <span>there's a place at our table.</span></h2>
//         <div className="fk-audience-grid">
//           {[
//             { icon: Heart, title: "Older adults", text: "Find opportunities for companionship and share stories across generations." },
//             { icon: MapPin, title: "New to a city?", text: "Explore your neighbourhood and meet new people over food." },
//             { icon: Users, title: "Students & professionals", text: "Take a break from routine and connect with like-minded people." },
//             { icon: ChefHat, title: "Food enthusiasts", text: "Discover cuisines, exchange recipes and celebrate food culture." },
//           ].map(({ icon: Icon, title, text }) => (
//             <article className="fk-audience-card" key={title}><Icon size={32} aria-hidden="true" /><h3>{title}</h3><p>{text}</p></article>
//           ))}
//         </div>
//       </section>

// FOODKINDL EDITORIAL

// {/* <section
//   className="fk-section fk-learn-share-section fk-editorial-section"
//   id="learn-create-share"
// >
//   <div className="fk-section-heading fk-editorial-heading">
//     <h2>
//       From FoodKindl <span>Editorial</span>
//     </h2>

//     <p>
//       Stories, flavours and experiences that bring people together.
//     </p>
//   </div>

  

//   <div className="fk-learn-share-grid fk-editorial-grid">

//     {/* FIRST CARD — EXISTING IMAGE */}

//     {[2].map((position) => {
//       const item = learnShare.find(
//         (entry) =>
//           Number(entry.display_order) === position &&
//           entry.content_type === "image"
//       );

//       return (
//         <article
//           className="fk-learn-share-card fk-editorial-card"
//           key={position}
//         >
//           <div className="fk-editorial-media">
//             {item?.image_url && failedImageUrl !== item.image_url ? (
//               <img
//                 key={`${item.image_url}-${imageRetry}`}
//                 src={item.image_url}
//                 onError={() => setFailedImageUrl(item.image_url)}
//                 alt={item.title || "Local Flavours"}
//                 loading="lazy"
//                 decoding="async"
//               />
//             ) : (
//               <div className="fk-learn-share-placeholder">
//                 <Utensils size={28} />

//                 <span>
//                   {item?.image_url && failedImageUrl === item.image_url
//                     ? "Image temporarily unavailable"
//                     : learnLoading
//                     ? "Loading..."
//                     : learnError
//                     ? "Temporarily unavailable"
//                     : "Coming soon"}
//                 </span>
//                 {item?.image_url && failedImageUrl === item.image_url && (
//                   <button type="button" onClick={() => {
//                     setFailedImageUrl(null);
//                     setImageRetry((value) => value + 1);
//                   }}>Retry image</button>
//                 )}
//               </div>
//             )}
//           </div>

//           <div className="fk-learn-share-copy">
//             <h3>{item?.title || "Local Flavours"}</h3>

//             {item?.description &&
//               item.description.trim().toLowerCase() !==
//                 item.title?.trim().toLowerCase() && (
//                 <p>{item.description}</p>
//               )}

//             {item?.source_name &&
//               item.source_name.trim().toLowerCase() !==
//                 "foodkindl editorial" && (
//                 <small>{item.source_name}</small>
//               )}
//           </div>
//         </article>
//       );
//     })}

//     {/* SECOND CARD — FOOD WALK VIDEO */}

//     <article
//       className="fk-learn-share-card fk-editorial-card"
//       id="food-walk"
//     >
//       <div className="fk-editorial-media">
//         <video
//           key={
//             homepageVideo?.video_url &&
//             failedVideoUrl !== homepageVideo.video_url
//               ? homepageVideo.video_url
//               : "/videos/video_new.mp4"
//           }
//           src={
//             homepageVideo?.video_url &&
//             failedVideoUrl !== homepageVideo.video_url
//               ? homepageVideo.video_url
//               : "/videos/video_new.mp4"
//           }
//           poster={homepageVideo?.poster_url || undefined}
//           controls
//           playsInline
//           preload="metadata"
//           aria-label="Food Walk demonstration"
//           onError={() => {
//             if (
//               homepageVideo?.video_url &&
//               failedVideoUrl !== homepageVideo.video_url
//             ) {
//               setFailedVideoUrl(homepageVideo.video_url);
//             }
//           }}
//         >
//           Your browser does not support video playback.
//         </video>
//       </div>

//       <div className="fk-learn-share-copy">
//         <h3>Beyond the Table</h3>

//         <p>
//           Food is more than a meal. It is an opportunity
//           to meet new people, build friendships and find
//           a sense of belonging. FoodKindl aims to make
//           meaningful human connections easier, one shared
//           food experience at a time.
//         </p>
//       </div>
//     </article>

//   </div>
// </section> */}

// <CommunityExperiences />

//       <section className="fk-closing" aria-labelledby="fk-closing-title">
//         <span className="fk-purpose-kicker">DISCOVER. CONNECT. BELONG.</span>
//         <h2 id="fk-closing-title">Because no one should have to eat alone.</h2>
//         <p>Be part of a community that brings people closer through the simple joy of food.</p>
//         <Link className="fk-primary-button" to={joinUrl}>
//           {user ? "Explore FoodKindl" : "Join FoodKindl"} <ArrowRight size={18} />
//         </Link>
//       </section>

//       {/* FOODKINDL FOOTER */}

// <footer className="fk-footer fk-footer-custom">
//   <div className="fk-footer-grid">

//     {/* BRAND */}

//     <div className="fk-footer-brand">
//       <img
//         src="/images/icon.webp"
//         alt="FoodKindl"
//         loading="lazy"
//         decoding="async"
//         width="64"
//         height="64"
//       />

//       {/* <p>Where Food Connects People &amp; Planet</p> */}

//       {/* <button
//         type="button"
//         className="fk-footer-kindli"
//         onClick={() => {
//           setShowKindliLauncher(true);
//           setKindliOpen(true);
//         }}
//       >
//         <MessageCircle size={18} />
//         Ask Kindli
//       </button> */}

//       {/* <small className="fk-footer-kindli-description">
//         Your FoodKindl assistant
//       </small> */}
//     </div>

//     {/* EXPLORE */}

//     <div>
//       <h4>Explore FoodKindl</h4>

//       <Link to="/food-walk">Food Walk</Link>

//       <Link to="/ai-kitchen">AI Kitchen</Link>

//       <Link
//         to={user ? "/cook-together" : loginUrl}
//         state={user ? undefined : { from: "/cook-together" }}
//       >
//         Cook Together
//       </Link>

//       <Link
//         to={user ? "/dine-out" : loginUrl}
//         state={user ? undefined : { from: "/dine-out" }}
//       >
//         Dine & Connect
//       </Link>
//     </div>

//     {/* COMPANY */}

//     <div>
//       <h4>Company</h4>

//       <Link to="/about">About FoodKindl</Link>

//       <Link to="/contact">Contact Us</Link>

//       <a href="#our-purpose">Our Purpose</a>
//       <a href="#how-it-works">How It Works</a>
//       <a href="#learn-create-share">Editorial</a>
//       <Link to="/partners">For Partners</Link>
//       <Link to="/investors">For Investors</Link>
//     </div>

//     {/* COMMUNITY AND SAFETY */}

//     <div>
//       <h4>Community &amp; Safety</h4>

//       <Link to="/community-guidelines">
//         Community Guidelines
//       </Link>

//       <Link to="/safety">
//         Safety Centre
//       </Link>
//     </div>

//     {/* LEGAL */}

//     <div>
//       <h4>Legal</h4>

//       <Link to="/privacy">Privacy Policy</Link>

//       <Link to="/terms">Terms of Use</Link>
//     </div>

//     {/* SOCIAL MEDIA */}

//     <div className="fk-footer-social-column">
//       <h4>Follow FoodKindl</h4>

//       <a
//         href="https://www.instagram.com/foodkindl"
//         target="_blank"
//         rel="noopener noreferrer"
//       >
//         <Instagram size={16} />
//         Instagram
//       </a>

//       <a
//         href="https://facebook.com/KnightnKindlfoodkindl"
//         target="_blank"
//         rel="noopener noreferrer"
//       >
//         <Facebook size={16} />
//         Facebook
//       </a>

//       <a
//         href="https://www.linkedin.com/company/foodkindl/"
//         target="_blank"
//         rel="noopener noreferrer"
//       >
//         <Linkedin size={16} />
//         LinkedIn
//       </a>
//     </div>

//   </div>

//   {/* COPYRIGHT */}

//   <div className="fk-footer-bottom">
//     <p>
//       © {new Date().getFullYear()} KnightnKindle Pvt Ltd.
//       All rights reserved.
//     </p>

//     <p>
//       FoodKindl and its associated name, logo and visual
//       identity are owned by KnightnKindle Pvt Ltd.
//     </p>
//   </div>
// </footer>
// <KindliAssistant />

// </main>
// );
// }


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
  Store,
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
import CommunityExperiences from "../components/CommunityExperiences";

/*
  Social Dining styles are included below.
  You do not need to import social_dining_image.css.
*/
const PURPOSE_STYLES = `
.fk-landing .fk-purpose-combined {
  width: min(1440px, calc(100% - 48px));
  margin: 32px auto;
  padding: clamp(16px, 3vw, 36px);
  box-sizing: border-box;
  border-radius: 24px;
  color: #fff5eb;

  background:
    linear-gradient(
      90deg,
      rgba(16,10,5,.86),
      rgba(16,10,5,.74) 50%,
      rgba(16,10,5,.88)
    ),
    url('/images/foodkindl-purpose-bg.webp')
    center / cover no-repeat;

  background-color: #17110d;
}

/* TWO COLUMN LAYOUT */

.fk-landing .fk-purpose-panel {
  display: grid !important;
  grid-template-columns:
    minmax(0, 1fr) minmax(0, 1fr) !important;
  gap: 32px;
  align-items: center;
  width: 100%;
  padding: clamp(20px, 3vw, 40px);
  box-sizing: border-box;
  border: 1px solid rgba(255,135,62,.55);
  border-radius: 20px;
  background: rgba(28,19,12,.16);
}

/* LEFT COLUMN */

.fk-purpose-panel > div:first-child {
  min-width: 0;
  width: 100%;
}

.fk-purpose-panel h2 {
  font-size: clamp(25px, 2.6vw, 40px);
  line-height: 1.2;
  margin: 12px 0 16px;
  color: #fff5eb;
  letter-spacing: -.5px;
}

.fk-purpose-panel h2 span,
.fk-purpose-kicker {
  color: #ff873e;
}

.fk-purpose-kicker {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 1.5px;
}

.fk-purpose-panel p {
  color: #f0e3d7;
  line-height: 1.7;
  margin: 0;
  font-size: 15px;
}

.fk-purpose-panel p + p {
  margin-top: 14px;
}

/* PURPOSE ICONS */

.fk-purpose-icons {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 28px;
  text-align: center;
}

.fk-purpose-icons div {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 10px;
  font-size: 13px;
  font-weight: 600;
}

.fk-purpose-icons div:not(:last-child) {
  border-right: 1px solid #a56a43;
}

.fk-purpose-icons svg,
.fk-unique-grid svg {
  color: #ff9b50;
  flex-shrink: 0;
}

/* RIGHT COLUMN */

.fk-landing .fk-unique-side {
  min-width: 0;
  width: 100%;
  padding-left: 32px;
  box-sizing: border-box;
  border-left: 1px solid rgba(255,135,62,.4);
}

.fk-unique-side h2 {
  font-size: clamp(24px, 2.3vw, 34px);
}

.fk-unique-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  margin-top: 22px;
}

.fk-unique-grid article {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.fk-unique-grid article > div:last-child {
  flex: 1;
  min-width: 0;
}

.fk-unique-icon {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  border: 1px solid rgba(255,135,62,.5);
  border-radius: 13px;
  background: rgba(255,135,62,.07);
}

.fk-unique-grid h3 {
  font-size: 17px;
  margin: 0 0 4px;
  color: #fff5eb;
}

.fk-unique-grid p {
  font-size: 14px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

/* TABLET */

@media (max-width: 1100px) {
  .fk-landing .fk-purpose-panel {
    gap: 20px;
    padding: 24px;
  }

  .fk-landing .fk-unique-side {
    padding-left: 20px;
  }
}

/* MOBILE ONLY — STACK COLUMNS */

@media (max-width: 768px) {
  .fk-landing .fk-purpose-panel {
    grid-template-columns: minmax(0, 1fr) !important;
    gap: 24px;
  }

  .fk-landing .fk-unique-side {
    padding-left: 0;
    padding-top: 24px;
    border-left: none;
    border-top: 1px solid rgba(255,135,62,.4);
  }
}

@media (max-width: 600px) {
  .fk-landing .fk-purpose-combined {
    width: calc(100% - 24px);
    padding: 12px;
  }

  .fk-landing .fk-purpose-panel {
    padding: 20px 14px;
  }

  .fk-purpose-icons div {
    font-size: 11px;
    padding: 6px;
  }

  .fk-unique-icon {
    width: 42px;
    height: 42px;
  }

  .fk-unique-grid h3 {
    font-size: 15px;
  }
}
`;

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
  { number: "01", image: "/images/how-discover.webp", icon: MapPin, title: "Discover", text: "Explore food experiences, local flavours and people who share your interests." },
  { number: "02", image: "/images/how-connect.webp", icon: Users, title: "Connect", text: "Join or host a cooking or dining experience with like-minded people." },
  { number: "03", image: "/images/how-experience-belong.webp", icon: Utensils, title: "Experience & Belong", text: "Share meals, exchange stories and build meaningful connections across generations." },
];

const HOW_WORKS_STYLES = `
.fk-landing .fk-new-how { width:min(1440px,calc(100% - 48px)); margin:48px auto; padding:clamp(24px,4vw,56px); box-sizing:border-box; border:1px solid #68452d; border-radius:24px; background:linear-gradient(135deg,#21160e,#110e0b); color:#fff5eb; scroll-margin-top:100px; }
.fk-new-how header {text-align:center;max-width:780px;margin:0 auto 32px;}
.fk-new-how h2,.fk-audience h2,.fk-closing h2 {font-size:clamp(28px,3vw,42px);line-height:1.2;margin:12px 0;color:#fff5eb;}
.fk-new-how h2 span,.fk-audience h2 span {color:#ff873e;}
.fk-new-how p,.fk-audience p,.fk-closing p {font-size:16px;line-height:1.7;color:#e0d1c4;margin:8px 0;}
.fk-new-how-grid,.fk-audience-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;}
.fk-new-how-card,.fk-audience-card {position:relative;padding:26px;border:1px solid #68452d;border-radius:18px;background:#21170f;min-width:0;}
.fk-new-how-card h3,.fk-audience-card h3 {font-size:21px;color:#fff5eb;margin:16px 0 8px;}
.fk-new-how-icon {display:grid;place-items:center;width:64px;height:64px;border-radius:18px;background:#392316;color:#ff9b50;border:1px solid #92532c;}
.fk-new-how-number {position:absolute;right:24px;top:24px;color:#ff9b50;font-size:25px;font-weight:700;}
.fk-new-how-note {text-align:center;margin-top:28px;}
.fk-new-how-note a {color:#ffab70;text-decoration:underline;text-underline-offset:4px;}
.fk-audience {width:min(1440px,calc(100% - 48px));margin:48px auto;text-align:center;}
.fk-audience-grid {grid-template-columns:repeat(4,minmax(0,1fr));margin-top:24px;text-align:left;}
.fk-audience-card svg {color:#ff9b50;}
.fk-closing {width:min(1440px,calc(100% - 48px));margin:48px auto;padding:clamp(28px,5vw,64px);box-sizing:border-box;border-radius:24px;border:1px solid #68452d;text-align:center;background:linear-gradient(90deg,rgba(16,10,5,.88),rgba(16,10,5,.79)),url('/images/foodkindl-purpose-bg.webp') center/cover no-repeat;background-color:#21170f;}
.fk-closing .fk-primary-button {display:inline-flex;margin-top:20px;}
.fk-new-how:focus-visible {outline:2px solid #ff9b50;outline-offset:4px;}
@media(max-width:900px){.fk-audience-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media(max-width:650px){.fk-landing .fk-new-how,.fk-audience,.fk-closing{width:calc(100% - 24px);margin:28px auto;}.fk-new-how-grid,.fk-audience-grid{grid-template-columns:1fr;}.fk-new-how-card,.fk-audience-card{padding:20px;}}

/* Image-led How It Works cards */
.fk-landing .fk-new-how-card {padding:0;overflow:hidden;display:flex;flex-direction:column;}
.fk-landing .fk-new-how-media {width:100%;aspect-ratio:16/9;overflow:hidden;background:#21170f;}
.fk-landing .fk-new-how-media img {display:block;width:100%;height:100%;object-fit:cover;transition:transform .3s ease;}
.fk-landing .fk-new-how-card:hover .fk-new-how-media img {transform:scale(1.035);}
.fk-landing .fk-new-how-copy {padding:20px;flex:1;}
.fk-landing .fk-new-how-meta {display:flex;align-items:center;justify-content:space-between;gap:12px;}
.fk-landing .fk-new-how-number {position:static;}
.fk-landing .fk-new-how-icon {width:44px;height:44px;border-radius:12px;}
@media(max-width:900px){.fk-landing .fk-new-how-grid{grid-template-columns:1fr;max-width:600px;margin-inline:auto;}}
@media(prefers-reduced-motion:reduce){.fk-landing .fk-new-how-media img{transition:none;}.fk-landing .fk-new-how-card:hover .fk-new-how-media img{transform:none;}}
`;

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
      "Food Invites help you plan Cook Together, Dine & Connect " +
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
    "Try asking about Cook Together, Dine & Connect, Food Walk or sharing."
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
  const [failedImageUrl, setFailedImageUrl] = useState(null);
  const [imageRetry, setImageRetry] = useState(0);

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
        "Dine & Connect, Food Walk, AI Kitchen or sharing food experiences.",
    },
  ]);
  const kindliChatRef = useRef(null);
  const kindliBusyRef = useRef(false);
  const kindliAbortRef = useRef(null);
  useEffect(() => {
    let mounted = true;
    const controllers = new Set();
    const backend = (import.meta.env.VITE_BACKEND_URL?.trim() ||
      (import.meta.env.DEV ? "http://127.0.0.1:8000" : "https://foodkindl-25aug-uns4.onrender.com"))
      .replace(/\/+$/, "").replace(/\/api$/i, "");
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
        const timeout = window.setTimeout(() => controller.abort(), 60000);
        try {
          const response = await fetch(url, { signal: controller.signal, cache: "no-store", headers: { Accept: "application/json" } });
          if (!response.ok) throw new Error(`Media request failed: ${response.status}`);
          const data = await response.json();
          if (!mounted) return;
          if (kind === "homepage") setHomepageVideo(data.video || null);
          else {
            if (!Array.isArray(data.content)) throw new Error("Invalid editorial response");
            setLearnShare(data.content);
            setLearnError(false);
          }
        } catch (error) {
          if (mounted && kind === "learn") setLearnError(true);
          if (mounted) console.warn(`FoodKindl ${kind} media request failed`, error);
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
      <style>{PURPOSE_STYLES + SOCIAL_DINING_STYLES + INTERACTIVE_CARD_STYLES + LEARN_SHARE_STYLES + FOOD_WALK_VIDEO_STYLES + HOW_WORKS_STYLES}</style>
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
                href="#how-it-works"
                onClick={(event) => {
                  const section = document.getElementById("how-it-works");
                  if (!section) return;
                  event.preventDefault();
                  window.history.replaceState(window.history.state, "", "#how-it-works");
                  section.focus({ preventScroll: true });
                  section.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
                }}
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
            title: "Dine & Connect",
            subtitle: "Meet over a shared meal",
            icon: Utensils,
            image: "/images/dineout1.webp",
            kind: "dine",
            visual: "dine",
            path: "/dine-out",
            action: "Plan a Dine & Connect",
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
                to={user ? path : loginUrl}
                state={user ? undefined : { from: path }}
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
      {/* FOOD WALK & AI KITCHEN — GUEST ACCESS */}
      <GuestExperiences foodWalkTo="/food-walk" aiKitchenTo="/ai-kitchen" />

      <section className="fk-purpose-combined" id="our-purpose" aria-labelledby="fk-purpose-title">
        <div className="fk-purpose-panel">
          <div className="fk-purpose-side">
            <span className="fk-purpose-kicker">OUR PURPOSE</span>
            <h2 id="fk-purpose-title">Building a more connected world <span>through food.</span></h2>
            <p>FoodKindl is a purpose-driven technology platform that transforms everyday food experiences into opportunities for meaningful human connection.</p>
            <p>Through shared cooking, dining experiences, intelligent food discovery and AI-powered tools, we aim to reduce social isolation, connect generations and strengthen local food economies.</p>
            <div className="fk-purpose-icons">
              <div><Heart size={32} aria-hidden="true" />Meaningful connections</div>
              <div><Users size={32} aria-hidden="true" />Connect generations</div>
              <div><Store size={32} aria-hidden="true" />Empower local businesses</div>
            </div>
          </div>
          <div className="fk-unique-side" id="trust-safety">
            <span className="fk-purpose-kicker">WHY FOODKINDL IS UNIQUE</span>
            <h2>Where food, technology and <span>human connection meet.</span></h2>
            <div className="fk-unique-grid">
              {[
                { icon: Utensils, title: "Beyond digital connections", text: "Turn online interactions into meaningful real-world experiences through shared cooking and dining." },
                { icon: Heart, title: "Built for every generation", text: "An inclusive food ecosystem where people of all ages can connect, discover, learn and share." },
                { icon: Sparkles, title: "Intelligent food experiences", text: "AI-powered recipe discovery, personalised food exploration and intelligent content filtering." },
                { icon: Store, title: "Empowering local food economies", text: "Connecting communities with independent cafés, restaurants and local food businesses." },
              ].map(({ icon: Icon, title, text }) => (
                <article key={title}>
                  <div className="fk-unique-icon"><Icon size={26} aria-hidden="true" /></div>
                  <div><h3>{title}</h3><p>{text}</p></div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HOW FOODKINDL WORKS */}
      <section id="how-it-works" className="fk-new-how" tabIndex={-1} aria-labelledby="fk-how-title">
        <header>
          <span className="fk-purpose-kicker">HOW FOODKINDL WORKS</span>
          <h2 id="fk-how-title">Good food. New connections. <span>Three simple steps.</span></h2>
          <p>Your next meaningful connection starts here.</p>
        </header>
        <div className="fk-new-how-grid">
          {HOW_STEPS.map(({ number, icon: Icon, title, text, image }) => (
            <article className="fk-new-how-card" key={number}>
              <div className="fk-new-how-media">
                <img src={image} alt="" loading="lazy" decoding="async" width={960} height={540} />
              </div>
              <div className="fk-new-how-copy">
                <div className="fk-new-how-meta">
                  <div className="fk-new-how-icon"><Icon size={24} aria-hidden="true" /></div>
                  <span className="fk-new-how-number">{number}</span>
                </div>
                <h3>{title}</h3><p>{text}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="fk-new-how-note">
          <p>Just exploring? Try <Link to="/food-walk">Food Walk</Link> and <Link to="/ai-kitchen">AI Kitchen</Link> without signing up.</p>
        </div>
      </section>

      <section className="fk-audience" aria-labelledby="fk-audience-title">
        <span className="fk-purpose-kicker">A PLACE FOR EVERYONE</span>
        <h2 id="fk-audience-title">Whatever your age, <span>there's a place at our table.</span></h2>
        <div className="fk-audience-grid">
          {[
            { icon: Heart, title: "Older adults", text: "Find opportunities for companionship and share stories across generations." },
            { icon: MapPin, title: "New to a city?", text: "Explore your neighbourhood and meet new people over food." },
            { icon: Users, title: "Students & professionals", text: "Take a break from routine and connect with like-minded people." },
            { icon: ChefHat, title: "Food enthusiasts", text: "Discover cuisines, exchange recipes and celebrate food culture." },
          ].map(({ icon: Icon, title, text }) => (
            <article className="fk-audience-card" key={title}><Icon size={32} aria-hidden="true" /><h3>{title}</h3><p>{text}</p></article>
          ))}
        </div>
      </section> 

<CommunityExperiences />

      <section className="fk-closing" aria-labelledby="fk-closing-title">
        <span className="fk-purpose-kicker">DISCOVER. CONNECT. BELONG.</span>
        <h2 id="fk-closing-title">Because no one should have to eat alone.</h2>
        <p>Be part of a community that brings people closer through the simple joy of food.</p>
        <Link className="fk-primary-button" to={joinUrl}>
          {user ? "Explore FoodKindl" : "Join FoodKindl"} <ArrowRight size={18} />
        </Link>
      </section>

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
        to={user ? "/cook-together" : loginUrl}
        state={user ? undefined : { from: "/cook-together" }}
      >
        Cook Together
      </Link>

      <Link
        to={user ? "/dine-out" : loginUrl}
        state={user ? undefined : { from: "/dine-out" }}
      >
        Dine & Connect
      </Link>
    </div>

    {/* COMPANY */}

    <div>
      <h4>Company</h4>

      <Link to="/about">About FoodKindl</Link>

      <Link to="/contact">Contact Us</Link>

      <a href="#our-purpose">Our Purpose</a>
      <a href="#how-it-works">How It Works</a>
      <Link to="/partners">For Partners</Link>
      <Link to="/investors">For Investors</Link>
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
