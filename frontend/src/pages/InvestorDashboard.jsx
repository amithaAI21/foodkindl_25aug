import "./InvestorDashboard.css";

import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import api from "../api";

import {
  ArrowRight,
  Users,
  Store,
  Activity,
  Star,
  MapPin,
  Utensils,
  ChefHat,
  Sparkles,
  HeartHandshake,
  Coins,
  Flag,
  Linkedin,
  Mail,
  UserRound,
} from "lucide-react";

/* =========================================================
   CONFIGURATION
========================================================= */

const EMAIL = "foodkindl74@gmail.com";

const PITCH_DECK = "/FoodKindl-Pitch.pdf";

const REQUEST_CALL =
  `mailto:${EMAIL}?subject=` +
  encodeURIComponent("FoodKindl Investor Introduction") +
  "&body=" +
  encodeURIComponent(
    "Hi Amitha,\n\n" +
    "I would like to schedule a 15-minute introductory " +
    "call to learn more about FoodKindl.\n\n" +
    "Name:\nOrganisation:\nPreferred time:\n\nThank you."
  );

/* =========================================================
   PRODUCTS
========================================================= */

const products = [
  {
    icon: MapPin,
    title: "Food Walk",
    description:
      "Discover restaurants nearby or along your journey.",
    link: "/food-walk",
  },
  {
    icon: Utensils,
    title: "Dine Out",
    description:
      "Meet like-minded people over shared meals.",
    link: "/register",
  },
  {
    icon: ChefHat,
    title: "Cook Together",
    description:
      "Share recipes, cultures and cooking experiences.",
    link: "/register",
  },
  {
    icon: Sparkles,
    title: "AI Kitchen",
    description:
      "Discover recipes using ingredients you have.",
    link: "/ai-kitchen",
  },
];

/* =========================================================
   BUSINESS OVERVIEW
========================================================= */

const businessCards = [
  {
    icon: HeartHandshake,
    title: "The opportunity",
    items: [
      "Build friendships through food.",
      "Connect people across generations.",
      "Support local restaurants and cafés.",
    ],
  },
  {
    icon: Coins,
    title: "Proposed revenue model",
    items: [
      "Restaurant referral fees.",
      "Paid dining and cooking experiences.",
      "Corporate events and partnerships.",
    ],
  },
  {
    icon: Flag,
    title: "Our roadmap",
    items: [
      "Launch the Bengaluru community pilot.",
      "Validate partnerships and repeat usage.",
      "Expand based on pilot results.",
    ],
  },
];

/* =========================================================
   STATISTICS
========================================================= */

const metrics = [
  {
    icon: Users,
    title: "Registered members",
    key: "registered_members",
  },
  {
    icon: Store,
    title: "Restaurant partners",
    key: "registered_restaurants",
  },
  {
    icon: Activity,
    title: "Monthly active users",
    key: "monthly_active_users",
  },
  {
    icon: Star,
    title: "Community reviews",
    key: "total_reviews",
  },
];

const validCount = (value) =>
  Number.isSafeInteger(value) && value >= 0;

/* =========================================================
   INVESTOR DASHBOARD
========================================================= */

