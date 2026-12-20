import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import api from "../../api";
import ShareExperience from "../ShareExperience";

import heroImage from "../../assets/cook-together-hero.png";

import {
  publishCookTogether,
  saveCookTogether,
  searchFoodKindlMembers,
} from "./cookTogetherApi";

import "./CookTogetherCreate.css";
import "./CookTogetherGuests.css";


const initialForm = {
  title: "",
  dish: "",
  description: "",

  event_date: "",
  start_time: "",

  location_name: "",
  exact_address: "",

  visibility: "public",

  women_only: false,
  host_approval_required: false,

  maximum_guests: 6,
  dietary_notes: "",

  invited_members: [],

  agreed: false,
};


const dishSuggestions = [
  "Pasta night",
  "Comfort food",
  "Something healthy",
  "Use what I have",
  "Surprise me",
];


function getMemberName(member) {
  const candidates = [
    member?.full_name,
    member?.profile?.full_name,
    [member?.first_name, member?.last_name].filter(Boolean).join(" "),
    member?.username,
  ];
  return candidates.map(value => String(value ?? "").trim())
    .find(value => value && !value.includes("@")) || "FoodKindl member";
}

// Never infer gender from a name or photograph. A server-provided eligibility
// flag is preferred; fall back to a gender field explicitly returned by the API.
function isEligibleForWomenOnly(member) {
  const eligibility = member?.eligible_for_women_only ?? member?.profile?.eligible_for_women_only;
  if (typeof eligibility === "boolean") return eligibility;
  const gender = String(member?.profile?.gender ?? member?.gender ?? "").trim().toLowerCase();
  return ["female", "woman", "women", "f"].includes(gender);
}

function formatPreviewDate(
  eventDate,
  startTime
) {
  if (
    !eventDate ||
    !startTime
  ) {
    return "Date and time to be set";
  }

  try {
    const value =
      `${eventDate}T${startTime}`;

    return new Intl.DateTimeFormat(
      "en-IN",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    ).format(
      new Date(value)
    );
  } catch {
    return `${eventDate} at ${startTime}`;
  }
}


