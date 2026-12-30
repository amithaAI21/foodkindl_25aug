import {
  ArrowRight,
  ChefHat,
  ExternalLink,
  Heart,
  Lock,
  MapPin,
  Play,
  Sparkles,
  Store,
  Users,
  Utensils,
} from "lucide-react";

import { useEffect } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import "../styles/landing_page_unique.css";
import "../styles/landing_sections_unique.css";
import "../styles/LandingPageAlignment.css";
import "../styles/CommunityValues.css";
import "../styles/FoodKindlFooter.css";

import GuestExperiences from "./GuestExperiences";
import KindliAssistant from "../components/KindliAssistant";
import CommunityExperiences from "../components/CommunityExperiences";
// import TrustStrip from "../components/TrustStrip";

import dineOutImage from "../assets/dineout1.webp";
import discoverImage from "../assets/how-discover.webp";
import connectImage from "../assets/how-connect.webp";
import experienceImage from "../assets/how-experience-belong.webp";
/* ============================================================
   MAIN EXPERIENCES
============================================================ */

const EXPERIENCES = [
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
    image: dineOutImage,
    kind: "dine",
    visual: "dine",
    path: "/dine-out",
    action: "Plan a Dine & Connect",
    guestAction: "Log in to dine out",
  },
];


/* ============================================================
   HOW FOODKINDL WORKS
============================================================ */


const HOW_STEPS = [
  {
    number: "01",
    image: discoverImage,
    icon: MapPin,
    title: "Discover",
    text: "Explore food experiences, local flavours and people who share your interests.",
  },
  {
    number: "02",
    image: connectImage,
    icon: Users,
    title: "Connect",
    text: "Join or host a cooking or dining experience with like-minded people.",
  },
  {
    number: "03",
    image: experienceImage,
    icon: Utensils,
    title: "Experience & Belong",
    text: "Share meals, exchange stories and build meaningful connections across generations.",
  },
];



/* ============================================================
   SOCIAL MEDIA
============================================================ */

const SOCIAL_LINKS = [
  {
    name: "Instagram",
    url: "https://www.instagram.com/foodkindl/",
  },

  {
    name: "Facebook",
    url: "https://facebook.com/KnightnKindlfoodkindl",
  },

  {
    name: "LinkedIn",
    url: "https://www.linkedin.com/company/foodkindl/",
  },
];


/* ============================================================
   ADDITIONAL LANDING PAGE STYLES
============================================================ */

