import React, { useState } from "react";
import {
  Star,
  MessageSquareHeart,
  ArrowRight,
  Globe,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import api from "../api";
import "../styles/ShareExperience.css";


const FEATURE_NAMES = {
  ai_kitchen: "AI Kitchen",
  food_walk: "Food Walk",
  cook_together: "Cook Together",
  dine_out: "Dine Out",
};

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

export default function ShareExperience({
  feature,
  eligible = false,
  accessToken,
}) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState("");

  const featureName =
    FEATURE_NAMES[feature] || "FoodKindl";

  const displayedRating = hoverRating || rating;

  if (!eligible || !accessToken || dismissed) {
    return null;
  }

  // ==========================================
  // SUBMIT REVIEW
  // ==========================================

  async function handleSubmit(event) {
  event.preventDefault();

  if (loading) return;

  setError("");

  if (!rating) {
    setError("Please select a rating.");
    return;
  }

  if (comment.trim().length < 10) {
    setError(
      "Please describe your experience in at least 10 characters."
    );
    return;
  }

  setLoading(true);

  try {
    await api.post("/testimonials/submit/", {
      feature,
      rating,
      comment: comment.trim(),
    });

    setSubmitted(true);

  } catch (err) {
    const data = err.response?.data;
    const status = err.response?.status;

    console.error("TESTIMONIAL SUBMISSION ERROR:", {
      status,
      response: data,
      message: err.message,
    });

    let message = "Unable to publish your review.";

    if (typeof data?.detail === "string") {
      message = data.detail;
    } else if (data && typeof data === "object") {
      message = Object.entries(data)
        .map(([field, value]) =>
          `${field}: ${
            Array.isArray(value)
              ? value.join(", ")
              : String(value)
          }`
        )
        .join(" ");
    } else if (status === 404) {
      message = "Testimonial API endpoint not found.";
    } else if (status === 500) {
      message = "Backend error. Please check the Django logs.";
    } else if (!err.response) {
      message = "Unable to connect to the FoodKindl backend.";
    }

    setError(message);

  } finally {
    setLoading(false);
  }
}

  // ==========================================
  // SUCCESS MESSAGE
  // ==========================================

  if (submitted) {
    return (
      <section className="fk-se-success">

        <div className="fk-se-success-icon">
          <CheckCircle2 size={25} />
        </div>

        <div className="fk-se-success-content">
          <h3>Thank you for sharing!</h3>

          <p>
            Your {featureName} review has been
            published to our community.
          </p>
        </div>

        <button
          type="button"
          className="fk-se-success-edit"
          onClick={() => setSubmitted(false)}
        >
          Edit review
        </button>

      </section>
    );
  }

  // ==========================================
  // RATING PANEL
  // ==========================================

  return (
    <section
      className="fk-se-wrapper"
      aria-label={`Rate your ${featureName} experience`}
    >
      <form
        className="fk-se-panel"
        onSubmit={handleSubmit}
      >

        {/* HEADER */}

        <div className="fk-se-header">

          <div className="fk-se-header-icon">
            <MessageSquareHeart size={23} />
          </div>

          <div className="fk-se-heading">

            <span className="fk-se-eyebrow">
              YOUR EXPERIENCE MATTERS
            </span>

            <h3>
              How was your {featureName} experience?
            </h3>

            <p>
              Help us make FoodKindl better for everyone.
            </p>

          </div>

        </div>

        {/* RATING STARS */}

        <div className="fk-se-rating-area">

          <div
            className="fk-se-stars"
            onMouseLeave={() => setHoverRating(0)}
            role="group"
            aria-label="Select your rating"
          >

            {[1, 2, 3, 4, 5].map((number) => (
              <button
                type="button"
                key={number}
                className={`fk-se-star-button ${
                  number <= displayedRating
                    ? "is-active"
                    : ""
                }`}
                aria-label={`Rate ${number} out of 5 stars`}
                aria-pressed={rating === number}
                disabled={loading}
                onMouseEnter={() =>
                  setHoverRating(number)
                }
                onClick={() => {
                  setRating(number);
                  setError("");
                }}
              >

                <Star
                  size={34}
                  strokeWidth={1.6}
                  fill={
                    number <= displayedRating
                      ? "currentColor"
                      : "none"
                  }
                />

              </button>
            ))}

          </div>

          <div
            className="fk-se-rating-label"
            aria-live="polite"
          >
            {displayedRating
              ? RATING_LABELS[displayedRating]
              : "Tap a star to rate your experience"}
          </div>

        </div>

        {/* COMMENT FIELD — ONLY AFTER RATING */}

        {rating > 0 && (

          <div className="fk-se-feedback">

            <textarea
              className="fk-se-textarea"
              value={comment}
              onChange={(event) =>
                setComment(event.target.value)
              }
              placeholder="What did you like? What could we improve?"
              maxLength={500}
              minLength={10}
              aria-label="Write your review"
              rows={3}
              disabled={loading}
              required
            />

            <div className="fk-se-note">

              <span className="fk-se-public-note">
                <Globe size={13} />
                Your first name and review will be public.
              </span>

              <span className="fk-se-character-count">
                {comment.length}/500
              </span>

            </div>

            {error && (
              <div
                className="fk-se-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* ACTIONS */}

            <div className="fk-se-actions">

              <button
                type="button"
                className="fk-se-cancel"
                disabled={loading}
                onClick={() => setDismissed(true)}
              >
                Maybe later
              </button>

              <button
                type="submit"
                className="fk-se-submit"
                disabled={
                  loading ||
                  !rating ||
                  comment.trim().length < 10
                }
              >

                {loading ? (
                  <>
                    <Loader2
                      size={16}
                      className="fk-se-spinner"
                    />
                    Publishing...
                  </>
                ) : (
                  <>
                    Publish Review
                    <ArrowRight size={16} />
                  </>
                )}

              </button>

            </div>

          </div>
        )}

      </form>
    </section>
  );
}