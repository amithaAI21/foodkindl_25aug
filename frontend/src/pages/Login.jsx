
import {
  ArrowRight,
  ChefHat,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { useEffect, useState } from "react";

import {
  Link,
  useNavigate,
  useLocation,
  useSearchParams,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import api from "../api";

import "../styles/login.css";

/* =========================================================
   ERROR MESSAGE
========================================================= */

function errorMessage(err, fallback) {
  const data = err?.response?.data;

  for (const key of [
    "detail",
    "error",
    "message",
    "non_field_errors",
    "email",
    "password",
  ]) {
    if (typeof data?.[key] === "string") {
      return data[key];
    }

    if (
      Array.isArray(data?.[key]) &&
      data[key].length
    ) {
      return String(data[key][0]);
    }
  }

  if (err?.message === "Network Error") {
    return "Unable to connect to the FoodKindl server.";
  }

  return err?.message && !err?.response
    ? err.message
    : fallback;
}

/* =========================================================
   DETERMINE DASHBOARD FROM DJANGO ACCOUNT TYPE
========================================================= */

// Only these member experiences may be selected before login.
// Do not trust arbitrary redirect URLs from navigation state.
const ALLOWED_EXPERIENCE_ROUTES = new Set([
  "/cook-together",
  "/dine-out",
]);

function getLoginDestination(user, requestedDestination) {
  const accountType =
    user?.profile?.account_type ??
    user?.account_type ??
    user?.user?.profile?.account_type ??
    user?.user?.account_type;

  if (accountType === "partner") {
    return "/partner/dashboard";
  }

  if (accountType === "member") {
    return ALLOWED_EXPERIENCE_ROUTES.has(requestedDestination)
      ? requestedDestination
      : "/dashboard";
  }

  throw new Error(
    "Unable to identify your account type. Please contact support."
  );
}

/* =========================================================
   LOGIN COMPONENT
========================================================= */

export default function Login() {
  const {
    login,
    reloadUser,
    isAuthenticated,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  // LandingPage passes the selected experience in router state.
  const requestedDestination = location.state?.from;
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [verificationNeeded, setVerificationNeeded] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const [showPassword, setShowPassword] =
    useState(false);

  const [rememberMe, setRememberMe] =
    useState(false);

  const [authenticated, setAuthenticated] =
    useState(false);

  const email = form.email.trim().toLowerCase();

  const verification = searchParams.get("verified");

  /* =======================================================
     REMEMBER EMAIL
  ======================================================= */

  useEffect(() => {
    const saved = localStorage.getItem(
      "foodkindl_remembered_email"
    );

    if (saved) {
      setForm((previous) => ({
        ...previous,
        email: saved,
      }));

      setRememberMe(true);
    }
  }, []);

  /* =======================================================
     UPDATE FORM
  ======================================================= */

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
    setResendMessage("");
  }

  /* =======================================================
     SAVE REMEMBER-ME PREFERENCE
  ======================================================= */

  function saveRememberedEmail() {
    if (rememberMe) {
      localStorage.setItem(
        "foodkindl_remembered_email",
        email
      );
    } else {
      localStorage.removeItem(
        "foodkindl_remembered_email"
      );
    }
  }

  /* =======================================================
     REDIRECT BASED ON ACCOUNT TYPE
  ======================================================= */

  async function finishLogin(loggedInUser = null) {
    // Prefer the authenticated user returned by login().
    let currentUser = loggedInUser;

    // Retrieve the latest Django profile when needed.
    if (
      !currentUser?.profile?.account_type &&
      !currentUser?.account_type
    ) {
      currentUser = await reloadUser();
    }

    if (!currentUser) {
      throw new Error(
        "Login succeeded, but account information could not be loaded."
      );
    }

    const destination =
      getLoginDestination(currentUser, requestedDestination);

    saveRememberedEmail();

    navigate(destination, {
      replace: true,
    });
  }

  /* =======================================================
     RESEND EMAIL VERIFICATION
     The backend returns the same message for unknown addresses.
  ======================================================= */

  async function resendVerification() {
    if (!email) {
      setResendMessage("Enter your email address above to resend the verification link.");
      return;
    }

    setResendingVerification(true);
    setResendMessage("");
    try {
      await api.post("/auth/email/verification/resend/", { email });
      setResendMessage(
        "If your account is awaiting verification, a new link will be sent. Check Inbox and Spam."
      );
    } catch (err) {
      console.error("FoodKindl verification resend failed:", err?.response?.status || err?.message);
      setResendMessage(
        err?.response?.status === 429
          ? "Too many requests. Please try again later."
          : "Unable to send the verification email right now. Please try again."
      );
    } finally {
      setResendingVerification(false);
    }
  }

  /* =======================================================
     SUBMIT LOGIN
  ======================================================= */

  async function submit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setSubmitting(true);
    setError("");
    setResendMessage("");

    let loggedIn = authenticated;

    try {
      let currentUser = null;

      // First login attempt
      if (!loggedIn) {
        if (!email || !form.password) {
          throw new Error(
            "Enter your email and password."
          );
        }

        currentUser = await login(
          email,
          form.password
        );

        if (
          !localStorage.getItem("foodkindl_access")
        ) {
          throw new Error(
            "Login could not establish an authenticated session."
          );
        }

        loggedIn = true;
        setAuthenticated(true);
      }

      // Redirect member or partner.
      await finishLogin(currentUser);

    } catch (err) {
      const rawCode = err?.response?.data?.code;
      const codes = Array.isArray(rawCode) ? rawCode : [rawCode];
      const needsEmailVerification = codes.includes("email_not_verified");
      setVerificationNeeded(needsEmailVerification);
      console.error("FoodKindl login error:", {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
      });

      if (
        loggedIn &&
        (
          err?.response?.status === 401 ||
          err?.response?.status === 403
        )
      ) {
        setAuthenticated(false);

        setError(
          "Your session was rejected. Please log in again."
        );
      } else {
        setError(
          errorMessage(
            err,
            loggedIn
              ? "You are logged in, but account information could not be loaded. Click Continue to retry."
              : "Unable to log in. Check your details and try again."
          )
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  /* =======================================================
     JSX
  ======================================================= */

  return (
    <main className="foodkindl-login-page">

      {/* BACKGROUND */}

      <div className="login-background-glow login-background-glow-one" />
      <div className="login-background-glow login-background-glow-two" />

      <section className="login-shell">

        {/* LEFT PANEL */}

        <aside className="login-community-panel">
          <div className="login-community-content">

            <div className="login-story-pill">
              <Sparkles size={14} />
              YOUR FOOD COMMUNITY IS WAITING
            </div>

            <h1>
              Welcome back to your{" "}
              <span>food community.</span>
            </h1>

            <p className="login-community-description">
              Continue conversations, discover nearby
              members, respond to Food Invites and
              create your next shared food experience.
            </p>

            <div className="login-community-image-card">
              <img
                src="/images/dynamic.webp"
                alt="People connecting over food with FoodKindl"
                loading="eager"
                decoding="async"
              />
            </div>

          </div>
        </aside>

        {/* RIGHT PANEL */}

        <section className="login-form-panel">
          <div className="login-form-card">

            <div className="login-form-header">

              <div className="login-form-icon">
                <ChefHat size={24} />
              </div>

              <div className="login-eyebrow">
                FOODKINDL CONNECT
              </div>

              <h2>Welcome back</h2>

              <p>
                Log in to continue discovering people,
                Food Invites and shared food experiences.
              </p>

            </div>

            {/* EMAIL VERIFICATION */}

            {verification === "1" && (
              <p
                role="status"
                style={{ marginBottom: 16 }}
              >
                Email verified successfully!
                Please log in to continue.
              </p>
            )}

            {verification === "0" && (
              <div
                className="login-error"
                role="alert"
                style={{ marginBottom: 16 }}
              >
                The verification link is invalid or expired.
                Please request a new link.
              </div>
            )}

            {/* RESEND VERIFICATION — for blocked logins and expired links */}
            {(verificationNeeded || verification === "0") && (
              <div className="login-verification-help" style={{
                padding: "14px 16px",
                marginBottom: 16,
                border: "1px solid rgba(239, 98, 63, 0.5)",
                borderRadius: 12,
                background: "rgba(239, 98, 63, 0.08)",
              }}>
                <strong>Verify your email to unlock FoodKindl</strong>
                <p style={{ margin: "8px 0", fontSize: 13 }}>
                  Check your inbox and Spam folder. If you did not receive a link,
                  enter your email below and request another one.
                </p>
                <button
                  type="button"
                  disabled={resendingVerification || submitting}
                  onClick={resendVerification}
                  style={{
                    background: "#e76b43", color: "white", border: 0,
                    borderRadius: 8, padding: "10px 14px", cursor: "pointer",
                    fontWeight: 700,
                  }}
                >
                  {resendingVerification ? "Sending…" : "Resend verification email"}
                </button>
                {resendMessage && <p role="status" style={{ margin: "10px 0 0", fontSize: 13 }}>
                  {resendMessage}
                </p>}
              </div>
            )}

            {/* LOGIN FORM */}

            <form onSubmit={submit}>

              <label>
                Email address

                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  disabled={
                    submitting || authenticated
                  }
                  onChange={(event) =>
                    updateField(
                      "email",
                      event.target.value
                    )
                  }
                  placeholder="you@example.com"
                />
              </label>

              <label>
                Password

                <div className="login-password-field">

                  <input
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    required={!authenticated}
                    disabled={
                      submitting || authenticated
                    }
                    autoComplete="current-password"
                    value={form.password}
                    onChange={(event) =>
                      updateField(
                        "password",
                        event.target.value
                      )
                    }
                    placeholder="Enter your password"
                  />

                  <button
                    type="button"
                    className="login-password-toggle"
                    onClick={() =>
                      setShowPassword((current) =>
                        !current
                      )
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>

                </div>
              </label>

              {/* REMEMBER / FORGOT */}

              <div className="login-form-options">

                <label className="login-remember-option">

                  <input
                    type="checkbox"
                    className="login-remember-checkbox"
                    checked={rememberMe}
                    disabled={submitting}
                    onChange={(event) =>
                      setRememberMe(
                        event.target.checked
                      )
                    }
                  />

                  <span className="login-remember-text">
                    Remember my email
                  </span>

                </label>

                <Link to="/forgot-password">
                  Forgot password?
                </Link>

              </div>

              {/* ERROR */}

              {error && (
                <div
                  className="login-error"
                  role="alert"
                >
                  {error}
                </div>
              )}

              {/* SUBMIT */}

              <button
                type="submit"
                className="login-submit-button"
                disabled={submitting}
              >
                {submitting
                  ? "Please wait..."
                  : authenticated
                    ? "Continue"
                    : (
                      <>
                        Login to FoodKindl
                        <ArrowRight size={17} />
                      </>
                    )
                }
              </button>

            </form>

            {/* REGISTER */}

            <div className="login-register">

              <span>New to FoodKindl?</span>

              <Link to="/register">
                Create an account
              </Link>

            </div>

            {/* SECURITY */}

            <div className="login-security-note">
              <ShieldCheck size={13} />

              <span>
                Keep your password private.
              </span>
            </div>

          </div>
        </section>

      </section>
    </main>
  );
}
