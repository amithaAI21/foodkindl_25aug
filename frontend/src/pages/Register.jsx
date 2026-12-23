
// import {
//   ArrowRight,
//   Eye,
//   EyeOff,
//   Mail,
//   Users,
//   Store,
//   ArrowLeft,
//   ChefHat,
// } from "lucide-react";
// import { useRef, useState } from "react";
// import { Link } from "react-router-dom";
// import { useAuth } from "../context/AuthContext";
// import api from "../api";


// function getError(error, fallback) {
//   const data = error?.response?.data;

//   for (const key of [
//     "detail",
//     "full_name",
//     "first_name",
//     "phone_number",
//     "email",
//     "password",
//     "confirm_password",
//     "non_field_errors",
//   ]) {
//     const value = data?.[key];

//     if (typeof value === "string") {
//       return value;
//     }

//     if (Array.isArray(value) && value.length) {
//       return String(value[0]);
//     }
//   }

//   if (error?.message === "Network Error") {
//     return "Unable to connect to the server.";
//   }

//   return error?.message && !error?.response
//     ? error.message
//     : fallback;
// }

// export default function Register() {
//   const { register } = useAuth();
//   const [memberSelected, setMemberSelected] = useState(false);

//   const [form, setForm] = useState({
//     full_name: "",
//     email: "",
//     phone_number: "",
//     password: "",
//     confirm_password: "",
//   });

//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] =
//     useState(false);

//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");
//   const [message, setMessage] = useState("");
//   const [accountCreated, setAccountCreated] = useState(false);
//   const [resending, setResending] = useState(false);
//   const [resendFeedback, setResendFeedback] = useState("");

//   const busy = useRef(false);

//   function handleChange(event) {
//     const { name, value } = event.target;

//     setForm((previous) => ({
//       ...previous,
//       [name]:
//         name === "phone_number"
//           ? value.replace(/\D/g, "").slice(0, 10)
//           : value,
//     }));

//     setError("");
//   }

//   async function handleSubmit(event) {
//     event.preventDefault();

//     if (busy.current || accountCreated) return;

//     const fullName = form.full_name
//       .trim()
//       .replace(/\s+/g, " ");

//     const email = form.email.trim().toLowerCase();
//     const phone = form.phone_number.trim();

//     if (
//       !fullName ||
//       !email ||
//       !phone ||
//       !form.password ||
//       !form.confirm_password
//     ) {
//       setError("Please fill in all required fields.");
//       return;
//     }

//     if (fullName.length < 2) {
//       setError("Please enter your full name.");
//       return;
//     }

//     if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
//       setError("Enter a valid email address.");
//       return;
//     }

//     if (!/^[6-9][0-9]{9}$/.test(phone)) {
//       setError("Enter a valid Indian 10-digit phone number.");
//       return;
//     }

//     if (form.password.length < 8) {
//       setError("Use a password with at least 8 characters.");
//       return;
//     }

//     if (form.password !== form.confirm_password) {
//       setError("Passwords do not match.");
//       return;
//     }

//     busy.current = true;
//     setLoading(true);
//     setError("");
//     setMessage("");

//     try {
//       const result = await register({
//         full_name: fullName,
//         email,
//         phone_number: phone,
//         password: form.password,
//         account_type: "member",
//       });

//       setAccountCreated(true);

//       if (result?.email_sent === false) {
//         setError(
//           result.detail ||
//             "Your account was created, but the verification email could not be sent."
//         );
//       } else if (result?.email_sent === true) {
//         setMessage(
//           "Verification email sent. Open the email and click the verification link before logging in."
//         );
//       } else {
//         setMessage(
//           "Your account was created successfully. Check your inbox and spam folder for the verification email."
//         );
//       }

//       setForm((previous) => ({
//         ...previous,
//         full_name: fullName,
//         email,
//         password: "",
//         confirm_password: "",
//       }));
//     } catch (err) {
//       setError(
//         getError(
//           err,
//           "Unable to register. Please try again."
//         )
//       );
//     } finally {
//       busy.current = false;
//       setLoading(false);
//     }
//   }

//   async function resendVerification() {
//     const email = form.email.trim().toLowerCase();

//     if (!accountCreated || !email || resending) return;

//     setResending(true);
//     setResendFeedback("");

//     try {
//       await api.post("/auth/email/verification/resend/", {
//         email,
//       });

//       setResendFeedback(
//         "If this account is awaiting verification, a new link will be sent. Check Inbox and Spam."
//       );
//     } catch (err) {
//       setResendFeedback(
//         getError(
//           err,
//           "Unable to request a new link. Please try again shortly."
//         )
//       );
//     } finally {
//       setResending(false);
//     }
//   }