function formatCreatedTime(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function CookTogetherCreate({
  currentUser,
  onClose,
  onPublished,
  onOpenAiKitchen,
}) {
  const [
    form,
    setForm,
  ] = useState(initialForm);

  const [
    openSection,
    setOpenSection,
  ] = useState("food");

  const [
    inviteId,
    setInviteId,
  ] = useState(null);

  const [
    busy,
    setBusy,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    publishedInvite,
    setPublishedInvite,
  ] = useState(null);


  const [createdAt, setCreatedAt] = useState(null);

  const accessToken =
    localStorage.getItem("foodkindl_access") ||
    localStorage.getItem("access") ||
    localStorage.getItem("access_token") || "";
  const [reviewEligible, setReviewEligible] = useState(false);

  useEffect(() => {
    setReviewEligible(false);
    if (!publishedInvite || !accessToken) return;
    const controller = new AbortController();
    api.get("/testimonials/eligibility/", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setReviewEligible(data?.completed_features?.includes("cook_together") === true);
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) console.error("Cook Together review eligibility:", error);
      });
    return () => controller.abort();
  }, [publishedInvite, accessToken]);

  const title = useMemo(
    () =>
      form.title ||
      `${
        form.dish ||
        "Cook Together"
      } gathering`,
    [
      form.title,
      form.dish,
    ]
  );


  function update(
    name,
    value
  ) {
    setForm(
      current => ({
        ...current,
        [name]: value,
      })
    );

    setError("");
  }


  function updateGuests(transform) {
    setForm(current => ({ ...current, ...transform(current) }));
    setError("");
  }

  function toggleSection(
    section
  ) {
    setOpenSection(
      current =>
        current === section
          ? ""
          : section
    );

    setError("");
  }


  function validateForPublish() {
    if (!form.dish.trim()) {
      setOpenSection("food");

      setError(
        "Please add what you would like to cook."
      );

      return false;
    }

    if (
      !form.event_date ||
      !form.start_time ||
      !form.location_name.trim()
    ) {
      setOpenSection("place");

      setError(
        "Please add the date, time and location."
      );

      return false;
    }

    if (!form.exact_address.trim()) {
      setOpenSection("place");

      setError(
        "Please add the exact address for invited members."
      );

      return false;
    }

    if (!form.agreed) {
      setError(
        "Please agree to the FoodKindl Community Guidelines."
      );

      return false;
    }

    return true;
  }


  async function persist(
    publish = false
  ) {
    if (
      publish &&
      !validateForPublish()
    ) {
      return false;
    }

    if (
      form.invited_members.length > form.maximum_guests ||
      (form.women_only && form.invited_members.some(member => !member.womenEligible))
    ) {
      setOpenSection("guests");
      setError("Please review your selected guests before saving.");
      return false;
    }

    setBusy(true);
    setError("");

    try {
      const payload = {
        title,

        dish:
          form.dish.trim(),

        description:
          form.description.trim(),

        event_date:
          form.event_date ||
          null,

        start_time:
          form.start_time ||
          null,

        location_name:
          form.location_name.trim(),

        exact_address:
          form.exact_address.trim(),

        visibility:
          "public",

        verified_only: false,

        women_only:
          form.women_only,

        host_approval_required:
          false,

        maximum_guests:
          Number(
            form.maximum_guests
          ) || 1,

        dietary_notes:
          form.dietary_notes.trim(),

        invited_member_ids:
          form.invited_members.map(member => member.id),
      };

      const saved =
        await saveCookTogether(
          payload,
          inviteId
        );

      setInviteId(
        saved.id
      );
      if (saved.created_at) setCreatedAt(saved.created_at);

      if (publish) {
        const published =
          await publishCookTogether(
            saved.id
          );

        if (published.created_at) setCreatedAt(published.created_at);
        setPublishedInvite(
          published
        );
      }

      return true;
    } catch (
      requestError
    ) {
      setError(
        requestError?.message ||
        "Could not save this Cook Together."
      );

      return false;
    } finally {
      setBusy(false);
    }
  }


  function handleCancel() {
    if (onClose) {
      onClose();
      return;
    }

    window.history.back();
  }


  function handlePublishedDone() {
    onPublished?.(
      publishedInvite
    );

    if (onClose) {
      onClose();
      return;
    }

    window.location.assign(
      "/food-invites"
    );
  }


  if (publishedInvite) {
    return (
      <main className="ct-new-page">

        <section className="ct-published">

          <span className="ct-published__icon">
            ✓
          </span>

          <span className="ct-kicker">
            COOK TOGETHER PUBLISHED
          </span>

          <h1>
            Your invite is live.
          </h1>

          <p>
            The people you selected will see this
            invitation under their Pending invites.
          </p>

          <p>Created: {formatCreatedTime(publishedInvite.created_at || createdAt)}</p>

          {reviewEligible && (
            <div style={{ width: "100%", margin: "20px 0", textAlign: "left" }}>
              <ShareExperience
                feature="cook_together"
                eligible={reviewEligible}
                accessToken={accessToken}
              />
            </div>
          )}

          <button
            type="button"
            className="ct-primary-button"
            onClick={
              handlePublishedDone
            }
          >
            Done
          </button>

        </section>

      </main>
    );
  }


  return (
    <main className="ct-new-page">

      <header className="ct-new-heading">

        <span className="ct-kicker">
          COOK TOGETHER
        </span>

        <h1>
          Plan a meal together
        </h1>

        <p>
          Real food. Real people.
          A happier table.
        </p>

      </header>


      <div className="ct-new-layout">

        <section className="ct-accordion-column">

          <FoodSection
            form={form}
            update={update}
            isOpen={
              openSection ===
              "food"
            }
            toggle={() =>
              toggleSection(
                "food"
              )
            }
            openNext={() =>
              setOpenSection(
                "place"
              )
            }
            onOpenAiKitchen={
              onOpenAiKitchen
            }
          />


          <PlaceSection
            form={form}
            update={update}
            isOpen={
              openSection ===
              "place"
            }
            toggle={() =>
              toggleSection(
                "place"
              )
            }
            openNext={() =>
              setOpenSection(
                "guests"
              )
            }
          />


          <GuestSection
            form={form}
            update={update}
            updateGuests={updateGuests}
            currentUser={currentUser}
            isOpen={
              openSection ===
              "guests"
            }
            toggle={() =>
              toggleSection(
                "guests"
              )
            }
          />


          <label className="ct-guidelines">

            <input
              type="checkbox"
              checked={
                form.agreed
              }
              onChange={event =>
                update(
                  "agreed",
                  event.target.checked
                )
              }
            />

            <span>
              I agree to the{" "}

              <a
                href="/community-guidelines"
                target="_blank"
                rel="noreferrer"
              >
                FoodKindl Community Guidelines
              </a>
            </span>

          </label>


          {error && (
            <div
              className="ct-error"
              role="alert"
            >
              {error}
            </div>
          )}


          <div className="ct-bottom-actions">

            <button
              type="button"
              className="ct-text-button"
              onClick={
                handleCancel
              }
            >
              Cancel
            </button>

            <button
              type="button"
              className="ct-secondary-button"
              disabled={busy}
              onClick={() =>
                persist(false)
              }
            >
              {busy
                ? "Saving..."
                : "Save draft"}
            </button>

          </div>

        </section>


        <LivePreview
          createdAt={createdAt}
          form={form}
          currentUser={
            currentUser
          }
          busy={busy}
          onPublish={() =>
            persist(true)
          }
        />

      </div>

    </main>
  );
}