const LANDING_STYLES = `

/* ============================================================
   INTERACTIVE EXPERIENCE CARDS
============================================================ */

.fk-landing .fk-interactive-card {
  display: flex;
  flex-direction: column;
  text-decoration: none;
  color: inherit;
  cursor: pointer;
  overflow: hidden;

  transition:
    transform .25s ease,
    border-color .25s ease,
    box-shadow .25s ease;
}

.fk-landing .fk-interactive-card:hover {
  transform: translateY(-5px);
  border-color: #ff781f;
  box-shadow: 0 8px 25px #ff63182b;
}

.fk-landing .fk-experience-connect:hover {
  border-color: #70c94b;
  box-shadow: 0 8px 25px #70c94b2b;
}

.fk-landing .fk-interactive-card:focus-visible {
  outline: 3px solid #ff853e;
  outline-offset: 4px;
}

.fk-landing .fk-interactive-card .fk-experience-visual {
  margin-bottom: 12px;
  overflow: hidden;
}

.fk-landing .fk-interactive-card img {
  transition: transform .35s ease;
}

.fk-landing .fk-interactive-card:hover img {
  transform: scale(1.04);
}

.fk-landing .fk-card-action {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;

  min-height: 44px;
  margin-top: auto;
  padding: 10px 8px;

  border: 1px solid #ff853e;
  border-radius: 999px;

  color: #fff;
  font-size: 13px;
  font-weight: 600;
  text-align: center;
  box-sizing: border-box;
}

.fk-landing .fk-experience-connect .fk-card-action {
  border-color: #70c94b;
}


/* ============================================================
   HOW FOODKINDL WORKS
============================================================ */

.fk-landing .fk-new-how {
  width: min(1440px, calc(100% - 48px));

  margin: 32px auto;
  padding: clamp(20px, 3vw, 40px);

  box-sizing: border-box;
  border: 1px solid #68452d;
  border-radius: 24px;

  background: linear-gradient(
    135deg,
    #21160e,
    #110e0b
  );

  color: #fff5eb;
  scroll-margin-top: 100px;
}

.fk-landing .fk-new-how header {
  text-align: center;
  max-width: 1000px;
  margin: 0 auto 24px;
}

.fk-landing .fk-purpose-kicker {
  color: #ff873e;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 1.5px;
}

.fk-landing .fk-new-how h2 {
  font-size: clamp(26px, 3vw, 42px);
  line-height: 1.2;
  margin: 12px 0;
  color: #fff5eb;
}

.fk-landing .fk-new-how h2 span {
  color: #ff873e;
}

.fk-landing .fk-new-how p {
  font-size: 16px;
  line-height: 1.65;
  color: #e0d1c4;
  margin: 8px 0;
}

.fk-landing .fk-new-how-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.fk-landing .fk-new-how-card {
  position: relative;
  padding: 0;
  overflow: hidden;

  display: flex;
  flex-direction: column;

  border: 1px solid #68452d;
  border-radius: 18px;

  background: #21170f;
  min-width: 0;
}

.fk-landing .fk-new-how-card h3 {
  font-size: 21px;
  color: #fff5eb;
  margin: 14px 0 8px;
}

.fk-landing .fk-new-how-media {
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #21170f;
}

.fk-landing .fk-new-how-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform .3s ease;
}

.fk-landing .fk-new-how-card:hover .fk-new-how-media img {
  transform: scale(1.035);
}

.fk-landing .fk-new-how-copy {
  padding: 20px;
  flex: 1;
}

.fk-landing .fk-new-how-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.fk-landing .fk-new-how-icon {
  display: grid;
  place-items: center;

  width: 44px;
  height: 44px;

  border-radius: 12px;
  background: #392316;
  color: #ff9b50;
  border: 1px solid #92532c;
}

.fk-landing .fk-new-how-number {
  position: static;
  color: #ff9b50;
  font-size: 25px;
  font-weight: 700;
}

.fk-landing .fk-new-how:focus-visible {
  outline: 2px solid #ff9b50;
  outline-offset: 4px;
}


/* ============================================================
   COMPACT FINAL CTA
============================================================ */

.fk-landing .fk-join-row {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;

  gap: 16px 32px;

  width: min(1440px, 94%);

  margin: 24px auto;
  padding: 24px;

  box-sizing: border-box;
  text-align: center;

  background: linear-gradient(
    110deg,
    #29190f,
    #160e09
  );

  border: 1px solid #68452d;
  border-radius: 18px;
}

.fk-landing .fk-join-row h2 {
  font-family: Georgia, serif;
  font-size: clamp(22px, 2.1vw, 32px);
  font-weight: 700;
  line-height: 1.25;
  margin: 0;
  color: #fff5eb;
}

.fk-landing .fk-join-row h2 span {
  color: #ff873e;
}

.fk-landing .fk-join-row .fk-primary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0;
}


/* ============================================================
   TABLET
============================================================ */

@media (max-width: 900px) {

  .fk-landing .fk-new-how-grid {
    grid-template-columns: 1fr;
    max-width: 600px;
    margin-inline: auto;
  }

}


/* ============================================================
   MOBILE
============================================================ */

@media (max-width: 768px) {

  .fk-landing {
    padding-bottom: 80px;
  }

  .fk-landing .fk-experience-grid {
    grid-template-columns: 1fr;
  }

  .fk-landing .fk-card-action {
    min-height: 48px;
  }

  .fk-landing .fk-new-how {
    width: calc(100% - 28px);
    margin: 24px auto;
    padding: 16px;
    border-radius: 18px;
  }

  .fk-landing .fk-new-how header {
    margin-bottom: 20px;
  }

  .fk-landing .fk-new-how-copy {
    padding: 16px;
  }

  .fk-landing .fk-new-how p {
    font-size: 14px;
  }

  .fk-landing .fk-new-how-card h3 {
    font-size: 19px;
  }

  .fk-landing .fk-join-row {
    flex-direction: column;
    width: calc(100% - 28px);
    padding: 24px 16px;
    margin: 20px auto;
  }

  .fk-landing .fk-join-row h2 {
    font-size: 24px;
  }

}



/* ============================================================
   OUR VISION + WHY FOODKINDL IS UNIQUE
============================================================ */

.fk-landing .fk-landing-vision {
  width: min(1440px, calc(100% - 48px));
  margin: 32px auto;
  padding: clamp(14px, 2vw, 28px);
  box-sizing: border-box;
  background: linear-gradient(135deg, #1b140e, #100d0a);
  border-radius: 24px;
  scroll-margin-top: 100px;
}

.fk-landing .fk-vision-inner {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: clamp(24px, 3vw, 38px);
  padding: clamp(24px, 3.2vw, 40px);
  background: #15110d;
  border: 1px solid #825032;
  border-radius: 18px;
}

.fk-landing .fk-vision-purpose,
.fk-landing .fk-vision-difference {
  min-width: 0;
}

.fk-landing .fk-vision-purpose {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.fk-landing .fk-vision-kicker {
  margin: 0 0 12px;
  color: #ff9b59;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 1.25px;
  line-height: 1.4;
}

.fk-landing .fk-vision-inner h2 {
  margin: 0 0 16px;
  color: #fff5eb;
  font-family: inherit;
  font-size: clamp(25px, 2.65vw, 39px);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.035em;
}

.fk-landing .fk-vision-inner h2 span {
  color: #ff8a45;
}

.fk-landing .fk-vision-purpose > p:not(.fk-vision-kicker) {
  margin: 0 0 13px;
  color: #dfd1c3;
  font-size: clamp(14px, 1.15vw, 16px);
  line-height: 1.65;
}

.fk-landing .fk-vision-values {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  list-style: none;
  padding: 0;
  margin: 18px 0 0;
}

.fk-landing .fk-vision-values li {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  text-align: center;
  gap: 10px;
  padding: 8px;
  color: #f8ebdc;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  min-width: 0;
  overflow-wrap: anywhere;
}

.fk-landing .fk-vision-values li + li {
  border-left: 1px solid #62412d;
}

.fk-landing .fk-vision-values svg {
  color: #ffa05b;
  flex-shrink: 0;
}

.fk-landing .fk-vision-difference {
  border-left: 1px solid #62412d;
  padding-left: clamp(24px, 2.7vw, 36px);
}

.fk-landing .fk-vision-difference h2 {
  font-size: clamp(24px, 2.2vw, 33px);
}

.fk-landing .fk-vision-features {
  display: grid;
  gap: 15px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.fk-landing .fk-vision-features li {
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.fk-landing .fk-vision-feature-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  box-sizing: border-box;
  border: 1px solid #965d38;
  border-radius: 12px;
  color: #ffa05b;
  background: #2e1d13;
}

.fk-landing .fk-vision-features h3 {
  color: #fff5eb;
  margin: 0 0 4px;
  font-family: inherit;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.35;
}

.fk-landing .fk-vision-features p {
  color: #dfd1c3;
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
}

@media (max-width: 880px) {
  .fk-landing .fk-vision-inner {
    grid-template-columns: minmax(0, 1fr);
    gap: 26px;
  }

  .fk-landing .fk-vision-difference {
    border-left: 0;
    border-top: 1px solid #62412d;
    padding-left: 0;
    padding-top: 26px;
  }
}

@media (max-width: 480px) {
  .fk-landing .fk-landing-vision {
    width: calc(100% - 28px);
    margin: 24px auto;
    padding: 10px;
    border-radius: 18px;
  }

  .fk-landing .fk-vision-inner {
    padding: 18px;
    gap: 22px;
    border-radius: 14px;
  }

  .fk-landing .fk-vision-values li {
    font-size: 11px;
    padding: 5px;
  }

  .fk-landing .fk-vision-features li {
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 10px;
  }

  .fk-landing .fk-vision-feature-icon {
    width: 40px;
    height: 40px;
  }
}

/* ============================================================
   ACCESSIBILITY
============================================================ */

@media (prefers-reduced-motion: reduce) {

  .fk-landing .fk-interactive-card,
  .fk-landing .fk-interactive-card img,
  .fk-landing .fk-new-how-media img {
    transition: none;
  }

  .fk-landing .fk-interactive-card:hover,
  .fk-landing .fk-interactive-card:hover img,
  .fk-landing .fk-new-how-card:hover .fk-new-how-media img {
    transform: none;
  }

}

`;


