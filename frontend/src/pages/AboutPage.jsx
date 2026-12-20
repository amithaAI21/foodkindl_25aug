import React from "react";
import { Link } from "react-router-dom";
import { hasAccessToken } from "../api";
import "../styles/AboutFoodKindl.css";

const getExperiences = (isLoggedIn) => [
  {
    title: "Cook Together",
    description:
      "Organise or join shared cooking experiences, learn from one another and discover the joy of preparing a meal together.",
    access: isLoggedIn
      ? "Explore Cook Together"
      : "Sign in to participate",
    to: isLoggedIn ? "/cook-together" : "/login",
  },
  {
    title: "Dine & Connect",
    description:
      "Meet people over meals at cafés and restaurants, explore different cuisines and make room for new friendships.",
    access: isLoggedIn
      ? "Explore Dine & Connect"
      : "Sign in to participate",
    to: isLoggedIn ? "/dine-out" : "/login",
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

export default function AboutFoodKindl() {
  const isLoggedIn = hasAccessToken();
  const experiences = getExperiences(isLoggedIn);

  return (
    <main className="fka-page">
      <div className="fka-container">

        {/* NAVIGATION */}

        <nav
          className="fka-nav fka-simple-nav"
          aria-label="About FoodKindl navigation"
        >
          <Link to="/" className="fka-back">
            <span aria-hidden="true">← </span>
            Back to homepage
          </Link>
        </nav>

        {/* INTRODUCTION */}

        <section
          id="our-purpose"
          className="fka-introduction"
          aria-label="About FoodKindl"
        >
          <p>
            <strong>FoodKindl</strong> is a food-first social
            platform on a mission to address loneliness and
            social isolation by making everyday human
            connections more accessible through shared
            food experiences.
          </p>

          <p>
            We believe that food can help start conversations,
            build friendships and create a greater sense
            of belonging.
          </p>
        </section>

        {/* THE PROBLEM */}

        <section
          id="the-problem"
          className="fka-section fka-split"
          aria-labelledby="fka-problem-title"
        >
          <header>
            <h2 id="fka-problem-title">
              The problem
            </h2>

            <p className="fka-statement">
              Being connected online does not always mean
              feeling connected in everyday life.
            </p>
          </header>

          <div className="fka-prose">
            <p>
              Relocating to a new city, working remotely,
              experiencing changes in personal circumstances
              or simply not knowing who to share a meal with
              can make finding companionship difficult.
            </p>

            <p>
              Food is already part of our everyday lives.
              It can provide a familiar and welcoming reason
              for people to come together without the pressure
              of having to form a connection immediately.
            </p>

            <p>
              FoodKindl is built around this opportunity.
              It is not a dating platform; its focus is
              friendship, food, community and shared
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
            <h2 id="fka-solution-title">
              Our solution
            </h2>

            <p>
              Four ways to make food discovery and connection
              part of everyday life.
            </p>
          </header>

          <div className="fka-experience-grid">
            {experiences.map((experience) => (
              <article
                className="fka-card fka-experience"
                key={experience.title}
              >
                <h3>{experience.title}</h3>

                <p>{experience.description}</p>

                <Link
                  to={experience.to}
                  className="fka-text-link"
                >
                  {experience.access}
                  <span aria-hidden="true"> →</span>
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* MISSION, VISION & TAGLINE */}

        <section
          id="mission-vision"
          className="fka-section"
          aria-labelledby="fka-mission-title"
        >
          <h2
            id="fka-mission-title"
            className="fka-section-title"
          >
            Mission, Vision &amp; Tagline
          </h2>

          <div className="fka-three-grid">

            <article className="fka-card fka-mission-card">
              <div
                className="fka-mission-icon"
                aria-hidden="true"
              >
                🎯
              </div>

              <h3>Mission</h3>

              <p>
                To make meaningful human connections more
                accessible through shared food, local discovery
                and thoughtful community experiences.
              </p>
            </article>

            <article className="fka-card fka-mission-card">
              <div
                className="fka-mission-icon"
                aria-hidden="true"
              >
                🌍
              </div>

              <h3>Vision</h3>

              <p>
                A world where food brings people together,
                strengthens friendships, connects generations
                and creates a greater sense of belonging.
              </p>
            </article>

            <article className="fka-card fka-mission-card">
              <div
                className="fka-mission-icon"
                aria-hidden="true"
              >
                🌱
              </div>

              <h3>Tagline</h3>

              <p>
                Where food connects people and planet.
              </p>
            </article>

          </div>
        </section>

        {/* FOOTER */}

        <footer className="fka-footer">
          <span>
            FoodKindl · Where food connects people &amp; planet.
          </span>

          <Link to="/" className="fka-back">
            Back to homepage →
          </Link>
        </footer>

      </div>
    </main>
  );
}