function AccordionHeader({
  number,
  title,
  description,
  isOpen,
  onClick,
}) {
  return (
    <button
      type="button"
      className="ct-accordion-header"
      aria-expanded={
        isOpen
      }
      onClick={onClick}
    >

      <span className="ct-step-number">
        {number}
      </span>

      <span className="ct-accordion-copy">

        <strong>
          {title}
        </strong>

        <small>
          {description}
        </small>

      </span>

      <span className="ct-chevron">
        {isOpen
          ? "⌃"
          : "⌄"}
      </span>

    </button>
  );
}


function FoodSection({
  form,
  update,
  isOpen,
  toggle,
  openNext,
  onOpenAiKitchen,
}) {
  function openAiKitchen() {
    if (onOpenAiKitchen) {
      onOpenAiKitchen({
        dish:
          form.dish,
      });

      return;
    }

    const query =
      form.dish
        ? `?dish=${encodeURIComponent(
            form.dish
          )}`
        : "";

    window.location.assign(
      `/ai-kitchen${query}`
    );
  }


  return (
    <article
      className={
        isOpen
          ? "ct-accordion is-open"
          : "ct-accordion"
      }
    >

      <AccordionHeader
        number="1"
        title="What are you cooking?"
        description="Share your idea, a dish, or a few ingredients. Get inspiration from AI or go with your own."
        isOpen={isOpen}
        onClick={toggle}
      />


      {isOpen && (
        <div className="ct-accordion-body">

          <div className="ct-dish-entry">

            <input
              type="text"
              value={
                form.dish
              }
              placeholder="e.g. Homemade pasta, a cozy curry, or something seasonal..."
              onChange={event =>
                update(
                  "dish",
                  event.target.value
                )
              }
            />

            <button
              type="button"
              className="ct-ai-button"
              onClick={
                openAiKitchen
              }
            >
              ✦ Ask AI Kitchen
            </button>

          </div>


          <div className="ct-suggestion-list">

            {dishSuggestions.map(
              suggestion => (
                <button
                  type="button"
                  key={
                    suggestion
                  }
                  className={
                    form.dish ===
                    suggestion
                      ? "is-selected"
                      : ""
                  }
                  onClick={() =>
                    update(
                      "dish",
                      suggestion
                    )
                  }
                >
                  {suggestion}
                </button>
              )
            )}

          </div>


          <label className="ct-field">

            <span>
              Add a short description
            </span>

            <textarea
              value={
                form.description
              }
              placeholder="Tell people what makes this meal special..."
              onChange={event =>
                update(
                  "description",
                  event.target.value
                )
              }
            />

          </label>


          <button
            type="button"
            className="ct-section-next"
            onClick={
              openNext
            }
          >
            Choose date and place →
          </button>

        </div>
      )}

    </article>
  );
}


