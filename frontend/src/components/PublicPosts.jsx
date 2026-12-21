
import {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import {
  Globe2,
  Heart,
  MessageCircle,
  RefreshCw,
  ArrowRight,
  MapPin,
  Image as ImageIcon,
} from "lucide-react";

import { Link } from "react-router-dom";

import api from "../api";
import "../styles/public_posts.css";


// ============================================================
// CONFIGURATION
// ============================================================

const API_BASE = (
  import.meta.env.VITE_BACKEND_URL ||
  "https://foodkindl-25aug-uns4.onrender.com"
).replace(/\/+$/, "");

const REFRESH_INTERVAL = 30000;

const MAX_POSTS = 6;

const LATEST_POSTS = 2;


// ============================================================
// MEDIA URL
// ============================================================

function getMediaUrl(path) {
  if (!path || typeof path !== "string") {
    return "";
  }

  if (/^(https?:|blob:)/i.test(path)) {
    return path;
  }

  if (path.startsWith("/.netlify/")) {
    return `${window.location.origin}${path}`;
  }

  return `${API_BASE}/${path.replace(/^\/+/, "")}`;
}


// ============================================================
// AUTHOR NAME
// ============================================================

function getAuthorName(author) {
  const fullName = [
    author?.first_name,
    author?.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    author?.full_name ||
    author?.profile?.full_name ||
    fullName ||
    author?.username ||
    "FoodKindl Member"
  );
}


// ============================================================
// AUTHOR PROFILE IMAGE
// ============================================================

function getAuthorImage(author) {
  return getMediaUrl(
    author?.profile?.profile_image_1_url ||
    author?.profile?.profile_image_1 ||
    author?.profile_image_1_url ||
    author?.profile_image_1 ||
    ""
  );
}


// ============================================================
// POST DATE
// ============================================================

function getPostDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}


// ============================================================
// RANDOMLY SHUFFLE POSTS
// ============================================================

function shufflePosts(posts) {
  const shuffled = [...posts];

  for (
    let i = shuffled.length - 1;
    i > 0;
    i--
  ) {
    const j = Math.floor(
      Math.random() * (i + 1)
    );

    [shuffled[i], shuffled[j]] = [
      shuffled[j],
      shuffled[i],
    ];
  }

  return shuffled;
}


// ============================================================
// SELECT DASHBOARD POSTS
// 2 LATEST POSTS + 4 RANDOM POSTS
// ============================================================

function selectFeedPosts(
  posts,
  previousPostIds = []
) {
  const uniquePosts = [
    ...new Map(
      posts
        .filter(
          (post) =>
            post && post.id != null
        )
        .map((post) => [
          post.id,
          post,
        ])
    ).values(),
  ];

  const sortedPosts = uniquePosts.sort(
    (a, b) =>
      new Date(b.created_at || 0) -
      new Date(a.created_at || 0)
  );

  // Always retain the latest two posts

  const latestPosts = sortedPosts.slice(
    0,
    LATEST_POSTS
  );

  const remainingPosts = sortedPosts.slice(
    LATEST_POSTS
  );

  // Prioritize posts not shown in the previous refresh

  const freshPosts = remainingPosts.filter(
    (post) =>
      !previousPostIds.includes(post.id)
  );

  const previouslyShownPosts =
    remainingPosts.filter(
      (post) =>
        previousPostIds.includes(post.id)
    );

  const randomPosts = [
    ...shufflePosts(freshPosts),
    ...shufflePosts(previouslyShownPosts),
  ].slice(
    0,
    MAX_POSTS - latestPosts.length
  );

  return [
    ...latestPosts,
    ...randomPosts,
  ];
}


// ============================================================
// AUTHOR AVATAR COMPONENT
// ============================================================

