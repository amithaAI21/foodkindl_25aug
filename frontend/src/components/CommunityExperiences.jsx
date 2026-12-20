import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  Quote,
  Star,
  ChevronRight,
  ArrowRight,
  UserRound,
  Pause,
  Play,
} from "lucide-react";

import api from "../api";
import "../styles/CommunityExperiences.css";

const ROTATION_TIME = 15000;

const FEATURE_NAMES = {
  ai_kitchen: "AI Kitchen",
  food_walk: "Food Walk",
  cook_together: "Cook Together",
  dine_out: "Dine Out",
};

function Stars({ rating, size = 15 }) {
  return (
    <div
      className="fk-ce-stars"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          aria-hidden="true"
          fill={star <= rating ? "#ffad55" : "none"}
          color={star <= rating ? "#ffad55" : "#695342"}
          strokeWidth={1.8}
        />
      ))}
    </div>
  );
}

export default function CommunityExperiences() {
  const [review, setReview] = useState(null);
  const [stats, setStats] = useState(null);

  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);

  const [rotationKey, setRotationKey] = useState(0);

  const currentReviewId = useRef(null);

  const isPaused = hovered || focused || paused;

  // Fetch a random review directly from the database.

  useEffect(() => {
    if (isPaused) return;

    const controller = new AbortController();

    let timer;
    let active = true;

    async function loadRandomReview() {
      try {
        const response = await api.get(
          "/testimonials/random/",
          {
            params: {
              exclude: currentReviewId.current || undefined,
            },
            signal: controller.signal,
          }
        );

        if (!active) return;

        const nextReview = response.data;

        if (nextReview?.id) {
          currentReviewId.current = nextReview.id;
          setReview(nextReview);
        } else {
          currentReviewId.current = null;
          setReview(null);
        }
      } catch (error) {
        if (active) {
          console.error("Random review error:", error);
        }
      } finally {
        if (active) {
          timer = setTimeout(
            loadRandomReview,
            ROTATION_TIME
          );
        }
      }
    }

    // Load immediately on first visit or manual navigation.
    // Otherwise wait 15 seconds after resuming.

    if (!currentReviewId.current || rotationKey > 0) {
      loadRandomReview();
    } else {
      timer = setTimeout(
        loadRandomReview,
        ROTATION_TIME
      );
    }

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [isPaused, rotationKey]);

  // Refresh community statistics every minute.

  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let timer;

    async function loadStats() {
      try {
        const response = await api.get(
          "/testimonials/stats/",
          {
            signal: controller.signal,
          }
        );

        if (active) {
          setStats(response.data);
        }
      } catch (error) {
        if (active) {
          console.error(
            "Community statistics error:",
            error
          );
        }
      } finally {
        if (active) {
          timer = setTimeout(loadStats, 60000);
        }
      }
    }

    loadStats();

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  // Manually select another random review.

  async function nextReview() {
    if (!isPaused) {
      setRotationKey((value) => value + 1);
      return;
    }

    try {
      const response = await api.get(
        "/testimonials/random/",
        {
          params: {
            exclude: currentReviewId.current,
          },
        }
      );

      if (response.data?.id) {
        currentReviewId.current = response.data.id;
        setReview(response.data);
      }
    } catch (error) {
      console.error("Random review error:", error);
    }
  }

  if (!review) return null;

  const totalReviews = stats?.total_reviews;

  const averageRating =
    stats?.average_rating != null
      ? Number(stats.average_rating)
      : null;

  return (
    <section
      className="fk-ce-section"
      aria-labelledby="fk-ce-title"
    >
      <div className="fk-ce-container">

        {/* LEFT COLUMN */}

        <div className="fk-ce-left">

          <span className="fk-ce-eyebrow">
            COMMUNITY EXPERIENCES
          </span>

          <h2 id="fk-ce-title">
            Real people.{" "}
            <span>Real experiences.</span>
          </h2>

          <p className="fk-ce-description">
            Discover how FoodKindl is making a difference.
          </p>

          {averageRating !== null &&
            Number.isFinite(averageRating) && (
              <div className="fk-ce-summary">

                <strong>
                  {averageRating.toFixed(1)}
                  <small>/5</small>
                </strong>

                <div>
                  <Stars
                    rating={Math.round(averageRating)}
                    size={16}
                  />

                  <span>
                    Based on {totalReviews} community reviews
                  </span>
                </div>

              </div>
            )}

          <Link
            to="/community-experiences"
            className="fk-ce-view-all"
          >
            {totalReviews != null
              ? `Explore all ${totalReviews} reviews`
              : "Explore all reviews"}

            <ArrowRight size={15} />
          </Link>

        </div>

        {/* RIGHT COLUMN */}

        <div
          className="fk-ce-right"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocusCapture={() => setFocused(true)}
          onBlurCapture={(event) => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget
              )
            ) {
              setFocused(false);
            }
          }}
        >

          <article
            key={review.id}
            className="fk-ce-review"
          >

            <div className="fk-ce-review-top">

              <Stars rating={Number(review.rating)} />

              <Quote
                size={25}
                className="fk-ce-quote"
                aria-hidden="true"
              />

            </div>

            <p className="fk-ce-message">
              “{review.comment}”
            </p>

            <div className="fk-ce-review-bottom">

              <div className="fk-ce-avatar">
                <UserRound size={19} />
              </div>

              <div className="fk-ce-author">

                <strong>
                  {review.display_name ||
                    "FoodKindl Member"}
                </strong>

                <span>
                  {FEATURE_NAMES[review.feature] ||
                    review.feature}
                </span>

              </div>

              {totalReviews !== 1 && (
                <div className="fk-ce-controls">

                  <button
                    type="button"
                    onClick={() =>
                      setPaused((value) => !value)
                    }
                    aria-label={
                      paused
                        ? "Resume reviews"
                        : "Pause reviews"
                    }
                  >
                    {paused ? (
                      <Play size={13} />
                    ) : (
                      <Pause size={13} />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={nextReview}
                    aria-label="Show another random review"
                  >
                    <ChevronRight size={16} />
                  </button>

                </div>
              )}

            </div>

          </article>

          <div className="fk-ce-review-count">
            Randomly selected community experience
          </div>

        </div>

      </div>
    </section>
  );
}