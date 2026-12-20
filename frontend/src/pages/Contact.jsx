import {
  ArrowLeft,
  CircleHelp,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldAlert,
} from "lucide-react";

import {
  useState,
} from "react";

import {
  Link,
} from "react-router-dom";

import api from "../api";


const supportPhone = (import.meta.env.VITE_SUPPORT_PHONE || "").trim();

export default function Contact() {

  const [
    form,
    setForm,
  ] = useState({
    full_name: "",
    email: "",
    phone: "",
    reason: "",
    message: "",
  });


  const [
    submitting,
    setSubmitting,
  ] = useState(false);


  const [
    statusMessage,
    setStatusMessage,
  ] = useState("");


  const [
    error,
    setError,
  ] = useState("");


  const enquiryTypes = [

    {
      value: "general",
      label: "General enquiry",
    },

    {
      value: "account_support",
      label: "Account support",
    },

    {
      value: "safety",
      label: "Safety concern",
    },

    {
      value: "report",
      label: "Report a user or content",
    },

    {
      value: "partnership",
      label: "Partnership",
    },

    {
      value: "creator",
      label: "Creator collaboration",
    },

    {
      value: "careers",
      label: "Careers",
    },

    {
      value: "media",
      label: "Media enquiry",
    },

  ];


  /* =========================================================
     HANDLE FORM CHANGE
  ========================================================= */

  function handleChange(
    event
  ) {

    const {
      name,
      value,
    } = event.target;


    setForm(
      previous => ({
        ...previous,
        [name]:
          value,
      })
    );


    if (error) {
      setError("");
    }


    if (statusMessage) {
      setStatusMessage("");
    }
  }


  /* =========================================================
     SUBMIT
  ========================================================= */

  async function handleSubmit(
    event
  ) {

    event.preventDefault();


    if (submitting) {
      return;
    }


    setSubmitting(
      true
    );

    setStatusMessage("");

    setError("");


    try {

      await api.post(
        "/website/contact/",
        {
          name:
            form.full_name
              .trim(),

          email:
            form.email
              .trim()
              .toLowerCase(),

          phone:
            form.phone
              .trim(),

          subject:
            form.reason,

          message:
            form.message
              .trim(),
        }
      );


      setStatusMessage(
        "Thanks! We received your message and will get back to you soon."
      );


      setForm({
        full_name: "",
        email: "",
        phone: "",
        reason: "",
        message: "",
      });


    } catch (
      requestError
    ) {

      console.error(
        "CONTACT FORM ERROR:",
        requestError.response?.data ||
        requestError
      );


      setError(
        requestError
          ?.response
          ?.data
          ?.detail
        ||
        "We could not send your message. Please try again."
      );


    } finally {

      setSubmitting(
        false
      );
    }
  }


  return (
    <main className="fk-contact">
      <header className="fkc-header">
        <Link to="/" className="fkc-back"><ArrowLeft size={17}/> Back to Homepage</Link>
        <div><HeartHandshake size={28}/><h1>Contact <span>Us</span></h1><p>We're here to help.</p></div>
      </header>
      <section className="fkc-grid">
        <aside className="fkc-panel">
          <h2>Get in touch</h2>
          <div className="fkc-info"><Mail/><div><small>Email</small><a href="mailto:support@foodkindl.org">support@foodkindl.org</a></div></div>
          <div className="fkc-info"><Phone/><div><small>Phone</small>{supportPhone ? <a href={`tel:${supportPhone.replace(/[^+0-9]/g, "")}`}>{supportPhone}</a> : <span>Phone support not yet listed</span>}</div></div>
          <div className="fkc-info"><MapPin/><div><small>Location</small><span>Bengaluru, India</span></div></div>
          <div className="fkc-info"><CircleHelp/><div><small>Response time</small><span>Usually within 2 business days</span></div></div>
          <div className="fkc-notice"><ShieldAlert size={20}/><p>For emergencies, contact your local emergency services. FoodKindl is not an emergency service.</p></div>
        </aside>
        <section className="fkc-panel">
          <h2>Send a message</h2>
          <form onSubmit={handleSubmit}>
            <div className="fkc-fields">
              <label>Full name<input name="full_name" value={form.full_name} onChange={handleChange} autoComplete="name" placeholder="Your name" required/></label>
              <label>Email address<input type="email" name="email" value={form.email} onChange={handleChange} autoComplete="email" placeholder="you@example.com" required/></label>
              <label>Phone number <small>(optional)</small><input type="tel" name="phone" value={form.phone} onChange={handleChange} autoComplete="tel" placeholder="+91 ..."/></label>
              <label>Enquiry type<select name="reason" value={form.reason} onChange={handleChange} required><option value="">Select a category</option>{enquiryTypes.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            </div>
            <label>Message<textarea name="message" value={form.message} onChange={handleChange} placeholder="How can we help?" rows={4} required/></label>
            {error && <p role="alert" className="fkc-error">{error}</p>}
            {statusMessage && <p role="status" className="fkc-success">{statusMessage}</p>}
            <button type="submit" disabled={submitting}>{submitting ? "Sending..." : <>Send Message <Send size={17}/></>}</button>
          </form>
        </section>
      </section>
      <footer>FoodKindl · A KnightnKindle Pvt Ltd initiative</footer>
      <style>{`
        .fk-contact{box-sizing:border-box;width:100%;max-width:1120px;margin:0 auto;padding:16px 24px;color:#fff5eb;font-family:inherit;line-height:1.5;font-size:15px; color-scheme:dark}
        .fk-contact *{box-sizing:border-box}
        .fk-contact .fkc-header{display:grid;grid-template-columns:1fr 2fr 1fr;align-items:start;text-align:center;margin:0 0 20px;padding:0;background:none}
        .fkc-header>div{grid-column:2}.fkc-header svg,.fkc-header h1 span{color:#ff873e}.fkc-header h1{font-size:clamp(26px,3vw,36px);line-height:1.2;margin:4px 0;color:#fff5eb}.fkc-header p{margin:4px 0;color:#d4c5b8}
        .fk-contact .fkc-back{display:inline-flex;align-items:center;gap:7px;color:#ffad76;text-decoration:none;font-size:13px;justify-self:start;padding:8px 0;white-space:nowrap}
        .fkc-grid{display:grid;grid-template-columns:minmax(0, .85fr) minmax(0,1.35fr);gap:18px;align-items:stretch}
        .fkc-panel{min-width:0;padding:22px;background:linear-gradient(145deg,#25190f,#17110d);border:1px solid #62402b;border-radius:18px}
        .fkc-panel h2{font-size:20px;color:#fff5eb;margin:0 0 16px;line-height:1.3}
        .fkc-info{display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid #493427;overflow-wrap:anywhere}.fkc-info>svg{color:#ff873e;flex-shrink:0;width:22px}.fkc-info div{display:grid;gap:2px}.fkc-info small{color:#c5b4a5;font-size:12px}.fkc-info a,.fkc-info span{color:#fff5eb;font-size:14px;text-decoration:none}.fkc-info a:hover{text-decoration:underline}
        .fkc-notice{display:flex;gap:10px;align-items:flex-start;margin-top:16px;padding:12px;border-radius:10px;background:#332218;color:#e7cbb5}.fkc-notice svg{color:#ff873e;flex-shrink:0}.fkc-notice p{margin:0;font-size:12px}
        .fk-contact form{display:grid;gap:13px;margin:0}.fkc-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.fk-contact label{display:block;color:#fff5eb;font-size:13px;font-weight:600;margin:0}.fk-contact label small{font-weight:400;color:#c5b4a5}
        .fk-contact input,.fk-contact select,.fk-contact textarea{display:block;width:100%;min-width:0;margin:5px 0 0;padding:10px 12px;border:1px solid #62402b;border-radius:9px;background:#120e0b;color:#fff5eb;font:inherit;font-weight:400;line-height:1.4}.fk-contact textarea{resize:vertical;min-height:90px}.fk-contact input::placeholder,.fk-contact textarea::placeholder{color:#b8a99c}.fk-contact :focus-visible{outline:2px solid #ffad76;outline-offset:2px}
        .fk-contact button{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;border:0;border-radius:10px;background:#ff873e;color:#201007;font:inherit;font-weight:700;padding:12px;cursor:pointer}.fk-contact button:disabled{opacity:.6;cursor:wait}.fkc-error,.fkc-success{margin:0;font-size:13px;overflow-wrap:anywhere}.fkc-error{color:#ffb3a7}.fkc-success{color:#b8e7b0}.fk-contact footer{text-align:center;color:#c5b4a5;font-size:12px;margin:16px 0 0;padding:0;background:none}
        @media(max-width:760px){.fk-contact{padding:12px 16px}.fk-contact .fkc-header{display:flex;flex-direction:column;align-items:center;gap:8px}.fk-contact .fkc-back{align-self:flex-start}.fkc-grid{grid-template-columns:1fr}.fkc-panel{padding:17px}}
        @media(max-width:480px){.fkc-fields{grid-template-columns:1fr}}
      `}</style>
    </main>
  );
}