function PlaceSection({
  form,
  update,
  isOpen,
  toggle,
  openNext,
}) {
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState("");
  const locationRequest = useRef(0);

  useEffect(() => () => { locationRequest.current += 1; }, [isOpen]);

  function detectLocation() {
    if (!navigator.geolocation) {
      setLocationNotice("Location is unavailable. Enter your area manually.");
      return;
    }
    const requestId = ++locationRequest.current;
    setLocating(true);
    setLocationNotice("");
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      if (requestId !== locationRequest.current) return;
      try {
        const { data } = await api.get("/reverse-geocode/", {
          params: { lat: coords.latitude, lon: coords.longitude },
          timeout: 15000,
        });
        if (requestId !== locationRequest.current) return;
        const area = typeof data?.location_name === "string" ? data.location_name.trim() : "";
        if (!area) throw new Error("No locality found");
        update("location_name", area);
        setLocationNotice("Location detected. Please confirm the area or edit it.");
      } catch {
        if (requestId === locationRequest.current) setLocationNotice("Could not detect your area. Please enter it manually.");
      } finally {
        if (requestId === locationRequest.current) setLocating(false);
      }
    }, error => {
      if (requestId !== locationRequest.current) return;
      setLocating(false);
      setLocationNotice(error.code === 1 ? "Location permission denied. Enter your area manually." : "Could not get your location. Enter your area manually.");
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  }

  useEffect(() => {
    if (!isOpen) setLocating(false);
  }, [isOpen]);

  const minimumDate =
    new Date()
      .toISOString()
      .split("T")[0];


  return (
    <article
      className={
        isOpen
          ? "ct-accordion is-open"
          : "ct-accordion"
      }
    >

      <AccordionHeader
        number="2"
        title="When and where?"
        description="Pick a date, time and setting — at home or nearby."
        isOpen={isOpen}
        onClick={toggle}
      />


      {isOpen && (
        <div className="ct-accordion-body">

          <div className="ct-two-fields">

            <label className="ct-field">

              <span>
                Date *
              </span>

              <input
                type="date"
                min={
                  minimumDate
                }
                value={
                  form.event_date
                }
                onClick={event =>
                  event.currentTarget
                    .showPicker?.()
                }
                onChange={event =>
                  update(
                    "event_date",
                    event.target.value
                  )
                }
              />

            </label>


            <label className="ct-field">

              <span>
                Time *
              </span>

              <input
                type="time"
                value={
                  form.start_time
                }
                onClick={event =>
                  event.currentTarget
                    .showPicker?.()
                }
                onChange={event =>
                  update(
                    "start_time",
                    event.target.value
                  )
                }
              />

            </label>

          </div>


          <label className="ct-field">

            <span>
              Area or venue *
            </span>

            <input
              type="text"
              value={
                form.location_name
              }
              placeholder="e.g. Nagasandra, Bengaluru"
              onChange={event => {
                locationRequest.current += 1;
                setLocating(false);
                setLocationNotice("");
                update("location_name", event.target.value);
              }}
            />
          </label>
          <button type="button" className="ct-secondary-button"
            disabled={locating} onClick={detectLocation}>
            {locating ? "Detecting location…" : "⌖ Use my current location"}
          </button>
          {locationNotice && <p className="ct-location-note" role="status">{locationNotice}</p>}


          <label className="ct-field">

            <span>
              Exact address *
            </span>

            <textarea
              value={
                form.exact_address
              }
              placeholder="House, apartment, clubhouse or venue details"
              onChange={event =>
                update(
                  "exact_address",
                  event.target.value
                )
              }
            />

          </label>


          <div className="ct-location-note">
            📍 The exact address is shown only to
            people directly invited by you.
          </div>


          <button
            type="button"
            className="ct-section-next"
            onClick={
              openNext
            }
          >
            Choose guests →
          </button>

        </div>
      )}

    </article>
  );
}