//   if (!memberSelected) return (
//     <main className="fk-join">
//       <div className="fk-join-wrap">
//         <Link className="fk-join-back" to="/"><ArrowLeft size={18}/> Back to Homepage</Link>
//         <header><h1>Choose your account type</h1></header>
//         <section className="fk-join-card"><Users size={32}/><div><h2>Join as a Member</h2><p>Meet people, cook together and discover new food experiences.</p><button onClick={() => setMemberSelected(true)}>Create a Free Account <ArrowRight size={17}/></button></div></section>
//         <section className="fk-join-card fk-join-partner"><Store size={32}/><div><h2>Join as a Restaurant Partner</h2><p>Reach new diners, manage bookings and grow your business.</p><Link to="/partners">Become a Partner <ArrowRight size={17}/></Link></div></section>
//         <p className="fk-join-login">Already have an account? <Link to="/login">Log in</Link></p>
//       </div>
//       <style>{`
//         .fk-join{min-height:85vh;background:radial-gradient(ellipse at top,#352014,#100b08 65%);color:#fff5eb;padding:20px 24px 40px}.fk-join *{box-sizing:border-box}.fk-join-wrap{max-width:760px;margin:auto}.fk-join-back{display:inline-flex;align-items:center;gap:8px;color:#ff9a59;text-decoration:none;font-size:14px}.fk-join header{text-align:center;padding:20px 0}.fk-join header svg,.fk-join-card>svg,.fk-join h1 span{color:#ff873e}.fk-join h1{font-size:clamp(27px,4vw,42px);line-height:1.15;margin:10px 0}.fk-join p{color:#d4c5b8;line-height:1.5;margin:8px 0 16px}.fk-join-card{display:flex;align-items:flex-start;gap:20px;background:#21170f;border:1px solid #69432b;border-radius:18px;padding:24px;margin-bottom:16px}.fk-join-card>svg{flex-shrink:0}.fk-join-card>div{flex:1;min-width:0}.fk-join-card h2{font-size:23px;margin:0}.fk-join-card button,.fk-join-card a{display:flex;justify-content:center;align-items:center;gap:10px;width:100%;padding:12px;border-radius:9px;font:inherit;font-weight:700;cursor:pointer;text-decoration:none}.fk-join-card button{background:#ff873e;color:#160c06;border:1px solid #ff873e}.fk-join-partner{background:#19120e}.fk-join-card a{border:1px solid #ff873e;color:#ff873e}.fk-join-login{text-align:center}.fk-join-login a{color:#ff873e}.fk-join :focus-visible{outline:2px solid #ff873e;outline-offset:4px}@media(max-width:520px){.fk-join{padding:14px}.fk-join-card{padding:16px;gap:12px}.fk-join-card h2{font-size:19px}}
//       `}</style>
//     </main>
//   );

//   return (
//     <main className="register-page fk-register-v2">
//       <div className="fk-reg-top"><Link to="/"><ArrowLeft size={17}/> Back to Homepage</Link></div>
//       <section className="register-shell">
//         <section className="register-form-panel">
//           <div className="register-form-card">
//             <div className="register-form-header">
//               {!accountCreated && <button type="button" onClick={() => setMemberSelected(false)} disabled={loading} style={{background:"transparent",border:0,color:"#ff873e",cursor:"pointer",display:"inline-flex",alignItems:"center",gap:6,marginBottom:12}}><ArrowLeft size={16}/> Account options</button>}
//               <h2>
//                 {accountCreated
//                   ? "Account created!"
//                   : "Create your account"}
//               </h2>


//             </div>

//             {accountCreated ? (
//               /* SUCCESS SCREEN */
//               <div>
//                 <div className="register-success">
//                   <p>
//                     Welcome, {form.full_name}! Your account
//                     was created using{" "}
//                     <strong>{form.email}</strong>.
//                   </p>

//                   {message && (
//                     <p role="status">{message}</p>
//                   )}
//                 </div>

//                 {error && (
//                   <div className="register-error" role="alert">
//                     {error}
//                   </div>
//                 )}

//                 <div
//                   className="register-success"
//                   style={{ marginTop: 14 }}
//                 >
//                   <p>
//                     Check Inbox, Spam or Promotions.
//                     Verification links expire after 24 hours.
//                   </p>

//                   <button
//                     type="button"
//                     onClick={resendVerification}
//                     disabled={resending}
//                     style={{
//                       marginTop: 12,
//                       padding: "10px 16px",
//                       cursor: resending
//                         ? "wait"
//                         : "pointer",
//                     }}
//                   >
//                     {resending
//                       ? "Requesting another link…"
//                       : "Resend verification email"}
//                   </button>

