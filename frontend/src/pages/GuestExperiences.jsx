import React from "react";
import { Link } from "react-router-dom";
import "./GuestExperiences.css";

export default function GuestExperiences({
  foodWalkTo = "/food-walk",
  aiKitchenTo = "/ai-kitchen",
}) {
  return (
    <section
      className="fkg-explore"
      id="ai-kitchen-preview"
      aria-labelledby="fkg-explore-heading"
    >
      <div className="fkg-container">

        {/* SECTION HEADING */}
        <header className="fkg-heading">
          <div>
            <p className="fkg-kicker">
              Explore without signing up
            </p>

            <h2 id="fkg-explore-heading">
              Adventure starts here.
            </h2>
          </div>

          <p className="fkg-intro">
            Find something delicious on your route, or turn
            what you already have into something new.
          </p>
        </header>

        <div className="fkg-grid">

          {/* FOOD WALK */}
          <article
            className="fkg-card fkg-walk"
            aria-labelledby="fkg-walk-title"
          >
            <div className="fkg-card-heading">
              <h3 id="fkg-walk-title">Food Walk</h3>

              <span className="fkg-guest">
                Guest access
              </span>
            </div>

            <p className="fkg-description">
              Discover cafés, local favourites and hidden
              food spots along your journey.
            </p>

            <figure className="fkg-preview fkg-photo-preview">
              <img
                className="fkg-feature-image"
                src="/images/foodwalk-landing.webp"
                alt="Illustrative food discovery route through a neighbourhood"
                width={1200}
                height={900}
                loading="lazy"
                decoding="async"
              />

              <figcaption className="fkg-image-caption">
                Illustrative food trail
              </figcaption>
            </figure>

            <Link
                className="fkg-button fkg-walk-button"
                to="/food-walk"
                >
                Explore Food Walk →
            </Link>
          </article>

          {/* AI KITCHEN */}
          <article
            className="fkg-card fkg-kitchen"
            aria-labelledby="fkg-kitchen-title"
          >
            <div className="fkg-card-heading">
              <h3 id="fkg-kitchen-title">AI Kitchen</h3>

              <span className="fkg-guest">
                Guest access
              </span>
            </div>

            <p className="fkg-description">
              Wondering what to cook? Turn the ingredients
              you already have into delicious meals.
            </p>

            <figure className="fkg-preview fkg-photo-preview">
              <img
                className="fkg-feature-image"
                src="/images/ai-kitchen-landing-page.webp"
                alt="Freshly prepared Palak Paneer"
                width={1200}
                height={900}
                loading="lazy"
                decoding="async"
              />

              <figcaption className="fkg-image-caption">
                Example recipe · Palak Paneer
              </figcaption>
            </figure>

            <Link
              className="fkg-button fkg-kitchen-button"
              to={aiKitchenTo}
            >
              Try AI Kitchen →
            </Link>
          </article>

        </div>
      </div>
    </section>
  );
}