import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star, ArrowRight } from "lucide-react";
import api from "../api";
import "../styles/InvestorCommunityMeter.css";

export default function InvestorCommunityMeter() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let loading = false;
    const controller = new AbortController();

    async function loadReviews() {
      if (loading) return;
      loading = true;

      try {
        const response = await api.get(
          "/testimonials/stats/",
          { signal: controller.signal }
        );

        const data = response.data;

        if (
          !Number.isSafeInteger(data.total_reviews) ||
          data.total_reviews < 0 ||
          !Number.isFinite(Number(data.average_rating)) ||
          Number(data.average_rating) < 0 ||
          Number(data.average_rating) > 5
        ) {
          throw new Error("Invalid review statistics");
        }

        if (active) {
          setStats(data);
          setError(false);
        }
      } catch (err) {
        if (active) {
          console.error("Community review stats:", err);
          setError(true);
        }
      } finally {
        loading = false;
      }
    }

    loadReviews();

    const interval = setInterval(loadReviews, 60000);

    return () => {
      active = false;
      controller.abort();
      clearInterval(interval);
    };
  }, []);

  const total = Number(stats?.total_reviews || 0);
  const average = Number(stats?.average_rating || 0);

  const positiveCount =
    Number(stats?.rating_counts?.["4"] || 0) +
    Number(stats?.rating_counts?.["5"] || 0);

  const positivePercentage =
    total > 0
      ? Math.round((positiveCount / total) * 100)
      : 0;

  const gaugePercentage = Math.min(
    100,
    Math.max(0, (average / 5) * 100)
  );

  return (
    <section
      className="fki-card fki-community-meter"
      id="community"
    >
      <div className="fki-community-heading">
        <h2>
          <Star />
          Community satisfaction
        </h2>

        <span className="fki-community-live">
          {error
            ? "Unavailable"
            : stats
              ? "Live reviews"
              : "Loading"}
        </span>
      </div>

      <div className="fki-community-body">

        {/* RATING METER */}

        <div className="fki-community-gauge">
          <svg
            viewBox="0 0 180 115"
            role="img"
            aria-label={
              total > 0
                ? `Average rating ${average.toFixed(1)} out of 5`
                : "No ratings available"
            }
          >
            <path
              d="M 18 92 A 72 72 0 0 1 162 92"
              fill="none"
              stroke="rgba(255,255,255,0.09)"
              strokeWidth="11"
              strokeLinecap="round"
            />

            {total > 0 && (
              <path
                className="fki-gauge-progress"
                d="M 18 92 A 72 72 0 0 1 162 92"
                fill="none"
                stroke="#efa453"
                strokeWidth="11"
                strokeLinecap="round"
                pathLength="100"
                strokeDasharray={`${gaugePercentage} 100`}
              />
            )}

            <text
              x="90"
              y="72"
              textAnchor="middle"
              className="fki-gauge-value"
            >
              {total > 0 ? average.toFixed(1) : "—"}
            </text>

            <text
              x="90"
              y="91"
              textAnchor="middle"
              className="fki-gauge-label"
            >
              out of 5
            </text>
          </svg>

          <small>Average community rating</small>
        </div>

        {/* REVIEW METRICS */}

        <div className="fki-community-numbers">

          <div>
            <span>Total reviews</span>
            <strong>
              {stats ? total.toLocaleString("en-IN") : "—"}
            </strong>
          </div>

          <div>
            <span>Positive reviews</span>
            <strong className="fki-positive">
              {total > 0 ? `${positivePercentage}%` : "—"}
            </strong>
          </div>

          <div>
            <span>Reviewable features</span>
            <strong>4</strong>
          </div>

          <small>Positive reviews: 4 or 5 stars.</small>
        </div>

      </div>

      {/* RATING DISTRIBUTION */}

      {total > 0 && (
        <div className="fki-community-distribution">
          {[5, 4, 3, 2, 1].map(rating => {
            const count = Number(
              stats?.rating_counts?.[rating] || 0
            );

            const percentage = (count / total) * 100;

            return (
              <div
                className="fki-rating-row"
                key={rating}
              >
                <span>{rating} ★</span>

                <div className="fki-rating-track">
                  <div
                    style={{
                      width: `${percentage}%`
                    }}
                  />
                </div>

                <small>{count}</small>
              </div>
            );
          })}
        </div>
      )}

      <div className="fki-community-footer">
        <small role="status">
          {error
            ? stats
              ? "Refresh failed · showing last available figures"
              : "Review statistics unavailable"
            : !stats
              ? "Loading community feedback…"
              : total === 0
                ? "Awaiting community reviews"
                : "Based on all published reviews"}
        </small>

        <Link to="/community-experiences">
          View reviews <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}