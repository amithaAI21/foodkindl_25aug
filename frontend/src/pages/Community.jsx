import { useEffect, useRef, useState } from "react";

import {
  ArrowRight,
  Bookmark,
  ChefHat,
  FileText,
  Flame,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  Repeat2,
  Search,
  ShieldCheck,
  Send,
  Share2,
  Sparkles,
  Users,
  Video,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import api from "../api";
import ReportPostButton from "../components/ReportPostButton";
import { useAuth } from "../context/AuthContext";

import "../styles/Community.css";


/* ============================================================
   REACTIONS
============================================================ */
const POSTS_PER_PAGE = 5;

const REACTIONS = [
  {
    value: "like",
    label: "Like",
    emoji: "👍",
  },
  {
    value: "love",
    label: "Love",
    emoji: "❤️",
  },
  {
    value: "haha",
    label: "Haha",
    emoji: "😂",
  },
  {
    value: "wow",
    label: "Wow",
    emoji: "😮",
  },
  {
    value: "sad",
    label: "Sad",
    emoji: "😢",
  },
  {
    value: "angry",
    label: "Angry",
    emoji: "😡",
  },
];


const TRENDING_TOPICS = [
  {
    id: "biryani",
    label: "#Biryani",
    keywords: [
      "biryani",
      "biriyani",
      "hyderabadi biryani",
      "chicken biryani",
      "mutton biryani",
    ],
  },
  {
    id: "home-cooking",
    label: "#HomeCooking",
    keywords: [
      "home cooking",
      "homecooking",
      "home cooked",
      "home-cooked",
      "homemade",
      "home made",
      "recipe",
      "cooked at home",
    ],
  },
  {
    id: "food-walk",
    label: "#FoodWalk",
    keywords: [
      "food walk",
      "foodwalk",
      "food trail",
      "foodtrail",
      "food walking",
    ],
  },
  {
    id: "cafe-hopping",
    label: "#CafeHopping",
    keywords: [
      "cafe",
      "café",
      "coffee",
      "cafe hopping",
      "café hopping",
      "cafehopping",
    ],
  },
  {
    id: "healthy-eats",
    label: "#HealthyEats",
    keywords: [
      "healthy",
      "healthy eats",
      "healthyeats",
      "salad",
      "protein",
      "low calorie",
      "nutrition",
    ],
  },
  {
    id: "desserts",
    label: "#Desserts",
    keywords: [
      "dessert",
      "desserts",
      "cake",
      "ice cream",
      "icecream",
      "sweet",
      "chocolate",
      "pastry",
      "brownie",
    ],
  },
  {
    id: "south-indian",
    label: "#SouthIndian",
    keywords: [
      "south indian",
      "southindian",
      "dosa",
      "idli",
      "vada",
      "sambar",
      "appam",
      "puttu",
      "pongal",
    ],
  },
  {
    id: "street-food",
    label: "#StreetFood",
    keywords: [
      "street food",
      "streetfood",
      "chaat",
      "pani puri",
      "panipuri",
      "vada pav",
      "momos",
      "roll",
      "street eats",
    ],
  },
];

/* ============================================================
   EMPTY FORM
============================================================ */

const VIDEO_MAX_BYTES = 5 * 1024 * 1024;
const VIDEO_MAX_SECONDS = 50;
const VIDEO_LIMIT_MESSAGE = "Please upload a video shorter than 50 seconds and smaller than 5 MB.";

const emptyForm = {
  post_type: "post",
  title: "",
  text: "",
  location_name: "",
  latitude: "",
  longitude: "",
};


/* ============================================================
   COMMUNITY
============================================================ */

export default function Community({
  embedded = false,
}) {
  const PageTag =
    embedded
      ? "div"
      : "main";

  const HeroHeading = embedded ? "h2" : "h1";
  const { user } =
    useAuth();

  const navigate =
    useNavigate();


  /* ==========================================================
     STATE
  ========================================================== */

  const [posts, setPosts] =
    useState([]);

  // Pagination state belongs inside the Community component.
  const [currentPage, setCurrentPage] = useState(1);

  const [myPosts, setMyPosts] =
    useState([]);

  const [reposts, setReposts] =
    useState([]);

  const [form, setForm] =
    useState(emptyForm);

  const [image, setImage] =
    useState(null);

  const [video, setVideo] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [publishing, setPublishing] =
    useState(false);

  const [locating, setLocating] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [moderationAlert, setModerationAlert] = useState(null);
  const moderationStatuses = useRef(new Map());

  function showModerationAlert(post) {
    const reason = post?.moderation_reason || "";
    const offTopic = /foodkindl is exclusively|unrelated to food|not related to food/i.test(reason);
    setModerationAlert({
      title: "Post not published",
      message: offTopic
        ? "FoodKindl is exclusively for food-related content. Please upload a photo, video or post about food, cooking, dining or food experiences."
        : "Your post did not meet our community guidelines. Please revise your content and try again, or contact support if you believe this is a mistake.",
    });
    setSuccess("");
  }

  const [
    openReactionPostId,
    setOpenReactionPostId,
  ] = useState(null);

  const [
    composerOpen,
    setComposerOpen,
  ] = useState(false);

  const [
    activeTab,
    setActiveTab,
  ] = useState("feed");

  const [
    selectedTrendingTopic,
    setSelectedTrendingTopic,
  ] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const composerRef = useRef(null);

  useEffect(() => {
    if (!composerOpen) return;
    composerRef.current?.scrollIntoView({ block: "nearest", behavior: "auto" });
    composerRef.current?.querySelector("input.fk-composer-input, textarea")?.focus({ preventScroll: true });
  }, [composerOpen, form.post_type]);

  const imageInputRef =
    useRef(null);

  const videoInputRef =
    useRef(null);

  const [mediaPreview, setMediaPreview] = useState(null);
  const selectedMedia = image || video;
  const [videoCheck, setVideoCheck] = useState(null);
  const [mediaError, setMediaError] = useState("");
  const [expandedMedia, setExpandedMedia] = useState(null);
  useEffect(() => {
    if (!expandedMedia) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setExpandedMedia(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedMedia]);

  const videoReady = Boolean(video && videoCheck?.file === video && videoCheck.valid);
  const checkingVideo = Boolean(video && videoCheck?.file !== video);

  useEffect(() => {
    if (!video || !composerOpen) return;
    const probe = document.createElement("video");
    const url = URL.createObjectURL(video);
    let active = true;
    let timer;
    const finish = (duration, message) => {
      if (!active) return;
      active = false;
      window.clearTimeout(timer);
      setVideoCheck({ file: video, duration, valid: !message });
      setMediaError(message);
    };
    probe.preload = "metadata";
    probe.onloadedmetadata = () => {
      const duration = probe.duration;
      finish(duration, !Number.isFinite(duration) || duration <= 0
        ? "Video duration could not be verified. Try another video."
        : duration >= VIDEO_MAX_SECONDS ? VIDEO_LIMIT_MESSAGE : "");
    };
    probe.onerror = () => finish(null, "Video could not be read. Try an MP4 or WebM file.");
    timer = window.setTimeout(() => finish(null, "Video duration could not be verified. Try another video."), 15000);
    probe.src = url;
    return () => {
      active = false;
      window.clearTimeout(timer);
      probe.onloadedmetadata = null;
      probe.onerror = null;
      probe.removeAttribute("src");
      probe.load();
      URL.revokeObjectURL(url);
    };
  }, [video, composerOpen]);

  useEffect(() => {
    if (!composerOpen || !selectedMedia) {
      setMediaPreview(null);
      return;
    }
    const url = URL.createObjectURL(selectedMedia);
    setMediaPreview({ file: selectedMedia, url });
    return () => URL.revokeObjectURL(url);
  }, [selectedMedia, composerOpen]);

  function selectMedia(event, kind) {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowed = kind === "image"
      ? ["image/jpeg", "image/png", "image/webp"]
      : ["video/mp4", "video/webm", "video/quicktime"];
    setVideoCheck(null);
    setMediaError("");
    setError("");
    const invalidSize = kind === "video"
      ? file.size >= VIDEO_MAX_BYTES || file.size === 0
      : file.size > 5 * 1024 * 1024;
    if (!allowed.includes(file.type) || invalidSize) {
      setMediaError(kind === "video"
        ? (!allowed.includes(file.type) ? "Choose an MP4, WebM or MOV video." : VIDEO_LIMIT_MESSAGE)
        : "Select a supported image file no larger than 5 MB.");
      setImage(null);
      setVideo(null);
      clearFileInputs();
      return;
    }
    setImage(kind === "image" ? file : null);
    setVideo(kind === "video" ? file : null);
  }

  function removeMedia() {
    setVideoCheck(null);
    setMediaError("");
    setImage(null);
    setVideo(null);
    clearFileInputs();
  }



  /* ==========================================================
     MEDIA HELPERS
  ========================================================== */

  const API_BASE = (
    import.meta.env.VITE_BACKEND_URL ||
    "https://foodkindl-25aug-uns4.onrender.com"
  ).replace(/\/+$/, "");


  function getMediaUrl(path) {
    if (!path) {
      return "";
    }

    if (
      path.startsWith("http://") ||
      path.startsWith("https://") ||
      path.startsWith("blob:")
    ) {
      return path;
    }

    if (
      path.startsWith("/.netlify/")
    ) {
      return `${window.location.origin}${path}`;
    }

    return `${API_BASE}${path}`;
  }


  function getAuthorName(author) {
    return (
      author?.full_name ||

      [
        author?.first_name,
        author?.last_name,
      ]
        .filter(Boolean)
        .join(" ") ||

      "FoodKindl Member"
    );
  }


  function getAuthorInitial(author) {
    return getAuthorName(author)
      .charAt(0)
      .toUpperCase();
  }


  function getAuthorImage(author) {
    return getMediaUrl(
      author
        ?.profile
        ?.profile_image_1_url ||

      author
        ?.profile
        ?.profile_image_1
    );
  }


  /* ==========================================================
     UPDATE POST EVERYWHERE
  ========================================================== */

  function updatePost(
    postId,
    updates
  ) {
    setPosts(
      (currentPosts) =>
        currentPosts.map(
          (post) =>
            post.id === postId
              ? {
                  ...post,
                  ...updates,
                }
              : post
        )
    );

    setMyPosts(
      (currentPosts) =>
        currentPosts.map(
          (post) =>
            post.id === postId
              ? {
                  ...post,
                  ...updates,
                }
              : post
        )
    );

    setReposts(
      (currentReposts) =>
        currentReposts.map(
          (repost) => {
            if (
              repost
                .original_post
                ?.id !== postId
            ) {
              return repost;
            }

            return {
              ...repost,

              original_post: {
                ...repost.original_post,
                ...updates,
              },
            };
          }
        )
    );
  }


  /* ==========================================================
     ERROR PARSER
  ========================================================== */

  function getErrorMessage(data) {
    if (!data) {
      return "The request could not be completed.";
    }

    if (
      typeof data === "string"
    ) {
      return data;
    }

    const firstValue =
      Object.values(data)
        .flat()
        .find(Boolean);

    return (
      data?.post_type?.[0] ||
      data?.title?.[0] ||
      data?.text?.[0] ||
      data?.image_url?.[0] ||
      data?.video_url?.[0] ||
      data?.image?.[0] ||
      data?.video?.[0] ||
      data?.location_name?.[0] ||
      data?.reaction_type?.[0] ||
      data?.message?.[0] ||
      data?.non_field_errors?.[0] ||
      data?.detail ||
      firstValue ||
      "The request could not be completed."
    );
  }


  /* ==========================================================
     LOAD POSTS
  ========================================================== */

  async function loadPosts() {
    try {
      const response =
        await api.get(
          "/posts/"
        );

      const postList =
        response.data?.results ||
        response.data;

      setPosts(
        Array.isArray(postList)
          ? postList
          : []
      );
    } catch (requestError) {
      console.error(
        "Unable to load posts:",
        requestError
          .response
          ?.data ||
          requestError
      );

      setError(
        requestError
          .response
          ?.data
          ?.detail ||
          "Community posts could not be loaded."
      );
    }
  }


  async function loadMyPosts() {
    try {
      const response =
        await api.get(
          "/posts/my-posts/"
        );

      const postList =
        response.data?.results ||
        response.data;

      const incoming = Array.isArray(postList) ? postList : [];

      // A rejection arrives asynchronously from the Python worker. Show one
      // friendly notification per transition, not a rejected blank post card.
      for (const post of incoming) {
        const id = String(post.id);
        const previous = moderationStatuses.current.get(id);
        const marker = `foodkindl:moderation-rejected:${id}`;
        if (post.moderation_status === "pending_review") {
          try { sessionStorage.removeItem(marker); } catch { /* storage optional */ }
        }
        if (post.moderation_status === "rejected" &&
            previous !== "rejected") {
          let alreadyShown = false;
          try { alreadyShown = sessionStorage.getItem(marker) === "1"; } catch { /* optional */ }
          if (!alreadyShown) {
            showModerationAlert(post);
            try { sessionStorage.setItem(marker, "1"); } catch { /* optional */ }
          }
        }
        moderationStatuses.current.set(id, post.moderation_status);
      }

      setMyPosts(incoming);
    } catch (requestError) {
      console.error(
        "Unable to load my posts:",
        requestError
          .response
          ?.data ||
          requestError
      );
    }
  }


  async function loadReposts() {
    try {
      const response =
        await api.get(
          "/posts/reposts/"
        );

      const repostList =
        response.data?.results ||
        response.data;

      setReposts(
        Array.isArray(
          repostList
        )
          ? repostList
          : []
      );
    } catch (requestError) {
      console.error(
        "Unable to load reposts:",
        requestError
          .response
          ?.data ||
          requestError
      );
    }
  }


  async function loadCommunity() {
    setLoading(true);
    setError("");

    await Promise.all([
      loadPosts(),
      loadMyPosts(),
      loadReposts(),
    ]);

    setLoading(false);
  }


  useEffect(() => {
    loadCommunity();
  }, []);

  const hasQueuedPosts = myPosts.some(
    (post) => post.moderation_status === "pending_review" &&
      ["Queued for automated review.", "Automatic review in progress."].includes(post.moderation_reason)
  );

  useEffect(() => {
    if (!hasQueuedPosts) return;
    const timer = window.setInterval(() => { loadMyPosts(); }, 10000);
    return () => window.clearInterval(timer);
  }, [hasQueuedPosts]);


  /* ==========================================================
     PUBLISHER HELPERS
  ========================================================== */

  function clearFileInputs() {
    if (
      imageInputRef.current
    ) {
      imageInputRef.current.value =
        "";
    }

    if (
      videoInputRef.current
    ) {
      videoInputRef.current.value =
        "";
    }
  }


  function resetPublisher() {
    setVideoCheck(null);
    setMediaError("");
    setForm(emptyForm);

    setImage(null);
    setVideo(null);

    setComposerOpen(false);

    clearFileInputs();
  }


  function selectPostType(
    postType
  ) {
    setForm(
      (previous) => ({
        ...emptyForm,

        location_name:
          previous.location_name,

        latitude:
          previous.latitude,

        longitude:
          previous.longitude,

        post_type:
          postType,
      })
    );

    setComposerOpen(true);
    setVideoCheck(null);
    setMediaError("");

    setImage(null);
    setVideo(null);

    setError("");
    setSuccess("");

    clearFileInputs();
  }


  const articleTitleLength = Array.from(form.title).length;
  const articleLength = Array.from(form.text).length;
  const articleWords = form.text.trim() ? form.text.trim().split(/\s+/).length : 0;
  const articleTooLong = form.post_type === "article" && (articleTitleLength > 150 || articleLength > 10000);

  function validateBeforeSubmit() {
    if (form.post_type === "article" && articleTitleLength > 150) return "Article title must not exceed 150 characters.";
    if (form.post_type === "article" && articleLength > 10000) return "Article must not exceed 10,000 characters.";
    if (image && image.size > 5 * 1024 * 1024) {
      return "Image must be smaller than 5 MB.";
    }
    if (video && video.size >= VIDEO_MAX_BYTES) return VIDEO_LIMIT_MESSAGE;
    if (form.post_type === "video" && !videoReady) {
      return mediaError || (checkingVideo ? "Checking video duration. Please wait." : "Please select a valid video.");
    }

    const title =
      form.title.trim();

    const text =
      form.text.trim();

    if (
      form.post_type ===
        "article" &&
      !title
    ) {
      return "Please enter an article title.";
    }

    if (
      [
        "post",
        "article",
      ].includes(
        form.post_type
      ) &&
      !text
    ) {
      return "Please enter some content.";
    }

    if (
      form.post_type ===
        "image" &&
      !image
    ) {
      return "Please select an image.";
    }

    if (
      form.post_type ===
        "video" &&
      !video
    ) {
      return "Please select a video.";
    }

    return "";
  }


  /* ==========================================================
     CREATE POST
  ========================================================== */

  async function createPost(
    event
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const validationError =
      validateBeforeSubmit();

    if (validationError) {
      setError(
        validationError
      );

      return;
    }

    setPublishing(true);

    try {
      const formData =
        new FormData();

      formData.append(
        "post_type",
        form.post_type
      );

      formData.append(
        "title",
        form.title.trim()
      );

      formData.append(
        "text",
        form.text.trim()
      );

      formData.append(
        "location_name",
        form.location_name.trim()
      );

      if (form.latitude) {
        formData.append(
          "latitude",
          form.latitude
        );
      }

      if (form.longitude) {
        formData.append(
          "longitude",
          form.longitude
        );
      }

      // Submit directly to Django's private moderation storage.
      // The worker publishes the exact reviewed media only after checks pass.
      if (image) formData.append("image", image, image.name);
      if (video) formData.append("video", video, video.name);

      const response =
        await api.post(
          "/posts/",
          formData
        );

      console.log(
        "POST SAVE SUCCESS:",
        response.status,
        response.data
      );

      const publishedType =
        form.post_type ===
        "article"
          ? "Article"
          : form.post_type ===
              "image"
            ? "Image"
            : form.post_type ===
                "video"
              ? "Video"
              : "Post";

      resetPublisher();

      const moderationStatus = response.data?.moderation_status;
      const id = String(response.data?.id || "");
      if (id) moderationStatuses.current.set(id, moderationStatus);
      if (moderationStatus === "published") {
        setSuccess(`${publishedType} published successfully.`);
      } else if (moderationStatus === "rejected") {
        showModerationAlert(response.data);
        try {
          sessionStorage.setItem(`foodkindl:moderation-rejected:${id}`, "1");
        } catch { /* optional */ }
      } else {
        setSuccess(`${publishedType} queued for automatic AI review. Refresh My Posts to see the status.`);
      }

      await loadCommunity();
    } catch (requestError) {
      console.error(
        "Unable to publish content:",
        requestError
          .response
          ?.data ||
          requestError
      );

      if (
        requestError instanceof
          Error &&
        !requestError.response
      ) {
        setError(
          requestError.message
        );
      } else {
        setError(
          getErrorMessage(
            requestError
              .response
              ?.data
          )
        );
      }
    } finally {
      setPublishing(false);
    }
  }


  /* ==========================================================
     LOCATION
  ========================================================== */

  async function addCurrentLocation() {
  setError("");
  setSuccess("");

  if (!navigator.geolocation) {
    setError("Location services are not supported by this browser.");
    return;
  }

  setLocating(true);

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const latitude = Number(position.coords.latitude).toFixed(6);
      const longitude = Number(position.coords.longitude).toFixed(6);

      // Save GPS coordinates immediately.
      setForm((previous) => ({
        ...previous,
        latitude,
        longitude,
      }));

      try {
        // Your Django backend should proxy this lookup so that
        // the Geoapify API key remains on the server.
        const response = await api.get("/geo/reverse/", {
          params: {
            lat: latitude,
            lon: longitude,
          },
        });

        const locationName =
          response.data?.location_name ||
          [response.data?.suburb, response.data?.city]
            .filter(Boolean)
            .join(", ");

        if (locationName) {
          setForm((previous) => ({
            ...previous,
            location_name: locationName,
          }));

          setSuccess(`Location added: ${locationName}`);
        } else {
          setSuccess(
            "Coordinates added. Please enter your area or city manually."
          );
        }
      } catch (error) {
        console.error("Reverse geocoding failed:", error);

        setSuccess(
          "Coordinates added. Please enter your area or city manually."
        );
      } finally {
        setLocating(false);
      }
    },
    (error) => {
      console.error("Geolocation failed:", error);

      setError(
        error.code === 1
          ? "Location permission denied. Please allow location access."
          : "Unable to detect your location. Enter your area manually."
      );

      setLocating(false);
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000,
    }
  );
}


  /* ==========================================================
     REACTIONS
  ========================================================== */

  async function reactToPost(
    event,
    post,
    reactionType
  ) {
    event.preventDefault();
    event.stopPropagation();

    setOpenReactionPostId(
      null
    );

    try {
      if (
        post.my_reaction ===
        reactionType
      ) {
        const response =
          await api.delete(
            `/posts/${post.id}/remove_reaction/`
          );

        updatePost(
          post.id,
          {
            my_reaction:
              response.data
                .my_reaction,

            reaction_count:
              response.data
                .reaction_count,

            reaction_summary:
              response.data
                .reaction_summary,
          }
        );

        return;
      }

      const response =
        await api.post(
          `/posts/${post.id}/react/`,
          {
            reaction_type:
              reactionType,
          }
        );

      updatePost(
        post.id,
        {
          my_reaction:
            response.data
              .my_reaction,

          reaction_count:
            response.data
              .reaction_count,

          reaction_summary:
            response.data
              .reaction_summary,
        }
      );
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError
            .response
            ?.data
        )
      );
    }
  }


  /* ==========================================================
     SAVE
  ========================================================== */

  async function toggleSave(
    event,
    post
  ) {
    event.preventDefault();
    event.stopPropagation();

    try {
      const response =
        await api.post(
          `/posts/${post.id}/toggle_save/`
        );

      updatePost(
        post.id,
        {
          saved_by_me:
            response.data.saved,
        }
      );

      setSuccess(
        response.data.saved
          ? "Post saved successfully."
          : "Post removed from saved posts."
      );
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError
            .response
            ?.data
        )
      );
    }
  }


  /* ==========================================================
     REPOST
  ========================================================== */

  async function shareToCommunity(
    event,
    post
  ) {
    event.preventDefault();
    event.stopPropagation();

    const message =
      window.prompt(
        "Add your thoughts to this repost (optional):",
        ""
      );

    if (message === null) {
      return;
    }

    try {
      const response =
        await api.post(
          `/posts/${post.id}/share_to_community/`,
          {
            message:
              message.trim(),
          }
        );

      updatePost(
        post.id,
        {
          community_share_count:
            (
              post.community_share_count ||
              0
            ) + 1,

          share_count:
            (
              post.share_count ||
              0
            ) + 1,
        }
      );

      setSuccess(
        "Post reposted successfully."
      );

      await loadReposts();

      if (
        response.data
          ?.shared_by
          ?.id === user?.id
      ) {
        await loadMyPosts();
      }
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError
            .response
            ?.data
        )
      );
    }
  }


  /* ==========================================================
     EXTERNAL SHARE
  ========================================================== */

  async function shareExternally(
    event,
    post
  ) {
    event.preventDefault();
    event.stopPropagation();

    const shareUrl =
      `${window.location.origin}/community/post/${post.id}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title:
            post.title ||
            "FoodKindl community post",

          text:
            post.text ||
            "View this FoodKindl post.",

          url:
            shareUrl,
        });
      } else {
        await navigator
          .clipboard
          .writeText(
            shareUrl
          );

        setSuccess(
          "Post link copied successfully."
        );
      }
    } catch (shareError) {
      if (
        shareError?.name !==
        "AbortError"
      ) {
        console.error(
          "Unable to share:",
          shareError
        );
      }
    }
  }


  /* ==========================================================
     UNIQUE VIEW
  ========================================================== */

  async function recordUniqueView(
    post
  ) {
    if (!post?.id || (post.moderation_status &&
        post.moderation_status !== "published")) return;
    const storageKey =
      `foodkindl-view-${post.id}`;

    if (
      sessionStorage
        .getItem(
          storageKey
        )
    ) {
      return;
    }

    sessionStorage.setItem(
      storageKey,
      "true"
    );

    try {
      const response =
        await api.post(
          `/posts/${post.id}/record_view/`
        );

      updatePost(
        post.id,
        {
          unique_view_count:
            response.data
              .unique_view_count,
        }
      );
    } catch (requestError) {
      sessionStorage
        .removeItem(
          storageKey
        );
    }
  }


  /* ==========================================================
     MESSAGE
  ========================================================== */

  function openDirectMessage(
    event,
    member
  ) {
    event.preventDefault();
    event.stopPropagation();

    setError("");
    setSuccess("");

    if (!member?.id) {
      setError(
        "This member is unavailable for messaging."
      );

      return;
    }

    if (
      member.id ===
      user?.id
    ) {
      setError(
        "You cannot message yourself."
      );

      return;
    }

    window.dispatchEvent(
      new CustomEvent(
        "foodkindl:open-chat",
        {
          detail: {
            member,
          },
        }
      )
    );
  }


  /* ==========================================================
     OPEN POST
  ========================================================== */

  function openPost(post) {
    recordUniqueView(post);

    navigate(
      `/community/post/${post.id}`
    );
  }


  /* ==========================================================
     DISPLAY HELPERS
  ========================================================== */

  function getReactionEmoji(
    reactionType
  ) {
    return (
      REACTIONS.find(
        (reaction) =>
          reaction.value ===
          reactionType
      )?.emoji ||
      "♡"
    );
  }


  function getReactionLabel(
    reactionType
  ) {
    if (!reactionType) {
      return "Love";
    }

    return (
      REACTIONS.find(
        (reaction) =>
          reaction.value ===
          reactionType
      )?.label ||
      "React"
    );
  }


  function formatRelativeTime(
    dateValue
  ) {
    if (!dateValue) {
      return "";
    }

    const date =
      new Date(
        dateValue
      );

    const diffInSeconds =
      Math.max(
        0,
        Math.floor(
          (
            Date.now() -
            date.getTime()
          ) /
            1000
        )
      );

    if (
      diffInSeconds < 60
    ) {
      return "Just now";
    }

    const minutes =
      Math.floor(
        diffInSeconds / 60
      );

    if (minutes < 60) {
      return `${minutes}m`;
    }

    const hours =
      Math.floor(
        minutes / 60
      );

    if (hours < 24) {
      return `${hours}h`;
    }

    const days =
      Math.floor(
        hours / 24
      );

    if (days < 7) {
      return `${days}d`;
    }

    return date.toLocaleDateString(
      undefined,
      {
        day: "numeric",

        month: "short",

        year:
          date.getFullYear() !==
          new Date().getFullYear()
            ? "numeric"
            : undefined,
      }
    );
  }


  function getPostTypeLabel(
    postType
  ) {
    if (
      postType ===
      "article"
    ) {
      return "Article";
    }

    if (
      postType ===
      "video"
    ) {
      return "Video";
    }

    if (
      postType ===
      "image"
    ) {
      return "Photo";
    }

    return "Post";
  }


  /* ==========================================================
     FEED DATA
  ========================================================== */

  const savedPosts =
    posts.filter(
      (post) =>
        post.saved_by_me
    );


  const normalFeedItems =
    posts.map(
      (post) => ({
        itemType: "post",

        createdAt:
          post.created_at,

        post,
      })
    );


  const repostFeedItems =
    reposts
      .filter(
        (repost) =>
          repost.original_post
      )
      .map(
        (repost) => ({
          itemType:
            "repost",

          createdAt:
            repost.created_at,

          repost,

          post:
            repost.original_post,
        })
      );


  const combinedFeed = [
    ...normalFeedItems,
    ...repostFeedItems,
  ].sort(
    (first, second) =>
      new Date(
        second.createdAt
      ) -
      new Date(
        first.createdAt
      )
  );


  const baseVisibleFeed =
    activeTab === "feed"
      ? combinedFeed
      : activeTab === "saved"
        ? savedPosts.map((post) => ({
            itemType: "post",
            createdAt: post.created_at,
            post,
          }))
        : myPosts.filter((post) => post.moderation_status !== "rejected").map((post) => ({
            itemType: "post",
            createdAt: post.created_at,
            post,
          }));

  const query = searchQuery.trim().toLowerCase();
  const visibleFeed = baseVisibleFeed.filter((item) => {
    const post = item?.post;
    if (!post) return false;
    const searchableText = [
      post.title, post.text, post.location_name, post.post_type,
      getAuthorName(post.author),
      Array.isArray(post.tags) ? post.tags.join(" ") : post.tags || "",
    ].filter(Boolean).join(" ").toLowerCase();
    const topicMatches = !selectedTrendingTopic ||
      selectedTrendingTopic.keywords.some(keyword => searchableText.includes(keyword.toLowerCase()));
    const searchMatches = !query || query.split(/\s+/).every(word => searchableText.includes(word));
    return topicMatches && searchMatches;
  });

  const totalPages = Math.ceil(
  visibleFeed.length / POSTS_PER_PAGE
);

const startIndex = (currentPage - 1) * POSTS_PER_PAGE;

const paginatedFeed = visibleFeed.slice(
  startIndex,
  startIndex + POSTS_PER_PAGE
);

const pageNumbers = Array.from(
  { length: totalPages },
  (_, index) => index + 1
);

useEffect(() => {
  setCurrentPage(1);
}, [searchQuery, selectedTrendingTopic, activeTab]);


  /* ==========================================================
     POST CARD
  ========================================================== */

  function renderFeedCard(
    item
  ) {
    const isRepost =
      item.itemType ===
      "repost";

    const repost =
      isRepost
        ? item.repost
        : null;

    const post =
      item.post;

    if (!post) {
      return null;
    }

    const unpublished = Boolean(post.moderation_status &&
      post.moderation_status !== "published");

    const authorName =
      getAuthorName(
        post.author
      );

    const authorImage =
      getAuthorImage(
        post.author
      );

    return (
      <article
        className="fk-feed-card"
        key={
          isRepost
            ? `repost-${repost.id}`
            : `post-${post.id}`
        }
        role="button"
        tabIndex={0}
        onClick={() =>
          openPost(post)
        }
      >

        {isRepost && (
          <div className="fk-repost-header">
            <Repeat2
              size={15}
            />

            <strong>
              {getAuthorName(
                repost.shared_by
              )}
            </strong>

            <span>
              reposted this
            </span>
          </div>
        )}


        {isRepost &&
          repost.message && (
            <div className="fk-repost-message">
              {repost.message}
            </div>
          )}


        <header className="fk-post-author-row">

          <div className="fk-post-author">

            <div className="fk-avatar-shell">

              {authorImage ? (
                <img
                  src={
                    authorImage
                  }
                  alt={
                    authorName
                  }
                  className="fk-avatar"
                />
              ) : (
                <div className="fk-avatar fk-avatar-fallback">
                  {getAuthorInitial(
                    post.author
                  )}
                </div>
              )}

            </div>


            <div className="fk-author-copy">

              <strong>
                {authorName}
              </strong>

              <div className="fk-post-meta">

                <span>
                  {formatRelativeTime(
                    post.created_at
                  )}
                </span>

                <i>•</i>

                <span>
                  {getPostTypeLabel(
                    post.post_type
                  )}
                </span>

              </div>

            </div>

          </div>


          {post.author?.id !==
            user?.id && (

            <button
              type="button"
              className="fk-message-button"
              onClick={
                (event) =>
                  openDirectMessage(
                    event,
                    post.author
                  )
              }
            >
              <MessageCircle
                size={17}
              />

              <span>
                Message
              </span>
            </button>

          )}

        </header>


        {post.location_name && (
          <div className="fk-post-location">
            <MapPin
              size={14}
            />

            <span>
              {
                post.location_name
              }
            </span>
          </div>
        )}


        {post.title && (
          <h2 className="fk-post-title">
            {post.title}
          </h2>
        )}


        {post.text && (
          <p className="fk-post-text">

            {post.text.length >
            500
              ? `${post.text.slice(
                  0,
                  500
                )}...`
              : post.text}

          </p>
        )}


        {(post.image_url ||
          post.image) && (

          <div className="fk-post-media">
            <button
              type="button"
              className="fk-media-thumbnail-button"
              aria-label={`View image: ${post.title || "FoodKindl community post"}`}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setExpandedMedia({
                  type: "image",
                  url: getMediaUrl(post.image_url || post.image),
                  alt: post.title || "FoodKindl community post",
                });
              }}
              style={{
                display: "block",
                width: "min(100%, 280px)",
                padding: 0,
                border: 0,
                borderRadius: 12,
                overflow: "hidden",
                background: "transparent",
                cursor: "zoom-in",
              }}
            >
              <img
                src={getMediaUrl(post.image_url || post.image)}
                alt={post.title || "FoodKindl community post"}
                className="fk-post-image"
                loading="lazy"
                style={{
                  display: "block",
                  width: "100%",
                  height: 180,
                  maxHeight: 180,
                  objectFit: "cover",
                  borderRadius: 12,
                }}
              />
            </button>
          </div>
        )}


        {(post.video_url ||
          post.video) && (

          <div className="fk-post-media">
            <button
              type="button"
              className="fk-media-thumbnail-button"
              aria-label={`Play video: ${post.title || "FoodKindl community video"}`}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                recordUniqueView(post);
                setExpandedMedia({
                  type: "video",
                  url: getMediaUrl(post.video_url || post.video),
                  alt: post.title || "FoodKindl community video",
                });
              }}
              style={{
                position: "relative",
                display: "block",
                width: "min(100%, 280px)",
                height: 180,
                padding: 0,
                border: 0,
                borderRadius: 12,
                overflow: "hidden",
                background: "#111",
                cursor: "zoom-in",
              }}
            >
              <video
                src={getMediaUrl(post.video_url || post.video)}
                className="fk-post-video"
                muted
                playsInline
                preload="metadata"
                tabIndex={-1}
                aria-hidden="true"
                style={{
                  display: "block",
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  pointerEvents: "none",
                }}
              />
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  transform: "translate(-50%, -50%)",
                  display: "grid",
                  placeItems: "center",
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  color: "#fff",
                  background: "rgba(0,0,0,.65)",
                  fontSize: 22,
                }}
              >
                ▶
              </span>
            </button>
          </div>
        )}


        <div className="fk-post-stats">

          <span>
            <Heart
              size={16}
            />
            {
              post.reaction_count ||
              0
            }
          </span>

          <span>
            <MessageCircle
              size={16}
            />
            {
              post.comment_count ||
              0
            }
          </span>

          <span>
            <span className="fk-eye-symbol">
              ◉
            </span>

            {
              post.unique_view_count ||
              0
            }
          </span>

          <span>
            <Repeat2
              size={16}
            />

            {
              post.community_share_count ||
              0
            }
          </span>

        </div>


        {unpublished && (
          <div className="fk-moderation-status" role="status" style={{
            margin: "10px 0", padding: "10px 12px",
            border: "1px solid currentColor", borderRadius: 8,
            opacity: 0.9
          }}>
            <strong>{post.moderation_status === "rejected"
              ? "Not published — rejected" : "Awaiting moderation"}</strong>
            <p>Your post is being reviewed and is not visible to other members yet.</p>
          </div>
        )}

        {!unpublished && (
        <div className="fk-interaction-bar">

          <div className="fk-reaction-control">

            <button
              type="button"
              className={
                post.my_reaction
                  ? "fk-action-button fk-action-love active"
                  : "fk-action-button fk-action-love"
              }
              onClick={
                (event) => {
                  event.preventDefault();
                  event.stopPropagation();

                  setOpenReactionPostId(
                    openReactionPostId ===
                      post.id
                      ? null
                      : post.id
                  );
                }
              }
            >

              <span className="fk-action-emoji">
                {getReactionEmoji(
                  post.my_reaction
                )}
              </span>

              <span>
                {getReactionLabel(
                  post.my_reaction
                )}
              </span>

            </button>


            {openReactionPostId ===
              post.id && (

              <div
                className="fk-reaction-picker"
                onClick={
                  (event) =>
                    event.stopPropagation()
                }
              >

                {REACTIONS.map(
                  (reaction) => (

                    <button
                      type="button"
                      key={
                        reaction.value
                      }
                      title={
                        reaction.label
                      }
                      className={
                        post.my_reaction ===
                        reaction.value
                          ? "fk-reaction-option selected"
                          : "fk-reaction-option"
                      }
                      onClick={
                        (event) =>
                          reactToPost(
                            event,
                            post,
                            reaction.value
                          )
                      }
                    >

                      <span>
                        {
                          reaction.emoji
                        }
                      </span>

                      <small>
                        {
                          reaction.label
                        }
                      </small>

                    </button>

                  )
                )}

              </div>

            )}

          </div>


          <button
            type="button"
            className="fk-action-button"
            onClick={
              (event) => {
                event.preventDefault();
                event.stopPropagation();

                openPost(post);
              }
            }
          >
            <MessageCircle
              size={20}
            />
            Comment
          </button>


          <button
            type="button"
            className="fk-action-button"
            onClick={
              (event) =>
                shareToCommunity(
                  event,
                  post
                )
            }
          >
            <Repeat2
              size={20}
            />
            Repost
          </button>


          <button
            type="button"
            className="fk-action-button"
            onClick={
              (event) =>
                shareExternally(
                  event,
                  post
                )
            }
          >
            <Share2
              size={20}
            />
            Share
          </button>


          <button
            type="button"
            className={
              post.saved_by_me
                ? "fk-action-button fk-save-action active"
                : "fk-action-button fk-save-action"
            }
            onClick={
              (event) =>
                toggleSave(
                  event,
                  post
                )
            }
          >

            <Bookmark
              size={20}
              fill={
                post.saved_by_me
                  ? "currentColor"
                  : "none"
              }
            />

            {post.saved_by_me
              ? "Saved"
              : "Save"}

          </button>

        </div>
        )}

        {user?.id && post.author?.id &&
          String(post.author.id) !== String(user.id) &&
          post.moderation_status === "published" && (
            <ReportPostButton
              key={`report-${post.id}`}
              postId={post.id}
              onReported={() => Promise.all([loadPosts(), loadReposts()])}
            />
          )}

      </article>
    );
  }


  /* ==========================================================
     JSX
  ========================================================== */

  return (

    <PageTag
      className={
        embedded
          ? "community-page community-page-embedded fkc-editorial"
          : "app-page community-page fkc-editorial"
      }
    >

      {/* ======================================================
          HERO
      ====================================================== */}

      <section className="fk-community-hero" aria-label="FoodKindl community">
        <img className="fkc-hero-photo" src="/images/foodkindl-community-hero.webp" alt="" />
        <div className="fk-hero-copy">
          <div className="fk-hero-label"><ChefHat size={17} aria-hidden="true" /> FoodKindl Community</div>
          <HeroHeading className="fkc-hero-title">Good food.<br />Better <em>together.</em></HeroHeading>
          <p>A place for everyday food discoveries, home-cooked favourites and stories worth sharing.</p>
          <button type="button" className="fk-hero-primary" onClick={() => composerOpen ? composerRef.current?.scrollIntoView({ block: "nearest" }) : selectPostType("post")} aria-expanded={composerOpen}>
            <Send size={18} aria-hidden="true" /> Share a food story <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </section>


      {/* ======================================================
          COMMUNITY TOOLBAR
      ====================================================== */}

      <section className="fk-community-toolbar">

        <nav
          className="fk-community-tabs"
          role="tablist"
          aria-label="Community posts"
        >

          <button
            type="button"
            role="tab"
            aria-selected={
              activeTab ===
              "feed"
            }
            className={
              activeTab ===
              "feed"
                ? "fk-community-tab active"
                : "fk-community-tab"
            }
            onClick={() =>
              setActiveTab(
                "feed"
              )
            }
          >
            <MessageSquare
              size={18}
            />
            Feed
          </button>


          <button
            type="button"
            role="tab"
            aria-selected={
              activeTab ===
              "saved"
            }
            className={
              activeTab ===
              "saved"
                ? "fk-community-tab active"
                : "fk-community-tab"
            }
            onClick={() => { setActiveTab("saved"); setSelectedTrendingTopic(null); }}
          >
            <Bookmark
              size={18}
            />
            Saved
          </button>


          <button
            type="button"
            role="tab"
            aria-selected={
              activeTab ===
              "my-posts"
            }
            className={
              activeTab ===
              "my-posts"
                ? "fk-community-tab active"
                : "fk-community-tab"
            }
            onClick={() => { setActiveTab("my-posts"); setSelectedTrendingTopic(null); }}
          >
            <Users
              size={18}
            />
            My Posts
          </button>

        </nav>


        <div className="fk-toolbar-search">
          <Search size={18} aria-hidden="true" />
          <input type="search" aria-label="Search loaded food stories" placeholder="Search food stories…" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} />
          {searchQuery && <button type="button" className="fkc-clear-search" aria-label="Clear search" onClick={() => setSearchQuery("")}>×</button>}
        </div>

      </section>


      {/* ======================================================
          STATUS
      ====================================================== */}

      {moderationAlert && (
        <div role="alert" style={{
          position: "fixed", top: 18, right: 18, zIndex: 10000,
          width: "min(420px, calc(100vw - 36px))",
          color: "#fff7ed", background: "#251914",
          border: "1px solid #c77652", borderRadius: 14, padding: 16,
          boxShadow: "0 12px 32px rgba(0,0,0,.35)", boxSizing: "border-box",
        }}>
          <div style={{display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between"}}>
            <strong>{moderationAlert.title}</strong>
            <button type="button" aria-label="Dismiss moderation alert"
              onClick={() => setModerationAlert(null)}
              style={{background: "transparent", color: "inherit", border: 0, cursor: "pointer", fontSize: 22, lineHeight: 1}}>
              ×
            </button>
          </div>
          <p style={{margin: "10px 0 0", lineHeight: 1.5}}>{moderationAlert.message}</p>
        </div>
      )}

      {(error ||
        success) && (

        <div className="fk-status-area">

          {error && (
            <div className="fk-alert fk-alert-error">
              {error}
            </div>
          )}

          {success && (
            <div className="fk-alert fk-alert-success">
              {success}
            </div>
          )}

        </div>

      )}


      {/* ======================================================
          CONTENT
      ====================================================== */}

      <section className="fk-community-content">

        {/* ====================================================
            LEFT
        ==================================================== */}

        <div className="fkc-publish-column">

          <section className="fk-create-card">

            <div className="fk-create-user-row">

              <div className="fk-avatar-shell">

                {getAuthorImage(
                  user
                ) ? (

                  <img
                    src={getAuthorImage(
                      user
                    )}
                    alt={getAuthorName(
                      user
                    )}
                    className="fk-avatar"
                  />

                ) : (

                  <div className="fk-avatar fk-avatar-fallback">
                    {getAuthorInitial(
                      user
                    )}
                  </div>

                )}

              </div>


              <div>

                <small>
                  SHARE WITH THE COMMUNITY
                </small>

                <strong>
                  Create a post
                </strong>

              </div>

            </div>


            <button
              type="button"
              className="fk-start-post"
              onClick={() =>
                selectPostType(
                  "post"
                )
              }
            >

              Share your food story,
              experience or recipe...

            </button>


            <div className="fk-quick-actions">

              <button
                type="button"
                onClick={() =>
                  selectPostType(
                    "image"
                  )
                }
              >
                <ImageIcon
                  size={20}
                />
                <span>
                  Photo
                </span>
              </button>


              <button
                type="button"
                onClick={() =>
                  selectPostType(
                    "video"
                  )
                }
              >
                <Video
                  size={20}
                />
                <span>
                  Video
                </span>
              </button>


              <button
                type="button"
                onClick={() =>
                  selectPostType(
                    "article"
                  )
                }
              >
                <FileText
                  size={20}
                />
                <span>
                  Article
                </span>
              </button>


              <button
                type="button"
                className="fk-quick-post"
                onClick={() =>
                  selectPostType(
                    "post"
                  )
                }
              >
                <Send
                  size={19}
                />

                <span>
                  Post
                </span>
              </button>

            </div>

          </section>


          {/* ==================================================
              COMPOSER
          ================================================== */}

          {composerOpen && (

            <form
              className="fk-composer"
              ref={composerRef}
              onSubmit={
                createPost
              }
              encType="multipart/form-data"
            >

              <div className="fk-composer-heading">

                <div>

                  <small>
                    FOODKINDL
                  </small>

                  <strong>

                    {form.post_type ===
                    "article"
                      ? "Write an article"

                      : form.post_type ===
                          "image"
                        ? "Share a photo"

                        : form.post_type ===
                            "video"
                          ? "Share a video"

                          : "Create a post"}

                  </strong>

                </div>


                <button
                  type="button"
                  className="fk-composer-close"
                  onClick={() => {
                    setComposerOpen(false);
                    removeMedia();
                    setError("");
                    setSuccess("");
                  }}
                  aria-label="Close composer"
                >
                  ×
                </button>

              </div>


              {form.post_type ===
                "article" && (

                <>
                <input
                  type="text"
                  aria-label="Article title"
                  aria-describedby="fk-article-title-count"
                  aria-invalid={articleTitleLength > 150}
                  className="fk-composer-input"
                  placeholder="Give your story a title..."
                  value={
                    form.title
                  }
                  onChange={
                    (event) =>
                      setForm(
                        (
                          previous
                        ) => ({
                          ...previous,

                          title:
                            event
                              .target
                              .value,
                        })
                      )
                  }
                  required
                />
                <div id="fk-article-title-count" className={`fk-article-count ${articleTitleLength > 150 ? "is-over" : ""}`}>
                  {articleTitleLength.toLocaleString()} / 150 characters
                </div>
                </>

              )}


              <textarea
                className="fk-composer-textarea"
                placeholder={
                  form.post_type ===
                  "article"
                    ? "Write your food story..."

                    : form.post_type ===
                        "image"
                      ? "Tell us about this photo..."

                      : form.post_type ===
                          "video"
                        ? "Tell us about this video..."

                        : "What's your food story today?"
                }
                value={
                  form.text
                }
                maxLength={form.post_type === "article" ? undefined : 5000}
                aria-describedby={form.post_type === "article" ? "fk-article-content-count" : undefined}
                aria-invalid={form.post_type === "article" && articleLength > 10000}
                onChange={
                  (event) =>
                    setForm(
                      (
                        previous
                      ) => ({
                        ...previous,

                        text:
                          event
                            .target
                            .value,
                      })
                    )
                }
                required={
                  form.post_type ===
                    "post" ||
                  form.post_type ===
                    "article"
                }
              />


              {form.post_type === "article" && (
                <div className="fk-article-meter">
                  <div id="fk-article-content-count" className={`fk-article-count ${articleLength > 10000 ? "is-over" : articleLength >= 9000 ? "is-near" : ""}`}>
                    <span>{articleWords.toLocaleString()} words</span>
                    <span>{articleLength.toLocaleString()} / 10,000 characters</span>
                  </div>
                  <progress max={10000} value={Math.min(articleLength, 10000)} aria-label="Article character usage" />
                  {articleTooLong && <p className="fk-article-error" role="alert">{articleTitleLength > 150 ? "Shorten the title to 150 characters or fewer." : "Shorten the article to 10,000 characters or fewer."}</p>}
                </div>
              )}

              <label className="fk-field">

                <span>
                  <MapPin
                    size={15}
                  />
                  Location
                </span>

                <input
                  type="text"
                  placeholder="Bengaluru, Indiranagar..."
                  value={
                    form.location_name
                  }
                  onChange={
                    (event) =>
                      setForm(
                        (
                          previous
                        ) => ({
                          ...previous,

                          location_name:
                            event
                              .target
                              .value,
                        })
                      )
                  }
                />

              </label>


              <button
                type="button"
                className="fk-location-button"
                onClick={
                  addCurrentLocation
                }
                disabled={
                  locating
                }
              >
                <MapPin
                  size={16}
                />

                {locating
                  ? "Finding location..."
                  : "Use current location"}
              </button>


              {form.latitude &&
                form.longitude && (

                <p className="fk-coordinate-text">
                  Coordinates:{" "}
                  {form.latitude},{" "}
                  {form.longitude}
                </p>

              )}


              {form.post_type ===
                "image" && (

                <label className="fk-upload-field">

                  <span>
                    Upload Photo
                  </span>

                  <input
                    ref={
                      imageInputRef
                    }
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => selectMedia(event, "image")}
                    required
                  />

                </label>

              )}


              {form.post_type ===
                "video" && (

                <label className="fk-upload-field">

                  <span>
                    Upload Video
                  </span>
                  <div className="fk-video-requirements" id="fk-video-requirements">
                    <strong>Video upload requirements</strong>
                    <span>Duration: Less than 50 seconds</span>
                    <span>File size: Less than 5 MB</span>
                    <small>MP4, WebM or MOV</small>
                  </div>

                  <input
                    ref={
                      videoInputRef
                    }
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={(event) => selectMedia(event, "video")}
                    aria-describedby="fk-video-requirements"
                    disabled={publishing}
                    required
                  />

                </label>

              )}


              {mediaError && <p className="fk-video-error" role="alert">{mediaError}</p>}
              {checkingVideo && <p className="fk-video-check" role="status">Checking video duration…</p>}
              {selectedMedia && mediaPreview?.file === selectedMedia && (
                <div style={{ margin: "12px 0", border: "1px solid rgba(180,130,90,.4)", borderRadius: 12, overflow: "hidden", minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "10px 12px" }}>
                    <strong>Media preview</strong>
                    <button type="button" onClick={removeMedia} disabled={publishing} aria-label="Remove selected media" style={{ background: "transparent", color: "inherit", border: "1px solid currentColor", borderRadius: 6, padding: "5px 9px", cursor: "pointer" }}>Remove ×</button>
                  </div>
                  {image ? (
                    <img src={mediaPreview.url} alt="Selected photo preview" style={{ display: "block", width: "100%", maxHeight: 320, objectFit: "contain", background: "#160e09" }} />
                  ) : (
                    <video key={mediaPreview.url} src={mediaPreview.url} controls playsInline preload="metadata" style={{ display: "block", width: "100%", maxHeight: 320, background: "#160e09" }} onError={() => { setVideoCheck({ file: video, valid: false }); setMediaError("This video cannot be previewed in your browser. Try an MP4 or WebM file."); }} />
                  )}
                  <div style={{ padding: "10px 12px", overflowWrap: "anywhere", fontSize: 12 }}>
                    {selectedMedia.name} · {(selectedMedia.size / (1024 * 1024)).toFixed(2)} MB
                    {video && videoCheck?.file === video && Number.isFinite(videoCheck.duration) && ` · ${videoCheck.duration.toFixed(1)} seconds`}
                    <button type="button" disabled={publishing} onClick={() => (image ? imageInputRef : videoInputRef).current?.click()} style={{ display: "block", marginTop: 8, background: "transparent", color: "inherit", border: "1px solid currentColor", borderRadius: 6, padding: "5px 9px", cursor: "pointer" }}>Replace {image ? "photo" : "video"}</button>
                  </div>
                </div>
              )}

              {/* FOODKINDL POSTING GUIDELINE */}
              <div className="fk-post-guideline" role="note">
                <ShieldCheck size={18} aria-hidden="true" />
                <p>
                  <strong>Keep it food-related.</strong>{" "}
                  Share cooking moments, recipes, restaurant
                  discoveries, and experiences that bring
                  people together through food.
                </p>
              </div>


              <button
                type="submit"
                className="fk-publish-button"
                disabled={
                  publishing || articleTooLong || (form.post_type === "video" && !videoReady)
                }
              >

                {publishing
                  ? "Publishing..."
                  : "Share with FoodKindl"}

                {!publishing && (
                  <ArrowRight
                    size={18}
                  />
                )}

              </button>

            </form>

          )}


        </div>
        <div className="fk-feed-column">
          <div className="fk-feed-heading">
            <div>
              <h2>{activeTab === "saved" ? "Saved stories" : activeTab === "my-posts" ? "My posts" : "Community stories"}</h2>
              {selectedTrendingTopic && <p className="fkc-active-topic">Topic: {selectedTrendingTopic.label} <button type="button" onClick={() => setSelectedTrendingTopic(null)}>Clear</button></p>}
            </div>
            <button type="button" className="fkc-refresh" disabled={loading} onClick={loadCommunity} aria-label="Refresh community stories"><RefreshCw size={17} aria-hidden="true" /> Refresh</button>
          </div>

          {loading ? (

            <div className="fk-empty-state">

              <RefreshCw
                size={23}
                className="fk-loading-icon"
              />

              <strong>
                Loading your food community...
              </strong>

            </div>

          ) : visibleFeed.length ===
            0 ? (

            <div className="fk-empty-state">
              <div className="fkc-empty-icon"><ChefHat size={34} aria-hidden="true" /></div>
              <strong>{query
                ? "No matching stories"
                : selectedTrendingTopic
                  ? `No ${selectedTrendingTopic.label} stories yet`
                  : activeTab === "saved"
                    ? "No saved stories yet"
                    : activeTab === "my-posts"
                      ? "Your food story starts here"
                      : "Be the first to share something delicious"}</strong>
              <span>{query
                ? "Try a different dish, place or name."
                : activeTab === "saved"
                  ? "Save the recipes and food discoveries you want to revisit."
                  : "Share a favourite dish, a home-cooked meal or a great local food find."}</span>
              {query ? (
                <button type="button" onClick={() => setSearchQuery("")}>Clear search</button>
              ) : activeTab === "saved" ? (
                <button type="button" onClick={() => setActiveTab("feed")}>Explore the feed</button>
              ) : (
                <button type="button" onClick={() => selectPostType("post")}>Share your story <ArrowRight size={16} aria-hidden="true" /></button>
              )}
            </div>

          ) : (
            <>
              <div className="fk-feed-list">
                {paginatedFeed.map(renderFeedCard)}
              </div>

              {totalPages > 1 && (
  <nav
    className="fk-pagination"
    aria-label="Community feed pages"
  >
    <button
      type="button"
      className="fk-page-button"
      disabled={currentPage === 1}
      onClick={() =>
        setCurrentPage((page) => page - 1)
      }
    >
      Previous
    </button>

    {pageNumbers.map((page) => (
      <button
        type="button"
        key={page}
        className={
          currentPage === page
            ? "fk-page-button active"
            : "fk-page-button"
        }
        aria-current={
          currentPage === page ? "page" : undefined
        }
        onClick={() => {
          setCurrentPage(page);
          document
            .querySelector(".fk-feed-heading")
            ?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
        }}
      >
        {page}
      </button>
    ))}

    <button
      type="button"
      className="fk-page-button"
      disabled={currentPage === totalPages}
      onClick={() =>
        setCurrentPage((page) => page + 1)
      }
    >
      Next
    </button>
              </nav>
              )}
            </>
          )}

        </div>


        {/* ====================================================
            RIGHT
        ==================================================== */}

        <aside className="fk-community-sidebar">

          {/* ==================================================
              CREATE POST
          ================================================== */}



          {/* ==================================================
              TRENDING
          ================================================== */}

          <section className="fk-side-card fk-trending-card">

            <div className="fk-side-heading">

              <div>

                <span className="fk-side-heading-icon">
                  <Flame
                    size={17}
                  />
                </span>

                <strong>
                  Explore food topics
                </strong>

              </div>



            </div>


            <p className="fk-side-description">
              Find stories by your favourite foods and experiences.
            </p>


            <div className="fk-topic-chips">
              {TRENDING_TOPICS.map((topic) => {
                const isActive =
                  selectedTrendingTopic?.id === topic.id;

                return (
                  <button
                    type="button"
                    key={topic.id}
                    className={
                      isActive
                        ? "fk-topic-chip active"
                        : "fk-topic-chip"
                    }
                    aria-pressed={isActive}
                    onClick={() => {
                      setActiveTab("feed");
                      setError("");
                      setSuccess("");
                      setSelectedTrendingTopic(
                        isActive ? null : topic
                      );
                    }}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>

            {selectedTrendingTopic && (
              <div className="fk-trending-selected">
                <span>
                  Showing {selectedTrendingTopic.label}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedTrendingTopic(null)
                  }
                >
                  Clear
                </button>
              </div>
            )}

          </section>


        </aside>

      </section>

      {expandedMedia && (
        <div
          className="fk-media-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={expandedMedia.type === "image" ? "Expanded image" : "Video player"}
          onClick={() => setExpandedMedia(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 20000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            background: "rgba(0, 0, 0, .88)",
          }}
        >
          <button
            type="button"
            aria-label="Close expanded media"
            onClick={() => setExpandedMedia(null)}
            style={{
              position: "absolute",
              top: 16,
              right: 20,
              zIndex: 1,
              width: 44,
              height: 44,
              border: 0,
              borderRadius: "50%",
              color: "#fff",
              background: "rgba(255,255,255,.16)",
              fontSize: 30,
              lineHeight: 1,
              cursor: "pointer",
            }}
          >
            ×
          </button>

          {expandedMedia.type === "image" ? (
            <img
              src={expandedMedia.url}
              alt={expandedMedia.alt}
              onClick={(event) => event.stopPropagation()}
              style={{
                display: "block",
                maxWidth: "min(1100px, 92vw)",
                maxHeight: "88vh",
                width: "auto",
                height: "auto",
                objectFit: "contain",
                borderRadius: 10,
                boxShadow: "0 12px 48px rgba(0,0,0,.45)",
              }}
            />
          ) : (
            <video
              src={expandedMedia.url}
              controls
              autoPlay
              playsInline
              onClick={(event) => event.stopPropagation()}
              style={{
                display: "block",
                width: "min(1100px, 92vw)",
                maxHeight: "88vh",
                background: "#000",
                borderRadius: 10,
              }}
            >
              Your browser does not support video playback.
            </video>
          )}
        </div>
      )}

    </PageTag>
  );
}