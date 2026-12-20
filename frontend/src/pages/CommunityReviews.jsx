
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  Star,
  UserRound,
  LoaderCircle,
} from "lucide-react";

import api from "../api";
import "../styles/CommunityReviews.css";

const FEATURES = {
  all: "All features",
  ai_kitchen: "AI Kitchen",
  food_walk: "Food Walk",
  cook_together: "Cook Together",
  dine_out: "Dine & Connect",
};

function Stars({ rating }) {
  return (
    <div
      className="fk-cr-stars"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((number) => (
        <Star
          key={number}
          size={15}
          aria-hidden="true"
          fill={
            number <= rating
              ? "#ffad55"
              : "none"
          }
          color={
            number <= rating
              ? "#ffad55"
              : "#705442"
          }
        />
      ))}
    </div>
  );
}

export default function CommunityReviews() {

  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [feature, setFeature] = useState("all");
  const [rating, setRating] = useState("all");
  const [sort, setSort] = useState("latest");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  // Load overall statistics.

  useEffect(() => {

    const controller = new AbortController();

    api.get("/testimonials/stats/", {
      signal: controller.signal,
    })
      .then((response) => {
        if (!controller.signal.aborted) {
          setStats(response.data);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setStatsError(true);
          console.error(error);
        }
      });

    return () => controller.abort();

  }, []);

  // Load filtered and paginated reviews.

  useEffect(() => {

    const controller = new AbortController();

    async function loadReviews() {

      setLoading(true);
      setError("");

      try {

        const response = await api.get(
          "/testimonials/all/",
          {
            params: {
              feature,
              rating,
              sort,
              page,
              page_size: 20,
            },
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        const data = response.data;

        const incoming = Array.isArray(data.results)
          ? data.results
          : [];

        setReviews((previous) => {

          if (page === 1) return incoming;

          const combined = [
            ...previous,
            ...incoming,
          ];

          return Array.from(
            new Map(
              combined.map((review) => [
                review.id,
                review,
              ])
            ).values()
          );

        });

        setTotal(data.count ?? 0);
        setHasMore(Boolean(data.next));

      } catch (error) {

        if (!controller.signal.aborted) {
          setError(
            "Unable to load reviews. Please try again."
          );
          console.error(error);
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }

    }

    loadReviews();

    return () => controller.abort();

  }, [feature, rating, sort, page, retry]);

  function resetFiltersPage() {
    setPage(1);
    setReviews([]);
    setTotal(0);
    setHasMore(false);
    setLoading(true);
    setError("");
  }

  function changeFeature(value) {
    if (value === feature) return;
    resetFiltersPage();
    setFeature(value);
  }

  function changeRating(value) {
    if (value === rating) return;
    resetFiltersPage();
    setRating(value);
  }

  function changeSort(value) {
    if (value === sort) return;
    resetFiltersPage();
    setSort(value);
  }

  return (
    <main className="fk-cr-page">

      <div className="fk-cr-container">

        <Link
          to="/"
          className="fk-cr-back"
        >
          <ArrowLeft size={17} />
          Back to FoodKindl
        </Link>

        <header className="fk-cr-heading">

          <span>OUR COMMUNITY</span>

          <h1>Every experience matters.</h1>

          <p>
            Real feedback from the people
            who use FoodKindl.
          </p>

        </header>

        {/* OVERALL RATING STATISTICS */}

        {stats && (

          <section
            className="fk-cr-overview"
            aria-label="Overall review statistics"
          >

            <div className="fk-cr-average">

              <strong>
                {Number(
                  stats.average_rating
                ).toFixed(1)}
              </strong>

              <Stars
                rating={Math.round(
                  stats.average_rating
                )}
              />

              <span>
                {stats.total_reviews.toLocaleString()}
                {" "}community reviews
              </span>

            </div>

            <div className="fk-cr-distribution">

              {[5, 4, 3, 2, 1].map((number) => {

                const percentage =
                  stats.rating_percentages?.[
                    number
                  ] || 0;

                return (
                  <div
                    className="fk-cr-bar-row"
                    key={number}
                  >

                    <span>
                      {number}
                      <Star
                        size={12}
                        fill="#ffad55"
                        color="#ffad55"
                      />
                    </span>

                    <div className="fk-cr-bar">

                      <div
                        style={{
                          width: `${percentage}%`,
                        }}
                      />

                    </div>

                    <small>
                      {percentage}%
                    </small>

                  </div>
                );

              })}

            </div>

          </section>

        )}

        {statsError && (
          <p className="fk-cr-empty">
            Overall rating statistics are
            temporarily unavailable.
          </p>
        )}

        {/* FEATURE FILTERS */}

        <div className="fk-cr-filters">

          {Object.entries(FEATURES).map(
            ([key, label]) => (

              <button
                key={key}
                type="button"
                aria-pressed={feature === key}
                className={
                  feature === key ? "active" : ""
                }
                onClick={() => changeFeature(key)}
              >
                {label}
              </button>

            )
          )}

        </div>

        {/* SORTING AND RATING FILTER */}

        <div className="fk-cr-toolbar">

          <span>
            Showing {reviews.length} of {total}
            {" "}reviews
          </span>

          <div className="fk-cr-selects">

            <select
              aria-label="Filter by rating"
              value={rating}
              onChange={(event) =>
                changeRating(event.target.value)
              }
            >
              <option value="all">All ratings</option>
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </select>

            <select
              aria-label="Sort reviews"
              value={sort}
              onChange={(event) =>
                changeSort(event.target.value)
              }
            >
              <option value="latest">
                Most recent
              </option>

              <option value="highest">
                Highest rated
              </option>

              <option value="lowest">
                Lowest rated
              </option>

            </select>

          </div>

        </div>

        {/* REVIEW CARDS */}

        <section
          className="fk-cr-list"
          aria-label="Community reviews"
          aria-busy={loading}
        >

          {reviews.map((review) => (

            <article
              className="fk-cr-card"
              key={review.id}
            >

              <div className="fk-cr-card-top">

                <Stars rating={review.rating} />

                <span className="fk-cr-feature">
                  {FEATURES[review.feature] ||
                    "FoodKindl"}
                </span>

              </div>

              <p className="fk-cr-comment">
                “{review.comment}”
              </p>

              <div className="fk-cr-card-footer">

                <div className="fk-cr-avatar">
                  <UserRound size={19} />
                </div>

                <div className="fk-cr-member">

                  <strong>
                    {review.display_name ||
                      "FoodKindl Member"}
                  </strong>

                  <small>FoodKindl Member</small>

                </div>

                {review.created_at && (
                  <time
                    dateTime={review.created_at}
                    className="fk-cr-date"
                  >
                    {new Date(
                      review.created_at
                    ).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                )}

              </div>

            </article>

          ))}

        </section>

        {/* EMPTY STATE */}

        {!loading &&
          !error &&
          reviews.length === 0 && (

            <div className="fk-cr-empty">
              No community experiences match
              your selected filters.
            </div>

          )}

        {/* ERROR STATE */}

        {error && (

          <div className="fk-cr-error" role="alert">

            <p>{error}</p>

            <button
              type="button"
              onClick={() =>
                setRetry((previous) => previous + 1)
              }
            >
              Try again
            </button>

          </div>

        )}

        {/* LOADING STATE */}

        {loading && (

          <div
            className="fk-cr-loading"
            role="status"
          >
            <LoaderCircle size={22} />
            Loading experiences...
          </div>

        )}

        {/* LOAD MORE */}

        {hasMore && !loading && !error && (

          <button
            type="button"
            className="fk-cr-load-more"
            onClick={() => {
              setLoading(true);
              setPage((previous) => previous + 1);
            }}
          >
            Load more reviews
          </button>

        )}

        {!hasMore &&
          !loading &&
          !error &&
          reviews.length > 0 && (

            <p className="fk-cr-end">
              You have reached the end of the reviews.
            </p>

          )}

      </div>

    </main>
  );
}