//                   {resendFeedback && (
//                     <p
//                       role="status"
//                       style={{ marginTop: 10 }}
//                     >
//                       {resendFeedback}
//                     </p>
//                   )}
//                 </div>

//                 <div className="register-login-link">
//                   <Link to="/login">
//                     Go to login
//                     <ArrowRight
//                       size={17}
//                       aria-hidden="true"
//                     />
//                   </Link>
//                 </div>
//               </div>
//             ) : (
//               /* REGISTRATION FORM */
//               <form onSubmit={handleSubmit}>
//                 <label htmlFor="register-full-name">
//                   Full name
//                   <input
//                     id="register-full-name"
//                     type="text"
//                     name="full_name"
//                     value={form.full_name}
//                     onChange={handleChange}
//                     autoComplete="name"
//                     placeholder="Enter your full name"
//                     minLength={2}
//                     maxLength={150}
//                     required
//                     disabled={loading}
//                   />
//                 </label>

//                 <label htmlFor="register-email">
//                   Email address
//                   <input
//                     id="register-email"
//                     type="email"
//                     name="email"
//                     value={form.email}
//                     onChange={handleChange}
//                     autoComplete="email"
//                     placeholder="Enter your email address"
//                     required
//                     disabled={loading}
//                   />
//                 </label>

//                 <label htmlFor="register-phone-number">
//                   Phone number (+91)
//                   <input
//                     id="register-phone-number"
//                     type="tel"
//                     name="phone_number"
//                     value={form.phone_number}
//                     onChange={handleChange}
//                     autoComplete="tel-national"
//                     inputMode="numeric"
//                     pattern="[6-9][0-9]{9}"
//                     maxLength={10}
//                     placeholder="Enter your 10-digit phone number"
//                     aria-describedby="register-phone-help"
//                     required
//                     disabled={loading}
//                   />

//                   <small id="register-phone-help">
//                     Use your active mobile number.
//                     Keep this number up to date
//                     for your member account.
//                   </small>
//                 </label>

//                 <label htmlFor="register-password">
//                   Password

//                   <div className="register-password-field">
//                     <input
//                       id="register-password"
//                       type={
//                         showPassword ? "text" : "password"
//                       }
//                       name="password"
//                       value={form.password}
//                       onChange={handleChange}
//                       autoComplete="new-password"
//                       placeholder="Create a password"
//                       minLength={8}
//                       required
//                       disabled={loading}
//                     />

//                     <button
//                       type="button"
//                       disabled={loading}
//                       onClick={() =>
//                         setShowPassword((previous) => !previous)
//                       }
//                       aria-label={
//                         showPassword
//                           ? "Hide password"
//                           : "Show password"
//                       }
//                       aria-pressed={showPassword}
//                     >
//                       {showPassword ? (
//                         <EyeOff size={17} />
//                       ) : (
//                         <Eye size={17} />
//                       )}
//                     </button>
//                   </div>

//                   <small>Use at least 8 characters.</small>
//                 </label>

//                 <label htmlFor="register-confirm-password">
//                   Confirm password

//                   <div className="register-password-field">
//                     <input
//                       id="register-confirm-password"
//                       type={
//                         showConfirmPassword
//                           ? "text"
//                           : "password"
//                       }
//                       name="confirm_password"
//                       value={form.confirm_password}
//                       onChange={handleChange}
//                       autoComplete="new-password"
//                       placeholder="Re-enter your password"
//                       minLength={8}
//                       required
//                       disabled={loading}
//                     />

//                     <button
//                       type="button"
//                       disabled={loading}
//                       onClick={() =>
//                         setShowConfirmPassword(
//                           (previous) => !previous
//                         )
//                       }
//                       aria-label={
//                         showConfirmPassword
//                           ? "Hide confirmation password"
//                           : "Show confirmation password"
//                       }
//                       aria-pressed={showConfirmPassword}
//                     >
//                       {showConfirmPassword ? (
//                         <EyeOff size={17} />
//                       ) : (
//                         <Eye size={17} />
//                       )}
//                     </button>
//                   </div>
//                 </label>

//                 {error && (
//                   <div
//                     className="register-error"
//                     role="alert"
//                   >
//                     {error}
//                   </div>
//                 )}

//                 <button type="submit" disabled={loading}>
//                   {loading
//                     ? "Creating account..."
//                     : "Create Account"}

//                   {!loading && (
//                     <ArrowRight
//                       size={17}
//                       aria-hidden="true"
//                     />
//                   )}
//                 </button>
//               </form>
//             )}

//             {/* RESTAURANT PARTNER */}
//             <div className="register-partner-link">
//               <span>Own or manage a restaurant?</span>