export default function InvestorDashboard() {

  const [stats, setStats] = useState({});

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(false);

  const [updated, setUpdated] = useState(null);

  const [heroFailed, setHeroFailed] = useState(false);

  const [logoFailed, setLogoFailed] = useState(false);

  const [founderFailed, setFounderFailed] =
    useState(false);

  /* =========================================================
     LIVE STATISTICS
  ========================================================= */

  useEffect(() => {
    let alive = true;

    let controller;

    let busy = false;

    async function loadStatistics() {
      if (busy) return;

      busy = true;

      controller = new AbortController();

      try {
        const [platform, reviews] =
          await Promise.allSettled([

            api.get("/investor/stats/", {
              signal: controller.signal,
              timeout: 15000,
            }),

            api.get("/testimonials/stats/", {
              signal: controller.signal,
              timeout: 15000,
            }),

          ]);

        if (!alive) return;

        const platformData =
          platform.status === "fulfilled"
            ? platform.value.data
            : null;

        const reviewData =
          reviews.status === "fulfilled"
            ? reviews.value.data
            : null;

        const nextStats = {};

        const platformKeys = [
          "registered_members",
          "registered_restaurants",
          "monthly_active_users",
        ];

        platformKeys.forEach((key) => {
          if (validCount(platformData?.[key])) {
            nextStats[key] = platformData[key];
          }
        });

        if (validCount(reviewData?.total_reviews)) {
          nextStats.total_reviews =
            reviewData.total_reviews;
        }

        setStats((previous) => ({
          ...previous,
          ...nextStats,
        }));

        const allAvailable =
          Object.keys(nextStats).length === 4;

        setError(!allAvailable);

        if (allAvailable) {
          setUpdated(new Date());
        }

      } catch (err) {
        if (alive) {
          setError(true);

          console.error(
            "Investor statistics error:",
            err.message
          );
        }
      } finally {
        busy = false;

        if (alive) {
          setLoading(false);
        }
      }
    }

    loadStatistics();

    const timer = setInterval(
      loadStatistics,
      60000
    );

    return () => {
      alive = false;

      clearInterval(timer);

      controller?.abort();
    };
  }, []);

  /* =========================================================
     DASHBOARD
  ========================================================= */

  return (
    <main className="fki">

      {/* HEADER */}

      <header className="fki-nav">

        <div className="fki-container fki-nav-inner">

          <Link
            to="/"
            className="fki-logo"
            aria-label="FoodKindl homepage"
          >

            {!logoFailed ? (
              <img
                src="/images/icon.png"
                alt=""
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <Utensils size={29} />
            )}

            <strong>FoodKindl</strong>

          </Link>

          <nav aria-label="Investor navigation">

            <a href="#statistics">
              Statistics
            </a>

            <a href="#products">
              Products
            </a>

            <a href="#business">
              Business
            </a>

            <a href="#founder">
              Founder
            </a>

          </nav>

          <a
            href={PITCH_DECK}
            className="fki-btn"
            target="_blank"
            rel="noopener noreferrer"
          >
            View Pitch Deck

            <ArrowRight size={16} />
          </a>

        </div>

      </header>

      <div className="fki-container">

        {/* =========================================
            HERO SECTION
        ========================================= */}

        <section className="fki-hero">

          <div className="fki-hero-content">

            <span className="fki-eyebrow">
              FOODKINDL • INVESTOR OVERVIEW
            </span>

            <h1>
              Discover food.
              <br />

              Meet people.
              <br />

              <em>Build connections.</em>
            </h1>

            <p>
              A social food platform bringing people
              together through food discovery, shared
              meals and real-world experiences.
            </p>

            <div className="fki-tags">

              <span>
                <MapPin size={14} />
                Bengaluru
              </span>

              <span>MVP Stage</span>

              <span>B2C + B2B</span>

            </div>

            <div className="fki-actions">

              <a
                href={PITCH_DECK}
                className="fki-btn"
                target="_blank"
                rel="noopener noreferrer"
              >
                View Pitch Deck

                <ArrowRight size={17} />
              </a>

              <a
                href={REQUEST_CALL}
                className="fki-outline"
              >
                Request a Call

                <ArrowRight size={16} />
              </a>

            </div>

          </div>

          <div className="fki-hero-image">

            {!heroFailed ? (

              <img
                src="/images/investor-hero.webp"
                alt="People sharing a meal together"
                onError={() => setHeroFailed(true)}
              />

            ) : (

              <div className="fki-image-fallback">

                <HeartHandshake
                  size={75}
                  strokeWidth={1.4}
                />

                <h3>
                  Bringing people together
                </h3>

                <p>
                  One meal at a time.
                </p>

              </div>

            )}

          </div>

        </section>

        {/* =========================================
            LIVE STATISTICS
        ========================================= */}

        <section
          className="fki-stats"
          id="statistics"
        >

          <div className="fki-section-header">

            <h2>
              FoodKindl in numbers
            </h2>

            <span
              className={`fki-status ${
                error || loading ? "pending" : ""
              }`}
              role="status"
            >

              <span className="fki-dot"></span>

              {loading
                ? "Loading"
                : error
                  ? "Some data unavailable"
                  : "Live statistics"}

            </span>

          </div>

          <div className="fki-stats-grid">

            {metrics.map(
              ({ icon: Icon, title, key }) => (

                <div
                  key={key}
                  className="fki-stat"
                >

                  <div className="fki-stat-icon">

                    <Icon size={25} />

                  </div>

                  <div>

                    <strong>
                      {validCount(stats[key])
                        ? stats[key].toLocaleString("en-IN")
                        : "—"}
                    </strong>

                    <small>
                      {key === "registered_restaurants"
                        ? stats[key] === 1
                          ? "Restaurant partner"
                          : "Restaurant partners"
                        : title}
                    </small>

                  </div>

                </div>

              )
            )}

          </div>

          <div className="fki-stats-footer">

            <small>

              {error
                ? "Some figures are unavailable or from the last successful refresh."
                : updated
                  ? `Updated ${updated.toLocaleTimeString(
                      "en-IN",
                      {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                        timeZone: "Asia/Kolkata",
                      }
                    )} IST · Refreshes every minute`
                  : "Fetching statistics…"}

            </small>

            {stats.total_reviews > 0 && (

              <Link to="/community-experiences">

                View community reviews

                <ArrowRight size={14} />

              </Link>

            )}

          </div>

        </section>

        {/* =========================================
            PRODUCTS
        ========================================= */}

        <section
          className="fki-section"
          id="products"
        >

          <div className="fki-section-header">

            <h2>
              Four ways to connect
            </h2>

          </div>

          <div className="fki-products">

            {products.map(
              ({
                icon: Icon,
                title,
                description,
                link,
              }) => (

                <Link
                  to={link}
                  key={title}
                  className="fki-product"
                >

                  <div className="fki-product-top">

                    <div className="fki-icon">
                      <Icon size={25} />
                    </div>

                    <ArrowRight size={18} />

                  </div>

                  <h3>
                    {title}
                  </h3>

                  <p>
                    {description}
                  </p>

                </Link>

              )
            )}

          </div>

        </section>

        {/* =========================================
            BUSINESS OVERVIEW
        ========================================= */}

        <section
          className="fki-section"
          id="business"
        >

          <div className="fki-section-header">

            <h2>
              Business overview
            </h2>

          </div>

          <div className="fki-business-grid">

            {businessCards.map(
              ({
                icon: Icon,
                title,
                items,
              }) => (

                <article
                  key={title}
                  className="fki-business-card"
                >

                  <h3>
                    <Icon size={22} />

                    {title}
                  </h3>

                  <ul>

                    {items.map((item) => (

                      <li key={item}>
                        {item}
                      </li>

                    ))}

                  </ul>

                </article>

              )
            )}

          </div>

        </section>

        {/* =========================================
            FOUNDER
        ========================================= */}

        <section
          className="fki-founder"
          id="founder"
        >

          <div className="fki-founder-photo">

            {!founderFailed ? (

              <img
                src="/images/amitha.webp"
                alt="Amitha, Founder of FoodKindl"
                loading="lazy"
                onError={() => setFounderFailed(true)}
              />

            ) : (

              <UserRound size={50} />

            )}

          </div>

          <div className="fki-founder-content">

            <span className="fki-eyebrow">
              MEET THE FOUNDER
            </span>

            <h2>
              Amitha
            </h2>

            <strong>
              Founder · Technology & Product
            </strong>

            <p>
              Amitha leads FoodKindl's product development
              and technology strategy, with a vision to
              bring people together across cultures and
              generations through food.
            </p>

          </div>

          <a
            href="https://www.linkedin.com/in/amithaelizaraju/"
            target="_blank"
            rel="noopener noreferrer"
            className="fki-outline"
          >

            <Linkedin size={17} />

            LinkedIn

          </a>

        </section>

        {/* =========================================
            INVESTOR CONTACT
        ========================================= */}

        <footer className="fki-footer">

          <div>

            <h2>
              Interested in FoodKindl?
            </h2>

            <a
              href={`mailto:${EMAIL}`}
              className="fki-email"
            >
              <Mail size={16} />

              {EMAIL}
            </a>

          </div>

          <div className="fki-actions">

            <a
              href={REQUEST_CALL}
              className="fki-btn"
            >
              Request a 15-minute Call

              <ArrowRight size={17} />
            </a>

          </div>

        </footer>

      </div>

    </main>
  );
}