function AuthorAvatar({ author }) {
  const authorName = getAuthorName(author);
  const authorImage = getAuthorImage(author);

  const [imageFailed, setImageFailed] =
    useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [authorImage]);

  if (!authorImage || imageFailed) {
    return (
      <div className="cd-feed-avatar-fallback">
        {authorName.charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={authorImage}
      alt={authorName}
      className="cd-feed-avatar"
      loading="lazy"
      onError={() => setImageFailed(true)}
    />
  );
}


// ============================================================
// PUBLIC POSTS COMPONENT
// ============================================================

export default function PublicPosts() {

  const [posts, setPosts] = useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [lastUpdated, setLastUpdated] =
    useState(null);


  // ==========================================================
  // REFERENCES
  // ==========================================================

  const feedRef = useRef(null);

  const isInteracting = useRef(false);

  const isFetching = useRef(false);

  const isMounted = useRef(false);

  const previousPostIds = useRef([]);

  const requestRef = useRef(null);


  // ==========================================================
  // CHECK WHETHER USER IS INTERACTING
  // ==========================================================

  const shouldPauseRefresh = useCallback(
    () => {
      if (document.hidden) {
        return true;
      }

      if (isInteracting.current) {
        return true;
      }

      if (
        feedRef.current?.contains(
          document.activeElement
        )
      ) {
        return true;
      }

      const videos =
        feedRef.current?.querySelectorAll(
          "video"
        ) || [];

      const isVideoPlaying = Array.from(
        videos
      ).some(
        (video) =>
          !video.paused &&
          !video.ended
      );

      return isVideoPlaying;
    },
    []
  );


  // ==========================================================
  // LOAD PUBLIC POSTS
  // ==========================================================

  const loadPosts = useCallback(
    async (silent = false) => {

      if (
        !isMounted.current ||
        isFetching.current
      ) {
        return;
      }

      if (
        silent &&
        shouldPauseRefresh()
      ) {
        return;
      }

      const controller =
        new AbortController();

      requestRef.current = controller;

      isFetching.current = true;

      if (!silent) {
        setLoading(true);
        setError("");
      }

      try {

        const response = await api.get(
          "/posts/",
          {
            signal: controller.signal,
          }
        );

        const data =
          response.data?.results ??
          response.data;

        const postList = Array.isArray(data)
          ? data
          : [];

        if (
          !isMounted.current ||
          controller.signal.aborted
        ) {
          return;
        }

        // Do not replace posts if the user
        // started interacting during the request

        if (
          silent &&
          shouldPauseRefresh()
        ) {
          return;
        }

        const selectedPosts =
          selectFeedPosts(
            postList,
            previousPostIds.current
          );

        previousPostIds.current =
          selectedPosts.map(
            (post) => post.id
          );

        setPosts(selectedPosts);

        setLastUpdated(new Date());

        setError("");

      } catch (err) {

        if (controller.signal.aborted) {
          return;
        }

        console.error(
          "Public posts error:",
          err
        );

        // Preserve existing posts when an
        // automatic refresh fails

        if (
          isMounted.current &&
          !silent
        ) {
          setError(
            "Unable to load food stories."
          );
        }

      } finally {

        if (
          requestRef.current === controller
        ) {
          isFetching.current = false;

          requestRef.current = null;

          if (isMounted.current) {
            setLoading(false);
          }
        }

      }
    },
    [shouldPauseRefresh]
  );


  // ==========================================================
  // INITIAL LOAD + AUTOMATIC REFRESH
  // ==========================================================

  useEffect(() => {

    isMounted.current = true;

    // Load posts immediately

    loadPosts();

    // Automatically refresh every 30 seconds

    const interval = window.setInterval(
      () => {
        loadPosts(true);
      },
      REFRESH_INTERVAL
    );

    // Refresh when the user returns to the tab

    function handleVisibilityChange() {
      if (!document.hidden) {
        loadPosts(true);
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {

      isMounted.current = false;

      window.clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      requestRef.current?.abort();

      requestRef.current = null;

      isFetching.current = false;
    };

  }, [loadPosts]);


  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section className="cd-public-posts">

      {/* =====================================================
          SECTION HEADER
      ===================================================== */}

      <div className="cd-public-posts-header">

        <div>

          <span className="cd-posts-eyebrow">
            FOOD STORIES & COMMUNITY
          </span>

          <h2>Food Stories</h2>

          <p>
            Discover food experiences shared
            by FoodKindl members.
          </p>

          <div className="cd-feed-live-status">

            <span className="cd-feed-live-dot" />

            <span>
              Community feed
            </span>

            <span className="cd-feed-status-divider">
              ·
            </span>

            <span>
              Refreshes every 30s
            </span>

          </div>

        </div>


        {/* HEADER ACTIONS */}

        <div className="cd-feed-header-actions">

          <button
            type="button"
            className="cd-feed-refresh-button"
            onClick={() =>
              loadPosts(false)
            }
            disabled={loading}
            title={
              lastUpdated
                ? `Last updated at ${lastUpdated.toLocaleTimeString()}`
                : "Refresh food stories"
            }
            aria-label="Refresh food stories"
          >
            <RefreshCw
              size={17}
              className={
                loading
                  ? "cd-post-spinner"
                  : ""
              }
            />
          </button>

          <Link
            to="/discover"
            className="cd-posts-view-all"
          >
            View all
            <ArrowRight size={16} />
          </Link>

        </div>

      </div>


      {/* =====================================================
          ERROR MESSAGE
      ===================================================== */}

      {error && (
        <div className="cd-post-error">

          {error}

          <button
            type="button"
            onClick={() =>
              loadPosts(false)
            }
          >
            <RefreshCw size={15} />
            Retry
          </button>

        </div>
      )}


      {/* =====================================================
          LOADING STATE
      ===================================================== */}

      {loading && posts.length === 0 ? (

        <div className="cd-post-loading">

          <RefreshCw
            size={22}
            className="cd-post-spinner"
          />

          Loading food stories...

        </div>

      ) : posts.length === 0 ? (


        /* ===================================================
           EMPTY STATE
        =================================================== */

        <div className="cd-post-empty">

          <ImageIcon size={30} />

          <h3>
            No public food stories yet
          </h3>

          <p>
            Public posts shared by FoodKindl
            members will appear here.
          </p>

        </div>

      ) : (


        /* ===================================================
           PUBLIC FEED
        =================================================== */

        <div
          ref={feedRef}
          className="cd-public-feed"
          onMouseEnter={() => {
            isInteracting.current = true;
          }}
          onMouseLeave={() => {
            isInteracting.current = false;
          }}
        >

          {posts.map((post) => {

            const author =
              post.author || {};

            const authorName =
              getAuthorName(author);

            const image = getMediaUrl(
              post.image_url ||
              post.image
            );

            const video = getMediaUrl(
              post.video_url ||
              post.video
            );

            return (

              <article
                className="cd-public-feed-card"
                key={post.id}
              >

                {/* ===========================================
                    AUTHOR INFORMATION
                =========================================== */}

                <div className="cd-feed-author">

                  <AuthorAvatar
                    author={author}
                  />

                  <div className="cd-feed-author-info">

                    <strong>
                      {authorName}
                    </strong>

                    <span>

                      {getPostDate(
                        post.created_at
                      )}

                      <Globe2 size={12} />

                      Public

                    </span>

                  </div>

                </div>


                {/* ===========================================
                    POST LOCATION
                =========================================== */}

                {post.location_name && (

                  <div className="cd-feed-location">

                    <MapPin size={13} />

                    {post.location_name}

                  </div>

                )}


                {/* ===========================================
                    POST TITLE
                =========================================== */}

                {post.title && (

                  <h3 className="cd-feed-title">

                    {post.title}

                  </h3>

                )}


                {/* ===========================================
                    POST DESCRIPTION
                =========================================== */}

                {post.text && (

                  <p className="cd-feed-text">

                    {post.text}

                  </p>

                )}


                {/* ===========================================
                    POST IMAGE
                =========================================== */}

                {image && (

                  <img
                    src={image}
                    alt={
                      post.title ||
                      "Food experience"
                    }
                    className="cd-feed-image"
                    loading="lazy"
                  />

                )}


                {/* ===========================================
                    POST VIDEO
                =========================================== */}

                {video && (

                  <video
                    src={video}
                    controls
                    playsInline
                    preload="metadata"
                    className="cd-feed-image"
                  />

                )}


                {/* ===========================================
                    POST FOOTER
                =========================================== */}

                <div className="cd-feed-footer">

                  <div className="cd-feed-counts">

                    <span>

                      <Heart size={16} />

                      {post.reaction_count || 0}

                    </span>

                    <span>

                      <MessageCircle size={16} />

                      {post.comment_count || 0}

                    </span>

                  </div>


                  <Link
                    to={`/community/post/${post.id}`}
                    className="cd-feed-details"
                  >

                    View post

                    <ArrowRight size={14} />

                  </Link>

                </div>

              </article>

            );

          })}

        </div>

      )}

    </section>
  );
}