//               <Link to="/partners">
//                 Register as a Restaurant Partner
//                 <ArrowRight
//                   size={14}
//                   aria-hidden="true"
//                 />
//               </Link>
//             </div>

//             {/* LOGIN LINK */}
//             <div className="register-login-link">
//               Already have an account?{" "}
//               <Link to="/login">Log in</Link>
//             </div>
//           </div>
//         </section>
//       </section>
//       <style>{`
// .fk-register-v2{width:100%;min-height:calc(100dvh - 64px);padding:16px clamp(16px,4vw,56px) 32px;background:radial-gradient(ellipse at 12% 15%,#352014,#100c09 65%);color:#fff4e5;box-sizing:border-box;font-family:inherit}
// .fk-register-v2 *{box-sizing:border-box}.fk-register-v2 a{color:#ffad76;text-decoration:none}.fk-register-v2 a:hover{text-decoration:underline}.fk-register-v2 :focus-visible{outline:2px solid #ffad76;outline-offset:3px}
// .fk-register-v2 .fk-reg-top{max-width:540px;margin:0 auto 14px;display:flex;justify-content:space-between;align-items:center;gap:12px}.fk-reg-top a{display:inline-flex;align-items:center;gap:7px;font-size:14px}.fk-reg-top strong{color:#ffad76;font-size:20px}
// .fk-register-v2 .register-shell{display:grid;grid-template-columns:minmax(0,1fr);max-width:540px;margin:0 auto;gap:20px;align-items:stretch;min-height:0;background:none;border:0;padding:0;box-shadow:none;width:100%;grid-template-rows:auto}
// .fk-register-v2 .register-eyebrow{display:block;color:#ffad76;font-size:11px;letter-spacing:1.6px;font-weight:700;margin:0 0 10px}.fk-register-v2 p{color:#dfc8b5;line-height:1.5;font-size:14px;margin:0 0 12px}
// .fk-register-v2 .register-form-panel{padding:0;min-width:0;display:block;background:none}.fk-register-v2 .register-form-card{width:100%;max-width:none;margin:0;background:#1c1510;border:1px solid #60402c;border-radius:22px;padding:24px 30px;box-shadow:none}.fk-register-v2 .register-form-header h2{font-size:clamp(25px,2.6vw,34px);line-height:1.13;letter-spacing:-.6px;margin:0 0 8px;color:#fff4e5}.fk-register-v2 form{display:grid;gap:11px}.fk-register-v2 form label{display:grid;gap:5px;font-size:13px;font-weight:600;color:#f1e0d2;margin:0}.fk-register-v2 input{width:100%;min-width:0;height:42px;border:1px solid #604b3b;border-radius:9px;background:#100c09;color:#fff4e5;padding:0 12px;font:inherit;font-weight:400}.fk-register-v2 input::placeholder{color:#ac9b8d}.fk-register-v2 small{font-size:11px;color:#cdbbae;font-weight:400}.fk-register-v2 .register-password-field{position:relative}.fk-register-v2 .register-password-field input{padding-right:44px}.fk-register-v2 .register-password-field button{position:absolute;right:4px;top:3px;width:36px;height:36px;display:grid;place-items:center;background:transparent;border:0;color:#d4c5b8;cursor:pointer;padding:0}.fk-register-v2 form button[type=submit]{display:flex;align-items:center;justify-content:center;gap:8px;min-height:45px;background:#ff873e;color:#201007;border:0;border-radius:9px;font:inherit;font-weight:700;cursor:pointer;margin-top:3px}.fk-register-v2 button:disabled{opacity:.6;cursor:not-allowed}.fk-register-v2 .register-partner-link,.fk-register-v2 .register-login-link{border-top:1px solid #493427;padding-top:12px;margin-top:12px;font-size:13px;text-align:center;color:#dfc8b5}.fk-register-v2 .register-partner-link a{display:flex;justify-content:center;align-items:center;gap:6px;margin-top:5px;font-weight:600}.fk-register-v2 .register-error,.fk-register-v2 .register-success{padding:12px;border-radius:9px;border:1px solid #80503a;background:#302016;color:#fff4e5;overflow-wrap:anywhere}.fk-register-v2 .register-error{color:#ffb5a3}.fk-register-v2 .register-success button{background:#ff873e;color:#201007;border:0;border-radius:8px;font-weight:600}
// @media(max-width:760px){.fk-register-v2 .register-shell{grid-template-columns:1fr}.fk-register-v2 .register-form-card{padding:20px}}
// `}</style>
//     </main>
//   );
// }


