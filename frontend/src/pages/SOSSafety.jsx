import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ContactRound,
  MapPin,
  Phone,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import api from "../api";
import "../styles/SOSSafetyEditorial.css";

export default function SOSSafety() {
  // =====================================================
  // TRUSTED CONTACTS STATE
  // =====================================================

  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [contactsError, setContactsError] = useState("");

  const [showContactForm, setShowContactForm] = useState(false);
  const [savingContact, setSavingContact] = useState(false);
  const [deletingContactId, setDeletingContactId] = useState(null);

  const [contactForm, setContactForm] = useState({
    name: "",
    relationship: "",
    phone_number: "",
  });

  // =====================================================
  // SOS STATE
  // =====================================================

  const [sosActive, setSosActive] = useState(false);
  const [sosId, setSosId] = useState(null);
  const [sosLoading, setSosLoading] = useState(false);

  const [sosMessage, setSosMessage] = useState("");
  const [sosError, setSosError] = useState("");

  const [sosLocation, setSosLocation] = useState(null);

  const [smsSentCount, setSmsSentCount] = useState(0);
  const [smsFailedCount, setSmsFailedCount] = useState(0);

  const [deliveryKnown, setDeliveryKnown] = useState(false);
  const [smsOutcomeLabel, setSmsOutcomeLabel] = useState("Reported sent");
  const [statusCheck, setStatusCheck] = useState("checking");
  const [trackingStatus, setTrackingStatus] = useState("idle");
  const trackingVersionRef = useRef(0);
  const sosActionRef = useRef(false);

  const liveWatchIdRef = useRef(null);
  const componentMountedRef = useRef(true);

  // =====================================================
  // STOP LIVE GPS TRACKING
  // =====================================================

  function stopLiveTracking() {
    trackingVersionRef.current += 1;
    if (
      liveWatchIdRef.current !== null &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(
        liveWatchIdRef.current
      );
    }

    liveWatchIdRef.current = null;
  }

  // =====================================================
  // START CONTINUOUS GPS TRACKING
  // =====================================================

  function startLiveTracking(sosEventId) {
    stopLiveTracking();
    if (!sosEventId || !navigator.geolocation) {
      setTrackingStatus("unavailable");
      return;
    }
    const version = trackingVersionRef.current;
    setTrackingStatus("waiting");

    try {
      liveWatchIdRef.current =
        navigator.geolocation.watchPosition(
        async (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };

          if (!componentMountedRef.current || version !== trackingVersionRef.current) return;
          setSosLocation(location);
          setTrackingStatus("updating");

          try {
            await api.post(
              `/safety/sos/${sosEventId}/location/`,
              {
                latitude: location.latitude,
                longitude: location.longitude,
                location_accuracy: location.accuracy,
              }
            );

            if (componentMountedRef.current && version === trackingVersionRef.current) {
              setTrackingStatus("sent");
            }
          } catch (error) {
            if (componentMountedRef.current && version === trackingVersionRef.current) {
              setTrackingStatus("failed");
            }
            console.error("GPS update failed:", error.response?.status || error.message);
          }
        },

        (error) => {
          if (componentMountedRef.current && version === trackingVersionRef.current) {
            setTrackingStatus("unavailable");
          }
          console.error("Live GPS tracking error:", error.message);
        },

        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 20000,
        }
        );
    } catch (error) {
      if (componentMountedRef.current) setTrackingStatus("unavailable");
      console.error("GPS tracking could not start:", error.message);
    }
  }

  // =====================================================
  // LOAD TRUSTED CONTACTS
  // =====================================================

  async function loadContacts() {
    try {
      setLoadingContacts(true);
      setContactsError("");

      const response = await api.get(
        "/safety/trusted-contacts/"
      );

      const data =
        response.data?.results || response.data;

      if (componentMountedRef.current) {
        setContacts(
          Array.isArray(data) ? data : []
        );
      }
    } catch (requestError) {
      console.error(
        "Unable to load trusted contacts:",
        requestError.response?.data || requestError
      );

      if (componentMountedRef.current) {
        setContactsError(
          requestError.response?.data?.detail ||
            "Unable to load trusted contacts."
        );
      }
    } finally {
      if (componentMountedRef.current) {
        setLoadingContacts(false);
      }
    }
  }

  // =====================================================
  // LOAD ACTIVE SOS
  // =====================================================

  async function loadActiveSOS() {
    setStatusCheck("checking");
    try {
      const response = await api.get(
        "/safety/sos/active/", { timeout: 8000 }
      );

      if (!componentMountedRef.current) return;
      if (typeof response.data?.active !== "boolean") {
        throw new Error("SOS status could not be verified.");
      }
      setStatusCheck("known");
      if (statusCheck === "unknown") setSosError("");

      if (response.data.active === true) {
        const sos = response.data.sos || {};

        setSosActive(true);
        setSosId(sos.id);

        setDeliveryKnown(false);
        setSmsSentCount(0);
        setSmsFailedCount(0);

        if (
          sos.latitude != null &&
          sos.longitude != null
        ) {
          setSosLocation({
            latitude: Number(sos.latitude),
            longitude: Number(sos.longitude),
            accuracy: sos.location_accuracy,
          });
        } else {
          setSosLocation(null);
        }

        if (sos.id) {
          startLiveTracking(sos.id);
        } else {
          setTrackingStatus("unavailable");
        }
      } else {
        stopLiveTracking();

        setSosActive(false);
        setSosId(null);
        setSosLocation(null);
        setTrackingStatus("idle");
        setDeliveryKnown(false);
      }
    } catch (requestError) {
      if (componentMountedRef.current) setStatusCheck("unknown");
      console.warn(
        "Unable to load active SOS:",
        requestError.response?.data || requestError
      );
    }
  }

  // =====================================================
  // INITIAL LOAD AND CLEANUP
  // =====================================================

  useEffect(() => {
    componentMountedRef.current = true;

    loadContacts();
    loadActiveSOS();

    return () => {
      componentMountedRef.current = false;
      stopLiveTracking();
    };

    // Initial data loading only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // =====================================================
  // CONTACT FORM CHANGE
  // =====================================================

  function handleContactChange(event) {
    const { name, value } = event.target;

    setContactForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // =====================================================
  // ADD TRUSTED CONTACT
  // =====================================================

  async function addTrustedContact(event) {
    event.preventDefault();

    setContactsError("");

    if (!contactForm.name.trim()) {
      setContactsError(
        "Please enter the contact name."
      );
      return;
    }

    if (!contactForm.phone_number.trim()) {
      setContactsError(
        "Please enter a phone number."
      );
      return;
    }

    if (contacts.length >= 3) {
      setContactsError(
        "You can add up to 3 trusted contacts."
      );
      return;
    }

    try {
      setSavingContact(true);

      const response = await api.post(
        "/safety/trusted-contacts/",
        {
          name: contactForm.name.trim(),
          relationship: contactForm.relationship.trim(),
          phone_number: contactForm.phone_number.trim(),
        }
      );

      setContacts((current) => [
        ...current,
        response.data,
      ]);

      setContactForm({
        name: "",
        relationship: "",
        phone_number: "",
      });

      setShowContactForm(false);
    } catch (requestError) {
      console.error(
        "Unable to add trusted contact:",
        requestError.response?.data || requestError
      );

      setContactsError(
        requestError.response?.data?.phone_number?.[0] ||
          requestError.response?.data?.detail ||
          "Unable to add trusted contact."
      );
    } finally {
      setSavingContact(false);
    }
  }

  // =====================================================
  // DELETE TRUSTED CONTACT
  // =====================================================

  async function deleteTrustedContact(contact) {
    if (!contact?.id) return;

    const confirmed = window.confirm(
      `Remove ${contact.name} from your trusted contacts?`
    );

    if (!confirmed) return;

    try {
      setDeletingContactId(contact.id);

      await api.delete(
        `/safety/trusted-contacts/${contact.id}/`
      );

      setContacts((current) =>
        current.filter(
          (item) => item.id !== contact.id
        )
      );
    } catch (requestError) {
      console.error(
        "Unable to remove trusted contact:",
        requestError.response?.data || requestError
      );

      setContactsError(
        requestError.response?.data?.detail ||
          "Unable to remove trusted contact."
      );
    } finally {
      setDeletingContactId(null);
    }
  }

  // =====================================================
  // GET BEST AVAILABLE GPS LOCATION
  // =====================================================

  function getCurrentLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(
          new Error(
            "GPS is not supported by this browser."
          )
        );
        return;
      }

      let bestPosition = null;
      let watchId = null;
      let timeoutId = null;
      let settled = false;

      const finish = (error = null) => {
        if (settled) return;

        settled = true;

        if (watchId !== null) {
          navigator.geolocation.clearWatch(watchId);
        }

        if (timeoutId !== null) {
          window.clearTimeout(timeoutId);
        }

        if (bestPosition) {
          resolve({
            latitude: bestPosition.coords.latitude,
            longitude: bestPosition.coords.longitude,
            accuracy: bestPosition.coords.accuracy,
          });
        } else {
          reject(
            error ||
              new Error(
                "Unable to obtain your GPS location."
              )
          );
        }
      };

      watchId = navigator.geolocation.watchPosition(
        (position) => {
          // Keep the location with the best accuracy.
          if (
            !bestPosition ||
            position.coords.accuracy <
              bestPosition.coords.accuracy
          ) {
            bestPosition = position;
          }

          // Accept early if accuracy is within 50 metres.
          if (position.coords.accuracy <= 50) {
            finish();
          }
        },

        (error) => {
          console.error("GPS error:", error);

          if (bestPosition) {
            finish();
          } else {
            finish(error);
          }
        },

        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 15000,
        }
      );

      // Wait up to 12 seconds for a better GPS reading.
      timeoutId = window.setTimeout(() => {
        finish();
      }, 12000);
    });
  }

  // =====================================================
  // ACTIVATE SOS - ONE TAP
  // =====================================================

  async function activateSOS() {
    if (sosLoading || sosActive || sosActionRef.current || loadingContacts || statusCheck !== "known") {
      return;
    }

    if (contacts.length === 0) {
      setSosError(
        "Please add at least one trusted contact before activating SOS."
      );
      return;
    }

    sosActionRef.current = true;
    setSosLoading(true);

    setSosError("");
    setSosMessage("");

    setSmsSentCount(0);
    setSmsFailedCount(0);

    setDeliveryKnown(false);

    let location = null;

    try {
      // STEP 1: GET GPS LOCATION

      try {
        location = await getCurrentLocation();

        setSosLocation(location);
      } catch (locationError) {
        console.warn(
          "Location unavailable:",
          locationError
        );

        setSosLocation(null);
      }

      // STEP 2: SEND SOS REQUEST TO DJANGO

      const response = await api.post(
        "/safety/sos/",
        {
          latitude:
            location?.latitude != null
              ? location.latitude.toFixed(6)
              : null,

          longitude:
            location?.longitude != null
              ? location.longitude.toFixed(6)
              : null,

          location_accuracy:
            location?.accuracy ?? null,
        }
      );

      // STEP 3: SAVE SOS ID

      const sosData =
        response.data?.sos || response.data;

      const returnedSosId =
        sosData?.id || null;

      setSosId(returnedSosId);

      // A successful API response means the SOS event
      // was created, even if SMS delivery failed.

      setSosActive(true);
      setStatusCheck("known");

      if (returnedSosId) {
        startLiveTracking(returnedSosId);
      } else {
        setTrackingStatus("unavailable");
      }

      // SMS counts are indications from the backend, not proof of receipt.
      const count = value => (typeof value === "number" ||
        (typeof value === "string" && value.trim() !== "")) &&
        Number.isInteger(Number(value)) && Number(value) >= 0
          ? Number(value) : null;
      const sent = count(response.data?.sms_sent ?? sosData?.sms_sent);
      const started = count(response.data?.sms_started ?? sosData?.sms_started);
      const failed = count(response.data?.sms_failed ?? sosData?.sms_failed);
      const reported = sent ?? started;
      setSmsSentCount(reported);
      setSmsFailedCount(failed);
      setSmsOutcomeLabel(sent != null ? "Reported sent" : "Dispatch started");
      setDeliveryKnown(reported != null || failed != null);
      if (reported > 0) {
        setSosMessage("SOS is active. SMS dispatch was reported; receipt is not confirmed.");
        if (failed > 0) setSosError("Some messages reportedly failed. Contact trusted people directly if possible.");
      } else {
        setSosMessage("");
        setSosError("SOS is active, but SMS dispatch is not confirmed. Contact trusted people or emergency services directly if needed.");
      }
    } catch (requestError) {
      console.error(
        "SOS activation failed:",
        requestError.response?.status,
        requestError.response?.data || requestError
      );

      setSosActive(false);
      setSosId(null);
      setDeliveryKnown(false);
      setStatusCheck("unknown");
      setTrackingStatus("idle");

      stopLiveTracking();

      setSosError(
        requestError.response?.data?.detail ||
          "SOS activation could not be confirmed. Check the alert status or contact someone directly."
      );
    } finally {
      sosActionRef.current = false;
      setSosLoading(false);
    }
  }

  // =====================================================
  // MARK SAFE
  // =====================================================

  async function markSafe() {
    if (sosActionRef.current || sosLoading || statusCheck === "checking") return;
    if (!sosId) {
      setSosError("The active alert could not be identified. Refresh SOS status and try again. Ending the alert has not been confirmed.");
      setStatusCheck("unknown");
      return;
    }

    sosActionRef.current = true;
    try {
      setSosLoading(true);
      setSosError("");

      await api.post(
        `/safety/sos/${sosId}/safe/`
      );

      // Stop sending GPS updates after marking safe.
      stopLiveTracking();

      setSosActive(false);
      setSosId(null);
      setSosLocation(null);
      setTrackingStatus("idle");
      setStatusCheck("known");

      setSmsSentCount(0);
      setSmsFailedCount(0);

      setDeliveryKnown(false);

      setSosMessage(
        "You have been marked safe."
      );
    } catch (requestError) {
      console.error(
        "Unable to mark safe:",
        requestError.response?.data || requestError
      );

      setSosError(
        requestError.response?.data?.detail ||
          "Unable to update your safety status."
      );
    } finally {
      sosActionRef.current = false;
      setSosLoading(false);
    }
  }

  // =====================================================
  // PAGE UI — emergency action first, contact management alongside.
  // =====================================================
  const statusLabel = statusCheck === "checking" ? "Checking alert status"
    : sosActive ? (statusCheck === "unknown" ? "Active · status unconfirmed" : "SOS active")
    : statusCheck === "unknown" ? "Alert status unconfirmed"
    : "No active SOS";
  const locationAccuracy = sosLocation?.accuracy != null &&
    String(sosLocation.accuracy).trim() !== "" &&
    Number.isFinite(Number(sosLocation.accuracy)) && Number(sosLocation.accuracy) >= 0
      ? Math.round(Number(sosLocation.accuracy)) : null;
  const trackingLabel = {
    idle: "Live updates not running",
    waiting: "Waiting for a location update",
    updating: "Sending location update…",
    sent: "Location update accepted by the server",
    unavailable: "Location tracking unavailable",
    failed: "Latest location update failed",
  }[trackingStatus];
  const canActivate = !sosActive && !sosLoading && !loadingContacts && contacts.length > 0 && statusCheck === "known";
  const contactCountLabel = contacts.length === 1 ? "1 trusted contact" : `${contacts.length} trusted contacts`;

  function callHref(number) {
    const clean = String(number || "").replace(/[\s().-]/g, "");
    return /^\+?\d{6,15}$/.test(clean) ? `tel:${clean}` : null;
  }

  return (
    <main className="fk-sos-editorial">
      <div className="fks-wrap">
        <Link to="/connect-dashboard" className="fks-back"><ArrowLeft size={17} /> Back to dashboard</Link>
        <header className="fks-header">
          <div className="fks-header-icon"><ShieldCheck size={30} aria-hidden="true" /></div>
          <div>
            <h1>Safety &amp; SOS</h1>
            <p>Send an emergency alert to people you trust, with your location when available.</p>
          </div>
        </header>

        <aside className="fks-emergency-note" aria-label="Important emergency guidance">
          <AlertTriangle size={22} aria-hidden="true" />
          <div><strong>In immediate danger?</strong><p>Contact local emergency services directly. FoodKindl is not an emergency-response service; do not wait for an app alert.</p></div>
        </aside>

        <div className="fks-layout">
          <section className={`fks-card fks-control${sosActive ? " is-active" : ""}`} aria-labelledby="fks-control-heading">
            <div className="fks-control-top">
              <div><h2 id="fks-control-heading">Emergency alert</h2><p>One tap requests an SOS alert to your trusted contacts.</p></div>
              <span className={`fks-status-pill ${sosActive ? "is-active" : statusCheck === "known" ? "is-inactive" : "is-unknown"}`} role="status"><i aria-hidden="true" />{statusLabel}</span>
            </div>

            <div className="fks-action-area">
              <button
                type="button"
                className={`fks-sos-button${sosActive ? " is-alert-active" : ""}`}
                onClick={activateSOS}
                disabled={!canActivate}
                aria-label={sosActive ? "SOS already active" : sosLoading ? "Sending SOS" : "Activate SOS"}
              >
                <AlertTriangle size={34} strokeWidth={2.1} aria-hidden="true" />
                <span className="fks-sos-button-title">SOS</span>
                <span>{sosActive ? "Alert active" : sosLoading ? "Sending alert…" : statusCheck === "checking" || loadingContacts ? "Checking readiness…" : statusCheck === "unknown" ? "Refresh alert status" : contacts.length === 0 ? "Add a trusted contact" : "Tap once to activate"}</span>
              </button>
              <p className="fks-action-hint" role="status">
                {sosActive ? (sosLoading ? "Ending the current alert…" : "Your SOS is active. End it using I’m safe when you are safe.")
                  : sosLoading ? "Requesting your available location and sending the alert."
                  : statusCheck === "checking" ? "Checking for an existing alert…"
                  : statusCheck === "unknown" ? "Alert status could not be verified. Refresh status before trying again."
                  : loadingContacts ? "Loading trusted contacts…"
                  : contacts.length === 0 ? "Add at least one trusted contact to enable SOS."
                  : `Alert your ${contactCountLabel}. Use SOS only when you need help.`}
              </p>
              {!sosActive && !loadingContacts && contacts.length === 0 && (
                <a className="fks-inline-link" href="#fks-contacts" onClick={() => setShowContactForm(true)}><Plus size={15} /> Add a trusted contact</a>
              )}
              {!sosActive && statusCheck === "unknown" && (
                <button type="button" className="fks-secondary" onClick={loadActiveSOS} disabled={sosLoading}>Refresh alert status</button>
              )}
            </div>
            {!sosActive ? (
              <>
                <div className="fks-expectations">
                  <div><span className="fks-feature-icon"><Phone size={20} /></span><span><strong>Emergency SMS</strong><small>Sent through the alert service to saved contacts; receipt is not guaranteed.</small></span></div>
                  <div><span className="fks-feature-icon"><MapPin size={20} /></span><span><strong>Location sharing</strong><small>Uses available GPS with permission. Updates require this page to remain open and connected.</small></span></div>
                </div>
              </>
            ) : (
              <div className="fks-active-content">
                <div className="fks-active-banner" role="status"><ShieldAlert size={30} aria-hidden="true" /><div><strong>SOS activated</strong><p>The alert is active. This does not confirm that a contact has received it.</p></div></div>
                <section className="fks-status-card">
                  <div className="fks-status-heading"><MapPin size={20} /><h3>Location</h3></div>
                  <p className="fks-status-value">{sosLocation ? "Location available" : "Location unavailable"}</p>
                  <p>{locationAccuracy != null ? `Estimated accuracy: ${locationAccuracy} metres` : "Accuracy not available"}</p>
                  <p className={`fks-tracking-line${["failed","unavailable"].includes(trackingStatus) ? " is-warning" : ""}`}>{trackingLabel || "Location status unknown"}</p>
                  <p className="fks-microcopy">Keep this page open and connected for location updates.</p>
                  {locationAccuracy != null && locationAccuracy > 100 && <p className="fks-warning-text">Location may be inaccurate. Only move if it is safe to do so.</p>}
                </section>
                <section className="fks-status-card">
                  <div className="fks-status-heading"><Phone size={20} /><h3>SMS status</h3></div>
                  {deliveryKnown ? (
                    <div className="fks-sms-grid">
                      <div><strong>{smsSentCount ?? "—"}</strong><span>{smsOutcomeLabel}</span></div>
                      <div className={smsFailedCount > 0 ? "is-warning" : ""}><strong>{smsFailedCount ?? "—"}</strong><span>Reported failed</span></div>
                    </div>
                  ) : <p>SMS dispatch status is unavailable. Receipt has not been confirmed.</p>}
                  <p className="fks-microcopy">Reported dispatch is not a delivery receipt.</p>
                </section>
                <button type="button" className="fks-safe-button" onClick={markSafe} disabled={sosLoading || statusCheck === "checking"}><CheckCircle2 size={21} />{sosLoading ? "Ending alert…" : "I’m safe — end SOS"}</button>
                {(!sosId || statusCheck === "unknown") && <button type="button" className="fks-secondary" onClick={loadActiveSOS} disabled={sosLoading || statusCheck === "checking"}>Refresh alert status</button>}
              </div>
            )}
            {sosError && <div className="fks-feedback fks-error" role="alert"><AlertTriangle size={19} /><span>{sosError}</span></div>}
            {sosMessage && <div className={`fks-feedback ${sosActive ? "fks-info" : "fks-success"}`} role="status">{sosActive ? <ShieldAlert size={19} /> : <CheckCircle2 size={19} />}<span>{sosMessage}</span></div>}
          </section>

          <aside id="fks-contacts" className="fks-card fks-contacts" aria-labelledby="fks-contacts-heading">
            <div className="fks-contacts-heading">
              <span className="fks-contact-header-icon"><ContactRound size={24} /></span>
              <div><h2 id="fks-contacts-heading">Trusted contacts</h2><p>People who can receive your SOS.</p></div>
              <span className="fks-contact-count" aria-label={`${contacts.length} of 3 contacts`}>{contacts.length}/3</span>
            </div>
            <div className="fks-contact-progress" aria-hidden="true">
              {[0,1,2].map(index => <i key={index} className={index < contacts.length ? "is-filled" : ""} />)}
            </div>
            {contactsError && <div className="fks-feedback fks-error" role="alert"><AlertTriangle size={17} /><span>{contactsError}</span></div>}
            {loadingContacts ? <p className="fks-loading" role="status">Loading trusted contacts…</p> : (
              contacts.length ? <div className="fks-contact-list">
                {contacts.map(contact => (
                  <article key={contact.id} className="fks-contact-row">
                    <div className="fks-contact-avatar"><UserRound size={22} aria-hidden="true" /></div>
                    <div className="fks-contact-info"><strong>{contact.name}</strong><span>{contact.relationship || "Trusted contact"}</span>
                      {callHref(contact.phone_number) ? <a href={callHref(contact.phone_number)}><Phone size={14} />{contact.phone_number}</a> : <small>{contact.phone_number}</small>}
                    </div>
                    <button type="button" className="fks-delete-button" onClick={() => deleteTrustedContact(contact)} disabled={deletingContactId != null} aria-label={`Remove ${contact.name}`} title="Remove contact">
                      {deletingContactId === contact.id ? "…" : <Trash2 size={18} />}
                    </button>
                  </article>
                ))}
              </div> : <div className="fks-empty"><ContactRound size={29} aria-hidden="true" /><strong>{contactsError ? "Contacts unavailable" : "Add someone you trust"}</strong><p>{contactsError ? "Reload your contact list to try again." : "Save up to three contacts to enable the SOS feature."}</p></div>
            )}
            {contactsError && !loadingContacts && <button type="button" className="fks-secondary fks-full" onClick={loadContacts}>Reload contacts</button>}
            {!loadingContacts && contacts.length < 3 && !showContactForm && (
              <button type="button" className="fks-add-button" onClick={() => setShowContactForm(true)}><Plus size={19} /> Add trusted contact</button>
            )}
            {showContactForm && contacts.length < 3 && (
              <form className="fks-contact-form" onSubmit={addTrustedContact}>
                <div className="fks-form-head"><h3>New trusted contact</h3><button type="button" className="fks-delete-button" aria-label="Close contact form" disabled={savingContact} onClick={() => { setShowContactForm(false); setContactForm({name:"",relationship:"",phone_number:""}); }}><X size={19} /></button></div>
                <label>Full name<input name="name" value={contactForm.name} onChange={handleContactChange} placeholder="Contact name" required /></label>
                <label>Relationship<input name="relationship" value={contactForm.relationship} onChange={handleContactChange} placeholder="Friend, family…" /></label>
                <label>Phone number<input type="tel" name="phone_number" value={contactForm.phone_number} onChange={handleContactChange} placeholder="+91 …" required /></label>
                <button type="submit" className="fks-add-button" disabled={savingContact || loadingContacts}>{savingContact ? "Saving…" : "Save contact"}</button>
              </form>
            )}
            {!loadingContacts && contacts.length >= 3 && <p className="fks-contact-limit">You have reached the three-contact limit.</p>}
            <div className="fks-contact-note"><ShieldCheck size={18} /><p>Choose people who have agreed to receive your emergency alerts. Check their phone numbers before you need SOS.</p></div>
          </aside>
        </div>
      </div>
    </main>
  );
}
