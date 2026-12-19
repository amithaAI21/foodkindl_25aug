import React from "react";
import { Link } from "react-router-dom";
import "../styles/AboutFoodKindl.css";

const experiences = [
  {
    title: "Cook Together",
    description:
      "Organise or join shared cooking experiences, learn from one another and discover the joy of preparing a meal together.",
    access: "Sign in to participate",
  },
  {
    title: "Dine Out",
    description:
      "Meet people over meals at cafés and restaurants, explore different cuisines and make room for new friendships.",
    access: "Sign in to participate",
  },
  {
    title: "Food Walk",
    description:
      "Discover cafés, restaurants and local food favourites along your route, whether you are walking, cycling or driving.",
    access: "Explore Food Walk",
    to: "/food-walk",
  },
  {
    title: "AI Kitchen",
    description:
      "Find meal ideas based on your ingredients and food preferences, and discover inspiration for cooking at home.",
    access: "Try AI Kitchen",
    to: "/ai-kitchen",
  },
];

const journey = [
  {
    title: "Building the idea",
    description:
      "FoodKindl began with a belief that a shared meal can be a natural starting point for meaningful human connection.",
  },
  {
    title: "Developing the platform",
    description:
      "From idea to product, we have been building tools for food discovery, shared cooking, social dining and recipe inspiration.",
  },
  {
    title: "Making discovery more accessible",
    description:
      "We are opening everyday food discovery to guests, reducing unnecessary sign-up barriers while retaining account-based access for social participation.",
  },
  {
    title: "Our next step: community validation",
    description:
      "Our focus is to learn from early users, explore pilot activities in Bengaluru and refine the experience based on genuine feedback.",
  },
];

export default function AboutFoodKindl() {
  return (
    <main className="fka-page">
      <div className="fka-container">
        <nav className="fka-nav" aria-label="About FoodKindl navigation">
          <Link to="/" className="fka-brand">
            Food<span>Kindl</span>
          </Link>
          <Link to="/" className="fka-back">
            <span aria-hidden="true">← </span>Back to home
          </Link>
        </nav>

        {/* OUR PURPOSE */}
        <section
          id="our-purpose"
          className="fka-hero"
          aria-labelledby="fka-title"
        >
          <div className="fka-hero-inner">
            <p className="fka-eyebrow">Our purpose</p>
            <h1 id="fka-title">
              More than a meal.<br />
              <span>A chance to connect.</span>
            </h1>
            <p className="fka-lead">
              FoodKindl is a food-first social platform on a mission to
              address loneliness and social isolation by making everyday
              human connections more accessible through shared food experiences.
            </p>
            <p className="fka-hero-note">
              We believe that food can help start conversations, build
              friendships and create a greater sense of belonging.
            </p>
            <div className="fka-actions">
              <a href="#our-solution" className="fka-primary">
                Discover our approach <span aria-hidden="true">↓</span>
              </a>
              <Link to="/" className="fka-secondary">
                Explore FoodKindl <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* THE PROBLEM */}
        <section
          id="the-problem"
          className="fka-section fka-split"
          aria-labelledby="fka-problem-title"
        >
          <header>
            <h2 id="fka-problem-title">The problem</h2>
            <p className="fka-statement">
              Being connected online does not always mean feeling connected
              in everyday life.
            </p>
          </header>
          <div className="fka-prose">
            <p>
              Relocating to a new city, working remotely, experiencing
              changes in personal circumstances or simply not knowing who
              to share a meal with can make finding companionship difficult.
            </p>
            <p>
              Food is already part of our everyday lives. It can provide a
              familiar and welcoming reason for people to come together
              without the pressure of having to form a connection immediately.
            </p>
            <p>
              FoodKindl is built around this opportunity. It is not a dating
              platform; its focus is friendship, food, community and shared
              experiences.
            </p>
          </div>
        </section>

        {/* OUR SOLUTION */}
        <section
          id="our-solution"
          className="fka-section"
          aria-labelledby="fka-solution-title"
        >
          <header className="fka-section-heading">
            <h2 id="fka-solution-title">Our solution</h2>
            <p>Four ways to make food discovery and connection part of everyday life.</p>
          </header>
          <div className="fka-experience-grid">
            {experiences.map((experience) => (
              <article className="fka-card fka-experience" key={experience.title}>
                <h3>{experience.title}</h3>
                <p>{experience.description}</p>
                {experience.to ? (
                  <Link to={experience.to} className="fka-text-link">
                    {experience.access}
                    <span aria-hidden="true"> →</span>
                  </Link>
                ) : (
                  <span className="fka-access">{experience.access}</span>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* MISSION & VISION */}
        <section
          id="mission-vision"
          className="fka-section"
          aria-labelledby="fka-mission-title"
        >
          <h2 id="fka-mission-title" className="fka-section-title">
            Mission &amp; vision
          </h2>
          <div className="fka-two-grid">
            <article className="fka-card fka-mission-card">
              <h3>Our mission</h3>
              <p>
                To make meaningful human connections more accessible
                through shared food, local discovery and thoughtful
                community experiences.
              </p>
            </article>
            <article className="fka-card fka-mission-card">
              <h3>Our vision</h3>
              <p>
                A world where more people have the opportunity to share
                a meal, start a conversation, build friendships and
                experience a sense of belonging.
              </p>
            </article>
          </div>
        </section>

        {/* MEET THE FOUNDERS — intentionally no photos */}
        <section
          id="founders"
          className="fka-section"
          aria-labelledby="fka-founders-title"
        >
          <header className="fka-section-heading">
            <h2 id="fka-founders-title">Meet the founders</h2>
            <p>
              FoodKindl brings together business development and hands-on
              technology development, with a shared interest in meaningful
              human connection.
            </p>
          </header>
          <div className="fka-two-grid">
            <article className="fka-card fka-founder">
              <h3>Amal Kuriakose</h3>
              <p className="fka-role">Co-founder · Strategy &amp; Partnerships</p>
              <p>
                With professional experience in enterprise partnerships
                and business development, Amal focuses on FoodKindl's
                vision, strategic relationships, outreach and
                community-building efforts.
              </p>
            </article>
            <article className="fka-card fka-founder">
              <h3>Amitha</h3>
              <p className="fka-role">Co-founder · Product &amp; Technology</p>
              <p>
                Amitha focuses on the development of FoodKindl's
                application, building its product features, frontend
                and backend technology, and helping translate the idea
                into a usable platform.
              </p>
            </article>
          </div>
        </section>

        {/* OUR JOURNEY */}
        <section
          id="our-journey"
          className="fka-section fka-split fka-journey"
          aria-labelledby="fka-journey-title"
        >
          <header>
            <h2 id="fka-journey-title">Our journey</h2>
            <p>
              From developing the idea to listening to early users,
              FoodKindl is taking a considered approach to building
              a lasting community.
            </p>
          </header>
          <ol className="fka-timeline">
            {journey.map((milestone) => (
              <li className="fka-timeline-item" key={milestone.title}>
                <h3>{milestone.title}</h3>
                <p>{milestone.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <footer className="fka-footer">
          <span>FoodKindl · Where food connects people &amp; planet.</span>
          <Link to="/" className="fka-back">Back to home →</Link>
        </footer>
      </div>
    </main>
  );
}