import {
  ArrowRight,
  Eye,
  EyeOff,
  Users,
  Store,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

import { useRef, useState } from "react";

import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";


/* =========================================================
   ERROR HANDLING
========================================================= */

function getError(error, fallback) {
  const data = error?.response?.data;

  for (const key of [
    "detail",
    "full_name",
    "first_name",
    "phone_number",
    "email",
    "password",
    "confirm_password",
    "non_field_errors",
  ]) {
    const value = data?.[key];

    if (typeof value === "string") {
      return value;
    }

    if (Array.isArray(value) && value.length) {
      return String(value[0]);
    }
  }

  if (error?.message === "Network Error") {
    return "Unable to connect to the server.";
  }

  return error?.message && !error?.response
    ? error.message
    : fallback;
}


/* =========================================================
   REGISTER COMPONENT
========================================================= */

export default function Register() {
  const { register } = useAuth();

  const [memberSelected, setMemberSelected] =
    useState(false);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    password: "",
    confirm_password: "",
  });

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [accountCreated, setAccountCreated] =
    useState(false);

  const busy = useRef(false);


  /* =======================================================
     HANDLE INPUT CHANGES
  ======================================================= */

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,

      [name]:
        name === "phone_number"
          ? value.replace(/\D/g, "").slice(0, 10)
          : value,
    }));

    setError("");
  }


  /* =======================================================
     REGISTER MEMBER
  ======================================================= */

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy.current || accountCreated) return;

    const fullName = form.full_name
      .trim()
      .replace(/\s+/g, " ");

    const email = form.email.trim().toLowerCase();

    const phone = form.phone_number.trim();


    // Required fields

    if (
      !fullName ||
      !email ||
      !phone ||
      !form.password ||
      !form.confirm_password
    ) {
      setError("Please fill in all required fields.");
      return;
    }


    // Full name validation

    if (fullName.length < 2) {
      setError("Please enter your full name.");
      return;
    }


    // Email format validation

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }


    // Indian mobile number validation

    if (!/^[6-9][0-9]{9}$/.test(phone)) {
      setError(
        "Enter a valid Indian 10-digit phone number."
      );
      return;
    }


    // Password validation

    if (form.password.length < 8) {
      setError(
        "Use a password with at least 8 characters."
      );
      return;
    }


    // Confirm password validation

    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }


    busy.current = true;

    setLoading(true);
    setError("");

    try {
      await register({
        full_name: fullName,
        email,
        phone_number: phone,
        password: form.password,
        account_type: "member",
      });


      // Registration successful

      setAccountCreated(true);

      setForm((previous) => ({
        ...previous,
        full_name: fullName,
        email,
        password: "",
        confirm_password: "",
      }));

    } catch (err) {
      setError(
        getError(
          err,
          "Unable to register. Please try again."
        )
      );

    } finally {
      busy.current = false;
      setLoading(false);
    }
  }


  /* =======================================================
     ACCOUNT TYPE SELECTION
  ======================================================= */

  if (!memberSelected) {
    return (
      <main className="fk-join">

        <div className="fk-join-wrap">

          <Link className="fk-join-back" to="/">
            <ArrowLeft size={18} />
            Back to Homepage
          </Link>

          <header>
            <h1>Choose your account type</h1>
          </header>


          {/* MEMBER REGISTRATION */}

          <section className="fk-join-card">

            <Users size={32} />

            <div>
              <h2>Join as a Member</h2>

              <p>
                Meet people, cook together and discover
                new food experiences.
              </p>

              <button
                type="button"
                onClick={() => setMemberSelected(true)}
              >
                Create a Free Account

                <ArrowRight size={17} />
              </button>
            </div>

          </section>


          {/* RESTAURANT PARTNER */}

          <section className="fk-join-card fk-join-partner">

            <Store size={32} />

            <div>
              <h2>Join as a Restaurant Partner</h2>

              <p>
                Reach new diners, manage bookings and
                grow your business.
              </p>

              <Link to="/partners">
                Become a Partner

                <ArrowRight size={17} />
              </Link>
            </div>

          </section>


          {/* LOGIN */}

          <p className="fk-join-login">
            Already have an account?{" "}

            <Link to="/login">
              Log in
            </Link>
          </p>

        </div>


        {/* ACCOUNT SELECTION CSS */}

        <style>{`

          .fk-join {
            min-height: 85vh;
            background:
              radial-gradient(
                ellipse at top,
                #352014,
                #100b08 65%
              );
            color: #fff5eb;
            padding: 20px 24px 40px;
          }

          .fk-join * {
            box-sizing: border-box;
          }

          .fk-join-wrap {
            max-width: 760px;
            margin: auto;
          }

          .fk-join-back {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            color: #ff9a59;
            text-decoration: none;
            font-size: 14px;
          }

          .fk-join header {
            text-align: center;
            padding: 20px 0;
          }

          .fk-join header svg,
          .fk-join-card > svg,
          .fk-join h1 span {
            color: #ff873e;
          }

          .fk-join h1 {
            font-size: clamp(27px, 4vw, 42px);
            line-height: 1.15;
            margin: 10px 0;
          }

          .fk-join p {
            color: #d4c5b8;
            line-height: 1.5;
            margin: 8px 0 16px;
          }

          .fk-join-card {
            display: flex;
            align-items: flex-start;
            gap: 20px;
            background: #21170f;
            border: 1px solid #69432b;
            border-radius: 18px;
            padding: 24px;
            margin-bottom: 16px;
          }

          .fk-join-card > svg {
            flex-shrink: 0;
          }

          .fk-join-card > div {
            flex: 1;
            min-width: 0;
          }

          .fk-join-card h2 {
            font-size: 23px;
            margin: 0;
          }

          .fk-join-card button,
          .fk-join-card a {
            display: flex;
            justify-content: center;
            align-items: center;
            gap: 10px;
            width: 100%;
            padding: 12px;
            border-radius: 9px;
            font: inherit;
            font-weight: 700;
            cursor: pointer;
            text-decoration: none;
            transition: 0.2s ease;
          }

          .fk-join-card button {
            background: #ff873e;
            color: #160c06;
            border: 1px solid #ff873e;
          }

          .fk-join-card button:hover {
            background: #ff9b5e;
          }

          .fk-join-partner {
            background: #19120e;
          }

          .fk-join-card a {
            border: 1px solid #ff873e;
            color: #ff873e;
          }

          .fk-join-card a:hover {
            background: #352014;
          }

          .fk-join-login {
            text-align: center;
          }

          .fk-join-login a {
            color: #ff873e;
          }

          .fk-join :focus-visible {
            outline: 2px solid #ff873e;
            outline-offset: 4px;
          }

          @media (max-width: 520px) {

            .fk-join {
              padding: 14px;
            }

            .fk-join-card {
              padding: 16px;
              gap: 12px;
            }

            .fk-join-card h2 {
              font-size: 19px;
            }

          }

        `}</style>

      </main>
    );
  }


  /* =======================================================
     MEMBER REGISTRATION PAGE
  ======================================================= */

  return (
    <main className="register-page fk-register-v2">

      {/* BACK TO HOMEPAGE */}

      <div className="fk-reg-top">

        <Link to="/">
          <ArrowLeft size={17} />

          Back to Homepage
        </Link>

      </div>


      <section className="register-shell">

        <section className="register-form-panel">

          <div className="register-form-card">


            {/* ===========================================
                REGISTRATION HEADER
            =========================================== */}

            <div className="register-form-header">

              {!accountCreated && (
                <button
                  type="button"
                  className="fk-account-back"
                  onClick={() => setMemberSelected(false)}
                  disabled={loading}
                >
                  <ArrowLeft size={16} />

                  Account options
                </button>
              )}

              {!accountCreated && (
                <h2>Create your account</h2>
              )}

            </div>


            {/* ===========================================
                REGISTRATION SUCCESS SCREEN
            =========================================== */}

            {accountCreated ? (

              <div
                className="fk-registration-complete"
                role="status"
              >

                <div className="fk-success-icon">
                  <CheckCircle2 size={44} />
                </div>

                <h2>Account created!</h2>

                <p>
                  Welcome,{" "}
                  <strong>{form.full_name}</strong>!
                </p>

                <p>
                  Your FoodKindl account has been
                  created successfully.
                </p>

                <div className="fk-success-email">
                  {form.email}
                </div>

                <Link
                  to="/login"
                  className="fk-continue-login"
                >
                  Continue to Login

                  <ArrowRight size={18} />
                </Link>

              </div>

            ) : (

              /* =========================================
                 REGISTRATION FORM
              ========================================= */

              <form onSubmit={handleSubmit}>

                {/* FULL NAME */}

                <label htmlFor="register-full-name">

                  Full name

                  <input
                    id="register-full-name"
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    autoComplete="name"
                    placeholder="Enter your full name"
                    minLength={2}
                    maxLength={150}
                    required
                    disabled={loading}
                  />

                </label>


                {/* EMAIL ADDRESS */}

                <label htmlFor="register-email">

                  Email address

                  <input
                    id="register-email"
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    placeholder="Enter your email address"
                    required
                    disabled={loading}
                  />

                </label>


                {/* PHONE NUMBER */}

                <label htmlFor="register-phone-number">

                  Phone number (+91)

                  <input
                    id="register-phone-number"
                    type="tel"
                    name="phone_number"
                    value={form.phone_number}
                    onChange={handleChange}
                    autoComplete="tel-national"
                    inputMode="numeric"
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    placeholder="Enter your 10-digit phone number"
                    aria-describedby="register-phone-help"
                    required
                    disabled={loading}
                  />

                  <small id="register-phone-help">
                    Use your active mobile number.
                    Keep this number up to date
                    for your member account.
                  </small>

                </label>


                {/* PASSWORD */}

                <label htmlFor="register-password">

                  Password

                  <div className="register-password-field">

                    <input
                      id="register-password"
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      autoComplete="new-password"
                      placeholder="Create a password"
                      minLength={8}
                      required
                      disabled={loading}
                    />

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        setShowPassword(
                          (previous) => !previous
                        )
                      }
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      aria-pressed={showPassword}
                    >
                      {showPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>

                  </div>

                  <small>
                    Use at least 8 characters.
                  </small>

                </label>


                {/* CONFIRM PASSWORD */}

                <label htmlFor="register-confirm-password">

                  Confirm password

                  <div className="register-password-field">

                    <input
                      id="register-confirm-password"
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      name="confirm_password"
                      value={form.confirm_password}
                      onChange={handleChange}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      minLength={8}
                      required
                      disabled={loading}
                    />

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        setShowConfirmPassword(
                          (previous) => !previous
                        )
                      }
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirmation password"
                          : "Show confirmation password"
                      }
                      aria-pressed={showConfirmPassword}
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>

                  </div>

                </label>


                {/* ERROR MESSAGE */}

                {error && (
                  <div
                    className="register-error"
                    role="alert"
                  >
                    {error}
                  </div>
                )}


                {/* CREATE ACCOUNT BUTTON */}

                <button
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? "Creating account..."
                    : "Create Account"}

                  {!loading && (
                    <ArrowRight
                      size={17}
                      aria-hidden="true"
                    />
                  )}

                </button>

              </form>
            )}


            {/* ===========================================
                PARTNER AND LOGIN LINKS
            =========================================== */}

            {!accountCreated && (
              <>

                <div className="register-partner-link">

                  <span>
                    Own or manage a restaurant?
                  </span>

                  <Link to="/partners">

                    Register as a Restaurant Partner

                    <ArrowRight
                      size={14}
                      aria-hidden="true"
                    />

                  </Link>

                </div>


                <div className="register-login-link">

                  Already have an account?{" "}

                  <Link to="/login">
                    Log in
                  </Link>

                </div>

              </>
            )}

          </div>

        </section>

      </section>


      {/* =================================================
          REGISTRATION PAGE CSS
      ================================================= */}

      <style>{`

        .fk-register-v2 {
          width: 100%;
          min-height: calc(100dvh - 64px);
          padding: 16px clamp(16px, 4vw, 56px) 32px;
          background:
            radial-gradient(
              ellipse at 12% 15%,
              #352014,
              #100c09 65%
            );
          color: #fff4e5;
          box-sizing: border-box;
          font-family: inherit;
        }

        .fk-register-v2 * {
          box-sizing: border-box;
        }

        .fk-register-v2 a {
          color: #ffad76;
          text-decoration: none;
        }

        .fk-register-v2 a:hover {
          text-decoration: underline;
        }

        .fk-register-v2 :focus-visible {
          outline: 2px solid #ffad76;
          outline-offset: 3px;
        }


        /* TOP NAVIGATION */

        .fk-register-v2 .fk-reg-top {
          max-width: 540px;
          margin: 0 auto 14px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .fk-reg-top a {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 14px;
        }

        .fk-account-back {
          background: transparent;
          border: 0;
          color: #ff873e;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 12px;
          padding: 0;
        }


        /* REGISTRATION CONTAINER */

        .fk-register-v2 .register-shell {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          max-width: 540px;
          margin: 0 auto;
          gap: 20px;
          align-items: stretch;
          min-height: 0;
          background: none;
          border: 0;
          padding: 0;
          box-shadow: none;
          width: 100%;
          grid-template-rows: auto;
        }

        .fk-register-v2 p {
          color: #dfc8b5;
          line-height: 1.5;
          font-size: 14px;
          margin: 0 0 12px;
        }

        .fk-register-v2 .register-form-panel {
          padding: 0;
          min-width: 0;
          display: block;
          background: none;
        }

        .fk-register-v2 .register-form-card {
          width: 100%;
          max-width: none;
          margin: 0;
          background: #1c1510;
          border: 1px solid #60402c;
          border-radius: 22px;
          padding: 24px 30px;
          box-shadow: none;
        }

        .fk-register-v2 .register-form-header h2 {
          font-size: clamp(25px, 2.6vw, 34px);
          line-height: 1.13;
          letter-spacing: -0.6px;
          margin: 0 0 18px;
          color: #fff4e5;
        }


        /* FORM */

        .fk-register-v2 form {
          display: grid;
          gap: 11px;
        }

        .fk-register-v2 form label {
          display: grid;
          gap: 5px;
          font-size: 13px;
          font-weight: 600;
          color: #f1e0d2;
          margin: 0;
        }

        .fk-register-v2 input {
          width: 100%;
          min-width: 0;
          height: 42px;
          border: 1px solid #604b3b;
          border-radius: 9px;
          background: #100c09;
          color: #fff4e5;
          padding: 0 12px;
          font: inherit;
          font-weight: 400;
        }

        .fk-register-v2 input::placeholder {
          color: #ac9b8d;
        }

        .fk-register-v2 input:focus {
          border-color: #ff873e;
          outline: none;
          box-shadow: 0 0 0 3px rgba(255, 135, 62, 0.12);
        }

        .fk-register-v2 small {
          font-size: 11px;
          color: #cdbbae;
          font-weight: 400;
        }


        /* PASSWORD FIELD */

        .fk-register-v2 .register-password-field {
          position: relative;
        }

        .fk-register-v2 .register-password-field input {
          padding-right: 44px;
        }

        .fk-register-v2 .register-password-field button {
          position: absolute;
          right: 4px;
          top: 3px;
          width: 36px;
          height: 36px;
          display: grid;
          place-items: center;
          background: transparent;
          border: 0;
          color: #d4c5b8;
          cursor: pointer;
          padding: 0;
        }


        /* SUBMIT BUTTON */

        .fk-register-v2 form button[type="submit"] {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 45px;
          background: #ff873e;
          color: #201007;
          border: 0;
          border-radius: 9px;
          font: inherit;
          font-weight: 700;
          cursor: pointer;
          margin-top: 3px;
          transition: 0.2s ease;
        }

        .fk-register-v2 form button[type="submit"]:hover {
          background: #ff9b5e;
        }

        .fk-register-v2 button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }


        /* PARTNER AND LOGIN LINKS */

        .fk-register-v2 .register-partner-link,
        .fk-register-v2 .register-login-link {
          border-top: 1px solid #493427;
          padding-top: 12px;
          margin-top: 12px;
          font-size: 13px;
          text-align: center;
          color: #dfc8b5;
        }

        .fk-register-v2 .register-partner-link a {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 6px;
          margin-top: 5px;
          font-weight: 600;
        }


        /* ERROR MESSAGE */

        .fk-register-v2 .register-error {
          padding: 12px;
          border-radius: 9px;
          border: 1px solid #80503a;
          background: #302016;
          color: #ffb5a3;
          overflow-wrap: anywhere;
        }


        /* ================================================
           ACCOUNT CREATED SUCCESS SCREEN
        ================================================ */

        .fk-registration-complete {
          text-align: center;
          padding: 16px 0;
        }

        .fk-success-icon {
          width: 82px;
          height: 82px;
          margin: 0 auto 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: rgba(255, 135, 62, 0.12);
          border: 1px solid rgba(255, 135, 62, 0.4);
          color: #ff873e;
        }

        .fk-registration-complete h2 {
          color: #fff4e5;
          font-size: clamp(26px, 3vw, 34px);
          margin: 0 0 18px;
          letter-spacing: -0.5px;
        }

        .fk-registration-complete p {
          font-size: 15px;
          color: #dfc8b5;
          margin: 8px 0;
        }

        .fk-registration-complete strong {
          color: #fff4e5;
        }

        .fk-success-email {
          margin: 18px 0 24px;
          padding: 14px;
          background: #302016;
          border: 1px solid #60402c;
          border-radius: 10px;
          color: #ffad76;
          font-size: 14px;
          font-weight: 600;
          overflow-wrap: anywhere;
        }

        .fk-register-v2 .fk-continue-login {
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 10px;
          min-height: 48px;
          padding: 12px 20px;
          background: #ff873e;
          color: #201007;
          font-size: 15px;
          font-weight: 700;
          border-radius: 10px;
          text-decoration: none;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .fk-register-v2 .fk-continue-login:hover {
          background: #ff9b5e;
          text-decoration: none;
          transform: translateY(-1px);
        }


        /* MOBILE RESPONSIVE */

        @media (max-width: 760px) {

          .fk-register-v2 .register-shell {
            grid-template-columns: 1fr;
          }

          .fk-register-v2 .register-form-card {
            padding: 20px;
          }

          .fk-registration-complete {
            padding: 10px 0;
          }

          .fk-success-icon {
            width: 70px;
            height: 70px;
          }

        }

      `}</style>

    </main>
  );
}