/* ============================================================
   LANDING PAGE
============================================================ */

export default function LandingPage() {
  const { user } = useAuth();

  const joinUrl = user
    ? "/connect-dashboard"
    : "/register";

  const loginUrl = "/login";


  /* ==========================================================
     PAGE VISIBILITY
  ========================================================== */

  useEffect(() => {
    function syncPageVisibility() {
      document.documentElement.setAttribute(
        "data-page-hidden",
        document.hidden ? "true" : "false"
      );
    }

    syncPageVisibility();

    document.addEventListener(
      "visibilitychange",
      syncPageVisibility
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        syncPageVisibility
      );

      document.documentElement.removeAttribute(
        "data-page-hidden"
      );
    };
  }, []);


  /* ==========================================================
     SCROLL TO HOW IT WORKS
  ========================================================== */

  function scrollToHowItWorks(event) {
    const section =
      document.getElementById("how-it-works");

    if (!section) return;

    event.preventDefault();

    window.history.replaceState(
      window.history.state,
      "",
      "#how-it-works"
    );

    section.focus({
      preventScroll: true,
    });

    section.scrollIntoView({
      behavior: window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
        ? "instant"
        : "smooth",

      block: "start",
    });
  }


  return (
    <main className="fk-landing" id="main">

      <style>{LANDING_STYLES}</style>


      {/* =====================================================
          1. HERO SECTION
      ====================================================== */}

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


          {/* LEFT SIDE */}

          <div className="fk-hero-copy">

            <div className="fk-status-pill">
              FOODKINDL CONNECT
            </div>

            <h1>
              Meet people
              <br />
              through food.
            </h1>

            <p className="fk-hero-description">
              Discover like-minded people nearby.
              Cook together, dine out and explore
              Food Walks.
            </p>


            {/* HERO BUTTONS */}

            <div className="fk-hero-actions">

              <Link
                className="fk-primary-button"
                to={joinUrl}
              >
                {user
                  ? "Explore FoodKindl"
                  : "Join FoodKindl"}

                <ArrowRight
                  size={18}
                  aria-hidden="true"
                />
              </Link>

              <a
                className="fk-secondary-button"
                href="#how-it-works"
                onClick={scrollToHowItWorks}
              >
                <Play
                  size={17}
                  aria-hidden="true"
                />

                See How It Works
              </a>

            </div>


            {/* HERO HIGHLIGHTS */}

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


          {/* =================================================
              RIGHT SIDE EXPERIENCE CARDS
          ================================================== */}

          <div className="fk-experience-panel">

            <div className="fk-experience-panel-head">

              <h2>
                Two ways to connect through food
              </h2>

              <p>
                People. Places. Shared experiences.
              </p>

            </div>


            <div className="fk-experience-grid fk-two-experience-grid">

              {EXPERIENCES.map(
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

                      state={
                        user
                          ? undefined
                          : { from: path }
                      }

                      className={
                        `fk-experience-card ` +
                        `fk-experience-${kind} ` +
                        `fk-interactive-card`
                      }
                    >


                      {/* CARD TITLE */}

                      <div className="fk-experience-title">

                        <span>
                          <Icon
                            size={22}
                            aria-hidden="true"
                          />
                        </span>

                        <div>

                          <h3>{title}</h3>

                          <p>{subtitle}</p>

                        </div>

                      </div>


                      {/* CARD IMAGE */}

                      <div
                        className={
                          `fk-experience-visual ` +
                          `fk-${visual}-visual`
                        }
                      >
                        <img
                          src={image}
                          alt={
                            kind === "connect"
                              ? "People cooking together"
                              : "Friends dining out together"
                          }
                          width={824}
                          height={676}
                          loading="eager"

                          fetchPriority={
                            visual === "people"
                              ? "high"
                              : "auto"
                          }

                          decoding="async"

                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                      </div>


                      {/* CARD ACTION */}

                      <div className="fk-card-action">

                        {needsLogin && (
                          <Lock
                            size={17}
                            aria-hidden="true"
                          />
                        )}

                        <span>
                          {needsLogin
                            ? guestAction
                            : action}
                        </span>

                        <ArrowRight
                          size={18}
                          aria-hidden="true"
                        />

                      </div>

                    </Link>
                  );
                }
              )}

            </div>


            {/* EXPERIENCE FOOTER */}

            <div className="fk-experience-footer">

              <span>Shared interests</span>

              <i />

              <span>Shared tables</span>

              <i />

              <span>Brighter days</span>

              <Heart
                size={13}
                aria-hidden="true"
              />

            </div>

          </div>

        </div>

      </section>


      {/* =====================================================
          2. TRUST AND SAFETY
      ====================================================== */}

      {/* <TrustStrip /> */}


      {/* =====================================================
          3. FOOD WALK AND AI KITCHEN
      ====================================================== */}

      <GuestExperiences
        foodWalkTo="/food-walk"
        aiKitchenTo="/ai-kitchen"
      />


      {/* =====================================================
          OUR VISION + WHY FOODKINDL IS UNIQUE
      ====================================================== */}

      <section
        id="our-vision"
        className="fk-landing-vision"
        aria-labelledby="fk-vision-title"
      >
        <div className="fk-vision-inner">
          <div className="fk-vision-purpose">
            <p className="fk-vision-kicker">OUR VISION</p>
            <h2 id="fk-vision-title">
              Building a more connected world{" "}
              <span>through food.</span>
            </h2>

            <p>
              FoodKindl is a purpose-driven technology platform that transforms everyday food
              experiences into opportunity for meaningful human connection.
            </p>

            <p>
              Through shared cooking, dining experiences, intelligent food discovery and AI-powered
              tools, we aim to reduce social isolation, connect generations and strengthen local food
              economies.
            </p>

            <ul className="fk-vision-values" aria-label="Our core values">
              <li>
                <Heart size={28} aria-hidden="true" />
                <span>Meaningful connections</span>
              </li>
              <li>
                <Users size={28} aria-hidden="true" />
                <span>Connect generations</span>
              </li>
              <li>
                <Store size={28} aria-hidden="true" />
                <span>Support local businesses</span>
              </li>
            </ul>
          </div>

          <div className="fk-vision-difference">
            <p className="fk-vision-kicker">WHY FOODKINDL IS UNIQUE</p>
            <h2>
              Where food, technology and{" "}
              <span>human connection meet.</span>
            </h2>

            <ul className="fk-vision-features">
              {[
                {
                  icon: Utensils,
                  title: "Beyond digital connections",
                  text: "Turn online discovery into real-world experiences through shared cooking and dining.",
                },
                {
                  icon: Heart,
                  title: "Built for every generation",
                  text: "An inclusive food ecosystem where people of all ages can connect, discover, learn and share",
                },
                {
                  icon: Sparkles,
                  title: "Intelligent food experiences",
                  text: "AI-powered recipe discovery, personalized food exploration.",
                },
                {
                  icon: Store,
                  title: "Empowering local food economies",
                  text: "Connecting communities with independent cafes, restaurants and local food business",
                },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <div className="fk-vision-feature-icon">
                    <Icon size={23} aria-hidden="true" />
                  </div>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>


      {/* =====================================================
          4. HOW FOODKINDL WORKS
      ====================================================== */}

      <section
        id="how-it-works"
        className="fk-new-how"
        tabIndex={-1}
        aria-labelledby="fk-how-title"
      >

        <header>

          <span className="fk-purpose-kicker">
            HOW FOODKINDL WORKS
          </span>

          <h2 id="fk-how-title">

            Good food. New connections.{" "}

            <span>
              Three simple steps.
            </span>

          </h2>

        </header>


        {/* THREE STEPS */}

        <div className="fk-new-how-grid">

          {HOW_STEPS.map(
            ({
              number,
              icon: Icon,
              title,
              text,
              image,
            }) => (

              <article
                className="fk-new-how-card"
                key={number}
              >

                <div className="fk-new-how-media">
              <img
                src={image}
                alt={title}
                width={960}
                height={540}
                loading="eager"
                decoding="async"
                onError={(e) => {
                  console.error("Failed image:", image);
                }}
              />
            </div>

                <div className="fk-new-how-copy">

                  <div className="fk-new-how-meta">

                    <div className="fk-new-how-icon">

                      <Icon
                        size={24}
                        aria-hidden="true"
                      />

                    </div>

                    <span className="fk-new-how-number">
                      {number}
                    </span>

                  </div>

                  <h3>{title}</h3>

                  <p>{text}</p>

                </div>

              </article>
            )
          )}

        </div>

      </section>


      {/* =====================================================
          5. COMMUNITY TESTIMONIALS
      ====================================================== */}

      <CommunityExperiences />


      {/* =====================================================
          6. COMPACT FINAL CTA
      ====================================================== */}

      <section
        className="fk-join-row"
        aria-labelledby="fk-closing-title"
      >

        <h2 id="fk-closing-title">

          Because no one should have to{" "}

          <span>eat alone.</span>

        </h2>

        <Link
          className="fk-primary-button"
          to={joinUrl}
        >

          {user
            ? "Explore FoodKindl"
            : "Join FoodKindl"}

          <ArrowRight
            size={18}
            aria-hidden="true"
          />

        </Link>

      </section>


      {/* =====================================================
          7. FOODKINDL FOOTER
      ====================================================== */}

      <footer className="fk-footer fk-footer-custom">

        <div className="fk-footer-grid">


          {/* BRAND */}

          <div className="fk-footer-brand">

            <Link
              to="/"
              aria-label="FoodKindl homepage"
            >

              <img
              src="/images/icon.webp"
              alt="FoodKindl"
              className="fk-footer-logo"
              loading="lazy"
              decoding="async"
              width="64"
              height="64"
            />

            </Link>

          </div>


          {/* EXPLORE */}

          <div>

            <h4>Explore FoodKindl</h4>

            <Link to="/food-walk">
              Food Walk
            </Link>

            <Link to="/ai-kitchen">
              AI Kitchen
            </Link>

            <Link
              to={
                user
                  ? "/cook-together"
                  : loginUrl
              }

              state={
                user
                  ? undefined
                  : { from: "/cook-together" }
              }
            >
              Cook Together
            </Link>

            <Link
              to={
                user
                  ? "/dine-out"
                  : loginUrl
              }

              state={
                user
                  ? undefined
                  : { from: "/dine-out" }
              }
            >
              Dine & Connect
            </Link>

          </div>


          {/* COMPANY */}

          <div>

            <h4>Company</h4>

            <Link to="/about">
              About FoodKindl
            </Link>

            <Link to="/contact">
              Contact Us
            </Link>

            <a
              href="#how-it-works"
              onClick={scrollToHowItWorks}
            >
              How It Works
            </a>

            <Link to="/partners">
              For Partners
            </Link>

            <Link to="/investors">
              For Investors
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

            <Link to="/community-experiences">
              Community Experiences
            </Link>

          </div>


          {/* LEGAL */}

          <div>

            <h4>Legal</h4>

            <Link to="/privacy">
              Privacy Policy
            </Link>

            <Link to="/terms">
              Terms of Use
            </Link>

          </div>


          {/* SOCIAL MEDIA */}

          <div className="fk-footer-social-column">

            <h4>Follow FoodKindl</h4>

            {SOCIAL_LINKS.map((social) => (

              <a
                key={social.name}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
              >

                <ExternalLink
                  size={16}
                  aria-hidden="true"
                />

                {social.name}

              </a>

            ))}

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


      {/* =====================================================
          KINDLI FLOATING ASSISTANT
      ====================================================== */}

      <KindliAssistant />

    </main>
  );
}