function GuestSection({ form, update, updateGuests, currentUser, isOpen, toggle }) {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [request, setRequest] = useState({ query: "", delay: 0 });
  const [loading, setLoading] = useState(false);
  const [memberError, setMemberError] = useState("");
  const [notice, setNotice] = useState("");

  const selected = form.invited_members;
  const selectedCount = selected.length;
  const remaining = Math.max(0, form.maximum_guests - selectedCount);
  const full = remaining === 0;
  const currentUserId = Number(currentUser?.id ?? currentUser?.user_id ?? currentUser?.user?.id);

  // Load members when Step 3 opens or the women-only switch changes.
  // Debounce typing, and cancel stale results on closure or at capacity.
  useEffect(() => {
    if (!isOpen || full || !request) return undefined;
    let active = true;
    setLoading(true);
    setMemberError("");
    setMembers([]);
    const timer = setTimeout(() => {
      searchFoodKindlMembers(request.query, { womenOnly: form.women_only })
        .then(results => {
          if (active) setMembers(Array.isArray(results) ? results : []);
        })
        .catch(error => {
          if (active) setMemberError(error?.message || "Could not load FoodKindl members.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, request.delay || 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen, full, request, form.women_only]);

  const results = useMemo(() => {
    const selectedIds = new Set(selected.map(member => member.id));
    const seen = new Set();
    return members.filter(member => {
      const id = Number(member?.id);
      if (!Number.isSafeInteger(id) || id <= 0 || id === currentUserId ||
          selectedIds.has(id) || seen.has(id) ||
          [member?.profile?.account_type, member?.account_type].some(value =>
            String(value ?? "").trim().toLowerCase() === "partner") ||
          (form.women_only && !isEligibleForWomenOnly(member))) return false;
      seen.add(id);
      return true;
    });
  }, [members, selected, currentUserId, form.women_only]);

  function changeMaximum(delta) {
    updateGuests(current => ({
      maximum_guests: Math.max(
        Math.max(1, current.invited_members.length),
        Math.min(20, current.maximum_guests + delta)
      )
    }));
    setNotice("");
  }

  function setWomenOnly(value) {
    const removed = value ? selected.filter(member => !member.womenEligible).length : 0;
    updateGuests(current => ({
      women_only: value,
      invited_members: value
        ? current.invited_members.filter(member => member.womenEligible)
        : current.invited_members
    }));
    // Reset old search text so the preference immediately displays eligible members.
    setSearch("");
    setMembers([]);
    setMemberError("");
    setLoading(true);
    setRequest({ query: "", delay: 0 });
    setNotice(removed
      ? `${removed} selected ${removed === 1 ? "member was" : "members were"} removed because eligibility for women-only gatherings is not confirmed.`
      : "");
  }

  function removeMember(id) {
    updateGuests(current => ({
      invited_members: current.invited_members.filter(member => member.id !== id)
    }));
    setNotice("");
  }

  function addMember(member) {
    const id = Number(member?.id);
    if (!Number.isSafeInteger(id) || id <= 0 || id === currentUserId ||
        [member?.profile?.account_type, member?.account_type].some(value =>
          String(value ?? "").trim().toLowerCase() === "partner")) return;
    const womenEligible = isEligibleForWomenOnly(member);
    updateGuests(current => {
      if (current.invited_members.length >= current.maximum_guests ||
          current.invited_members.some(item => item.id === id) ||
          (current.women_only && !womenEligible)) return {};
      return {
        invited_members: [...current.invited_members, {
          id, name: getMemberName(member), womenEligible
        }]
      };
    });
    setNotice("");
  }

  function runSearch() {
    if (full) return;
    setMemberError("");
    setMembers([]);
    setLoading(true);
    setRequest({ query: search.trim(), delay: 0 });
  }

  function changeSearch(value) {
    setSearch(value);
    setRequest({ query: value.trim(), delay: 300 });
    setMembers([]);
    setLoading(true);
    setMemberError("");
  }

  return (
    <article className={isOpen ? "ct-accordion is-open" : "ct-accordion"}>
      <AccordionHeader
        number="3"
        title="Who would you like to join?"
        description="Set your guest limit and invite FoodKindl members."
        isOpen={isOpen}
        onClick={toggle}
      />
      {isOpen && (
        <div className="ct-accordion-body ctg-body">
          <section className="ctg-capacity" aria-label="Guest capacity">
            <div className="ctg-capacity-top">
              <div>
                <strong>Maximum guests</strong>
                <span>Guests only, excluding you.</span>
              </div>
              <div className="ctg-counter">
                <button type="button" aria-label="Decrease maximum guests"
                  disabled={form.maximum_guests <= Math.max(1, selectedCount)}
                  onClick={() => changeMaximum(-1)}>−</button>
                <strong aria-live="polite">{form.maximum_guests}</strong>
                <button type="button" aria-label="Increase maximum guests"
                  disabled={form.maximum_guests >= 20}
                  onClick={() => changeMaximum(1)}>+</button>
              </div>
            </div>
            <div className="ctg-status" aria-live="polite">
              <strong>{selectedCount} of {form.maximum_guests} members selected</strong>
              <span className={full ? "ctg-full" : ""}>
                {full ? "Guest limit reached" : `${remaining} ${remaining === 1 ? "spot" : "spots"} available`}
              </span>
            </div>
            <div className="ctg-progress" role="progressbar" aria-label="Guest spots selected"
              aria-valuemin={0} aria-valuemax={form.maximum_guests} aria-valuenow={selectedCount}>
              <span style={{ width: `${(selectedCount / form.maximum_guests) * 100}%` }} />
            </div>
            {selectedCount > 0 && (
              <div className="ctg-chips" aria-label="Selected members">
                {selected.map(member => (
                  <span className="ctg-chip" key={member.id}>
                    <span className="ctg-chip-initial">{member.name.charAt(0).toUpperCase()}</span>
                    <span>{member.name}</span>
                    <button type="button" aria-label={`Remove ${member.name}`}
                      onClick={() => removeMember(member.id)}>×</button>
                  </span>
                ))}
              </div>
            )}
          </section>

          <div className="ctg-preference">
            <Switch label="Women-only gathering" checked={form.women_only} onChange={setWomenOnly} />
            {form.women_only && <p>Only members who have indicated they are women can be selected.</p>}
            {notice && <p className="ctg-notice" role="status">{notice}</p>}
          </div>

          <section className="ctg-invite" aria-label="Invite FoodKindl members">
            <div className="ctg-invite-title">
              <strong>Invite FoodKindl members</strong>
              <small>Directly invited members can see the exact location before accepting.</small>
            </div>
            <div className="ctg-search">
              <input type="search" className="ct-member-search" aria-label="Search FoodKindl members"
                placeholder={full ? "Guest limit reached" : "Search by name…"} value={search}
                disabled={full} onChange={event => changeSearch(event.target.value)}
                onKeyDown={event => {
                  if (event.key === "Enter") { event.preventDefault(); runSearch(); }
                }} />
              <button className="ctg-search-button" type="button" disabled={full}
                onClick={runSearch} aria-expanded={!full && !!request}>
                Search
              </button>
            </div>
            {full ? (
              <div className="ctg-limit" role="status">
                <strong>All guest spots are filled.</strong>
                <span>Remove a member or increase maximum guests to invite someone else.</span>
              </div>
            ) : request && (
              <div className="ctg-results" aria-live="polite" aria-busy={loading}>
                {loading ? <p className="ct-member-message">Searching members…</p>
                  : memberError ? <p className="ct-member-error" role="alert">{memberError}</p>
                  : results.length === 0 ? <p className="ct-member-message">
                    {form.women_only
                      ? "No eligible women found. Try another name. If all searches are empty, check that the member API returns gender or women-only eligibility."
                      : "No matching members available."}
                  </p> : (
                    <div className="ctg-result-list" role="list">
                      {results.map(member => {
                        const id = Number(member.id);
                        const name = getMemberName(member);
                        const location = [member?.profile?.locality, member?.profile?.city]
                          .filter(Boolean).join(", ");
                        return (
                          <div key={id} className="ctg-result" role="listitem">
                            <span className="ctg-avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
                            <div className="ctg-result-info">
                              <strong>{name}</strong>
                              {location && <small>{location}</small>}
                              <a href={`/connect/member/${id}`} target="_blank" rel="noopener noreferrer"
                                aria-label={`View ${name}'s profile (opens in a new tab)`}>View profile ↗</a>
                            </div>
                            <button type="button" className="ctg-add" disabled={full}
                              aria-label={`Invite ${name}`} onClick={() => addMember(member)}>+</button>
                          </div>
                        );
                      })}
                    </div>
                  )}
              </div>
            )}
          </section>

          <label className="ct-field ctg-diet">
            <span>Dietary preferences or allergies</span>
            <input type="text" value={form.dietary_notes} placeholder="Add anything guests should know"
              onChange={event => update("dietary_notes", event.target.value)} />
          </label>
        </div>
      )}
    </article>
  );
}

function Switch({
  label,
  checked,
  onChange,
}) {
  return (
    <label className="ct-switch">

      <span>
        {label}
      </span>

      <input
        type="checkbox"
        checked={checked}
        onChange={event =>
          onChange(
            event.target.checked
          )
        }
      />

      <i />

    </label>
  );
}


function LivePreview({
  createdAt,
  form,
  currentUser,
  busy,
  onPublish,
}) {
  const hostName =
    currentUser?.full_name ||
    currentUser?.name ||
    currentUser?.first_name ||
    "You";

  const hostInitial =
    hostName
      .charAt(0)
      .toUpperCase();


  return (
    <aside className="ct-preview-card">

      <div className="ct-preview-heading">

        <h2>
          Preview
        </h2>

        <span>
          ◉
        </span>

      </div>


      <div
        className="ct-preview-image"
        style={{
          backgroundImage:
            `linear-gradient(
              to bottom,
              rgba(10, 3, 1, 0.04),
              rgba(10, 3, 1, 0.2)
            ), url(${heroImage})`,
        }}
      >

        <div className="ct-preview-quote">
          Good food<br />
          brings<br />
          people<br />
          together ♡
        </div>

      </div>


      <div className="ct-preview-host">

        <div className="ct-preview-avatar">
          {hostInitial}
        </div>

        <div>

          <small>
            Hosted by
          </small>

          <strong>
            {hostName}
          </strong>

          <p>
            🧡 Good food, brighter days
          </p>

        </div>

      </div>


      <div className="ct-preview-details">

        <p>
          <span>👥</span>

          Up to {
            form.maximum_guests
          } guests
          {form.women_only ? " · Women-only gathering" : ""}
        </p>

        <p>
          <span>🌱</span>

          {
            form.dish ||
            "Simple food. Good company."
          }
        </p>

        <p>
          <span>🗓️</span>
          Scheduled: {
            formatPreviewDate(
              form.event_date,
              form.start_time
            )
          }
        </p>

        <p>
          <span>🕒</span>
          Created: {createdAt ? formatCreatedTime(createdAt) : "Recorded when first saved"}
        </p>

        <p>
          <span>⌂</span>

          {
            form.location_name ||
            "Location to be set"
          }
        </p>

      </div>


      <button
        type="button"
        className="ct-primary-button ct-publish-button"
        disabled={busy}
        onClick={
          onPublish
        }
      >
        {busy
          ? "Publishing..."
          : "Publish invite"}
      </button>


      <small className="ct-preview-help">
        You can edit anything before publishing.
      </small>

    </aside>
  );
}