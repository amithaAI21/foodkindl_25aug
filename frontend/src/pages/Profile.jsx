import {

  useEffect,

  useRef,

  useState,

} from "react";

import {

  ArrowLeft,

  Camera,

  CheckCircle2,

  ChefHat,

  MapPin,

  RefreshCw,

  ShieldCheck,

  UserRound,

  Globe2,

  LockKeyhole,

} from "lucide-react";

import {

  Link,

} from "react-router-dom";

import api from "../api";

import {

  useAuth,

} from "../context/AuthContext";

import "../styles/profile.css";
import "../styles/ProfileEditorial.css";

const initialFiles = {

  profile_image_1: null,

  profile_image_2: null,

  profile_image_3: null,

};

// ============================================================

// FOOD MATCH OPTIONS

// ============================================================

const FOOD_INTEREST_OPTIONS = [

  "Home Cooking",

  "Cooking Together",

  "Dining Out",

  "Food Exploring",

  "Baking",

  "Street Food",

  "Healthy Cooking",

  "Food Photography",

  "Food Videos",

  "Learning Recipes",

  "Hosting Food Gatherings",

  "Potluck",

];

const CUISINE_OPTIONS = [

  "Kerala",

  "South Indian",

  "North Indian",

  "Punjabi",

  "Gujarati",

  "Bengali",

  "Goan",

  "Maharashtrian",

  "Andhra",

  "Tamil",

  "Hyderabadi",

  "Chinese",

  "Italian",

  "Thai",

  "Japanese",

  "Korean",

  "Mexican",

  "Mediterranean",

  "Continental",

];

const CONNECTION_OPTIONS = [

  "Cook Together",

  "Dine & Connect",

  "Food Gatherings",

  "Potluck",

  "Food Walks",

  "Learn Recipes",

  "Meet New People",

];

// ============================================================

// DIETARY PREFERENCE

// ============================================================

function normalizeDietaryPreference(value) {

  const v = String(value || "").toLowerCase();

  if (["vegetarian", "veg"].includes(v)) return "vegetarian";

  if (["non_vegetarian", "non-vegetarian", "non_veg", "non-veg"].includes(v)) return "non_vegetarian";

  return "other";

}

// ============================================================

// COMMA-SEPARATED FIELD HELPERS

// ============================================================

function stringToArray(

  value

) {

  if (!value) {

    return [];

  }

  if (Array.isArray(value)) {

    return value

      .map(

        (item) =>

          String(item).trim()

      )

      .filter(Boolean);

  }

  return String(value)

    .split(",")

    .map(

      (item) =>

        item.trim()

    )

    .filter(Boolean);

}

function arrayToString(

  values

) {

  return values.join(",");

}

// ============================================================

// NETLIFY BLOB UPLOAD

// ============================================================

async function uploadMediaToNetlify(file, uploadType = "public") {

  if (!file) throw new Error("No photo selected.");

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {

    throw new Error("Profile photos must be JPG, PNG or WebP.");

  }

  if (file.size > 4 * 1024 * 1024) {

    throw new Error("Each profile photo must be smaller than 4 MB.");

  }

  const formData = new FormData();

  formData.append("file", file);

  formData.append("upload_type", uploadType);

  // Must match the actual Netlify Function filename, media-upload.js.

  // Vite's npm run dev does not serve Netlify Functions; use netlify dev.

  const functionOrigin = (import.meta.env.VITE_NETLIFY_FUNCTIONS_ORIGIN || "").replace(/\/+$/, "");

  const endpoint = `${functionOrigin}/.netlify/functions/media-upload`;

  let response;

  try {

    response = await fetch(endpoint, { method: "POST", body: formData });

  } catch (err) {

    throw new Error("Could not reach Netlify media upload. Check your connection and Netlify Dev setup.");

  }

  const responseText = await response.text();

  let data = null;

  try { data = responseText ? JSON.parse(responseText) : null; } catch { /* handle HTML 404 below */ }

  if (!response.ok) {

    console.error("NETLIFY UPLOAD FAILED:", { status: response.status, endpoint, responseText });

    if (response.status === 404) {

      throw new Error(`Photo upload service not found (404) at ${endpoint}. Check Netlify Dev or deploy the function.`);

    }

    throw new Error(data?.error || data?.detail || `Photo upload failed (HTTP ${response.status}).`);

  }

  if (!data?.success || !data?.url || !data?.key) {

    throw new Error(data?.error || "Photo upload response is missing a URL or Blob key.");

  }

  return data;

}

// ============================================================

// PROFILE

// ============================================================

export default function Profile() {

  const {

    user,

    reloadUser,

  } = useAuth();

  const profile =

    user?.profile || {};
  const primaryPhotoRef = useRef(null);

  const API_BASE = (import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

  // ==========================================================

  // MEDIA URL

  // ==========================================================

  function getMediaUrl(

    value

  ) {

    if (!value) {

      return "";

    }

    if (

      value.startsWith(

        "http://"

      ) ||

      value.startsWith(

        "https://"

      ) ||

      value.startsWith(

        "blob:"

      )

    ) {

      return value;

    }

    if (

      value.startsWith(

        "/.netlify/"

      )

    ) {

      return (

        `${window.location.origin}${value}`

      );

    }

    return (

      `${API_BASE}${value}`

    );

  }

  // ==========================================================

  // FORM

  // ==========================================================

  const [

    form,

    setForm,

  ] = useState({

    bio:

      profile.bio || "",

    city:

      profile.city || "",

    locality:

      profile.locality || "",

    postcode:

      profile.postcode || "",

    college_workplace:

      profile.college_workplace ||

      "",

    role:

      profile.role || "",

    interests:

      profile.interests || "",

    favorite_cuisines:

      profile.favorite_cuisines ||

      "",

    food_connection_preferences:

      profile.food_connection_preferences ||

      "",

    gender:

      profile.gender || "",

    dietary_preference:

      normalizeDietaryPreference(

        profile.dietary_preference

      ),

    women_only_mode:

      profile.women_only_mode ||

      false,

    profile_visibility:

      profile.profile_visibility ||

      "public",

  });

  const [

    files,

    setFiles,

  ] = useState(

    initialFiles

  );

  const [

    previews,

    setPreviews,

  ] = useState({

    profile_image_1:

      getMediaUrl(

        profile.profile_image_1_url ||

        profile.profile_image_1

      ),

    profile_image_2:

      getMediaUrl(

        profile.profile_image_2_url ||

        profile.profile_image_2

      ),

    profile_image_3:

      getMediaUrl(

        profile.profile_image_3_url ||

        profile.profile_image_3

      ),

  });

  const [

    message,

    setMessage,

  ] = useState("");

  const [

    error,

    setError,

  ] = useState("");

  const [

    submitting,

    setSubmitting,

  ] = useState(false);

  const [

    refreshing,

    setRefreshing,

  ] = useState(false);

  const [

    uploadStatus,

    setUploadStatus,

  ] = useState("");

  // ==========================================================

  // PROFILE STATUS

  // ==========================================================

  const displayName =

    user?.full_name ||

    user?.first_name ||

    "FoodKindl Member";

  // ==========================================================

  // RELOAD FORM

  // ==========================================================

  useEffect(

    () => {

      setForm({

        bio:

          profile.bio || "",

        city:

          profile.city || "",

        locality:

          profile.locality || "",

        postcode:

          profile.postcode || "",

        college_workplace:

          profile.college_workplace ||

          "",

        role:

          profile.role || "",

        interests:

          profile.interests || "",

        favorite_cuisines:

          profile.favorite_cuisines ||

          "",

        food_connection_preferences:

          profile.food_connection_preferences ||

          "",

        gender:

          profile.gender || "",

        dietary_preference:

          normalizeDietaryPreference(

            profile.dietary_preference

          ),

        women_only_mode:

          profile.women_only_mode ||

          false,

        profile_visibility:

          profile.profile_visibility ||

          "public",

      });

      setPreviews({

        profile_image_1:

          getMediaUrl(

            profile.profile_image_1_url ||

            profile.profile_image_1

          ),

        profile_image_2:

          getMediaUrl(

            profile.profile_image_2_url ||

            profile.profile_image_2

          ),

        profile_image_3:

          getMediaUrl(

            profile.profile_image_3_url ||

            profile.profile_image_3

          ),

      });

    },

    [user]

  );

  // ==========================================================

  // FOOD MATCH SELECTION HELPERS

  // ==========================================================

  function toggleFoodOption(

    field,

    option

  ) {

    const currentValues =

      stringToArray(

        form[field]

      );

    const exists =

      currentValues.includes(

        option

      );

    let updatedValues;

    if (exists) {

      updatedValues =

        currentValues.filter(

          (item) =>

            item !== option

        );

    } else {

      updatedValues = [

        ...currentValues,

        option,

      ];

    }

    setForm(

      (

        previousForm

      ) => ({

        ...previousForm,

        [field]:

          arrayToString(

            updatedValues

          ),

      })

    );

  }

  function isFoodOptionSelected(

    field,

    option

  ) {

    return (

      stringToArray(

        form[field]

      ).includes(

        option

      )

    );

  }

  // ==========================================================

  // REFRESH

  // ==========================================================

  async function refreshProfile() {

    if (!reloadUser) {

      return;

    }

    setRefreshing(true);

    setError("");

    setMessage("");

    try {

      await reloadUser();

      setMessage(

        "Profile refreshed."

      );

    } catch (

      refreshError

    ) {

      console.error(

        "PROFILE REFRESH ERROR:",

        refreshError

      );

      setError(

        "Profile could not be refreshed."

      );

    } finally {

      setRefreshing(false);

    }

  }

  // ==========================================================

  // INPUT CHANGE

  // ==========================================================

  function handleInputChange(

    event

  ) {

    const {

      name,

      value,

      type,

      checked,

    } = event.target;

    setForm(

      (

        previousForm

      ) => ({

        ...previousForm,

        [name]:

          type === "checkbox"

            ? checked

            : value,

      })

    );

  }

  // ==========================================================

  // FILE CHANGE

  // ==========================================================

  function handleFileChange(

    event

  ) {

    const {

      name,

      files:

        selectedFiles,

    } = event.target;

    const selectedFile =

      selectedFiles?.[0];

    if (!selectedFile) {

      return;

    }

    setError("");

    setMessage("");

    // ========================================================

    // PROFILE PHOTOS

    // ========================================================

    if (

      name.startsWith(

        "profile_image"

      )

    ) {

      const allowedTypes = [

        "image/jpeg",

        "image/png",

        "image/webp",

      ];

      const extension =

        selectedFile.name

          .split(".")

          .pop()

          ?.toLowerCase();

      const allowedExtensions = [

        "jpg",

        "jpeg",

        "png",

        "webp",

      ];

      if (

        !allowedTypes.includes(

          selectedFile.type

        ) &&

        !allowedExtensions.includes(

          extension

        )

      ) {

        setError(

          "Profile photos must be JPG, PNG or WebP."

        );

        event.target.value =

          "";

        return;

      }

      if (

        selectedFile.size >

        4 * 1024 * 1024

      ) {

        setError(

          "Each profile photo must be smaller than 4 MB."

        );

        event.target.value =

          "";

        return;

      }

    }

    setFiles(

      (

        previousFiles

      ) => ({

        ...previousFiles,

        [name]:

          selectedFile,

      })

    );

    if (

      name.startsWith(

        "profile_image"

      )

    ) {

      const previewUrl =

        URL.createObjectURL(

          selectedFile

        );

      setPreviews(

        (

          previousPreviews

        ) => ({

          ...previousPreviews,

          [name]:

            previewUrl,

        })

      );

    }

  }

  // ==========================================================

  // ERROR MESSAGE

  // ==========================================================

  function getErrorMessage(

    data

  ) {

    if (!data) {

      return (

        "Your profile could not be saved."

      );

    }

    if (

      typeof data ===

      "string"

    ) {

      return data;

    }

    return (

      data

        ?.favorite_cuisines?.[0] ||

      data

        ?.food_connection_preferences?.[0] ||

      data

        ?.interests?.[0] ||

      data

        ?.profile_image_1_url?.[0] ||

      data

        ?.profile_image_2_url?.[0] ||

      data

        ?.profile_image_3_url?.[0] ||

      data

        ?.profile_image_1_blob_key?.[0] ||

      data

        ?.profile_image_2_blob_key?.[0] ||

      data

        ?.profile_image_3_blob_key?.[0] ||

      data

        ?.gender?.[0] ||

      data

        ?.dietary_preference?.[0] ||

      data

        ?.profile_visibility?.[0] ||

      data

        ?.detail ||

      JSON.stringify(

        data

      )

    );

  }

  // ==========================================================

  // SAVE

  // ==========================================================

  async function submit(

    event

  ) {

    event.preventDefault();

    setMessage("");

    setError("");

    setUploadStatus("");

    const dietaryPreference =

      normalizeDietaryPreference(

        form.dietary_preference

      );

  setSubmitting(true);

    try {

      const formData =

        new FormData();

      // ======================================================

      // PROFILE DATA

      // ======================================================

      formData.append(

        "bio",

        form.bio

      );

      formData.append(

        "city",

        form.city

      );

      formData.append(

        "locality",

        form.locality

      );

      formData.append(

        "postcode",

        form.postcode

      );

      formData.append(

        "college_workplace",

        form.college_workplace

      );

      formData.append(

        "role",

        form.role

      );

      // ======================================================

      // FOOD MATCH DATA

      // ======================================================

      formData.append(

        "interests",

        form.interests

      );

      formData.append(

        "favorite_cuisines",

        form.favorite_cuisines

      );

      formData.append(

        "food_connection_preferences",

        form.food_connection_preferences

      );

      formData.append(

        "gender",

        form.gender

      );

      formData.append(

        "dietary_preference",

        dietaryPreference

      );

      formData.append(

        "women_only_mode",

        form.women_only_mode

          ? "true"

          : "false"

      );

      formData.append(

        "profile_visibility",

        form.profile_visibility

      );

      // ======================================================

      // PROFILE PHOTOS

      // ======================================================

      const imageFields = [

        "profile_image_1",

        "profile_image_2",

        "profile_image_3",

      ];

      for (

        const field of

        imageFields

      ) {

        const selectedFile =

          files[field];

        if (!selectedFile) {

          continue;

        }

        setUploadStatus(

          `Uploading ${

            field.replaceAll(

              "_",

              " "

            )

          }...`

        );

        const uploaded =

          await uploadMediaToNetlify(

            selectedFile,

            "public"

          );

        formData.append(

          `${field}_url`,

          uploaded.url

        );

        formData.append(

          `${field}_blob_key`,

          uploaded.key

        );

      }

      // Persist all profile fields and uploaded Blob references in Django.

      setUploadStatus("Saving profile...");

      await api.patch("/auth/profile/", formData);

      setFiles({

        ...initialFiles,

      });

      setUploadStatus("");

      setMessage(

        "Profile saved successfully."

      );

      if (reloadUser) {

        await reloadUser();

      }

    } catch (

      requestError

    ) {

      console.error(

        "PROFILE SAVE FAILED:",

        requestError

      );

      if (

        requestError instanceof Error &&

        !requestError.response

      ) {

        setError(

          requestError.message

        );

      } else {

        setError(

          getErrorMessage(

            requestError

              ?.response

              ?.data

          )

        );

      }

    } finally {

      setSubmitting(false);

      setUploadStatus("");

    }

  }

  // ==========================================================

  // PAGE — FoodKindl editorial profile
  // ==========================================================
  const dietLabel = {
    vegetarian: "Vegetarian",
    non_vegetarian: "Non-vegetarian",
    other: "Other food preferences",
  }[form.dietary_preference];
  const photoFields = ["profile_image_1", "profile_image_2", "profile_image_3"];
  const photoCount = photoFields.filter(field => Boolean(previews[field])).length;

  return (
    <main className="fk-profile-editorial">
      <div className="fkp-wrap">
        <header className="fkp-page-actions">
          <Link to="/dashboard" className="fkp-secondary"><ArrowLeft size={17} /> Back to dashboard</Link>
          <button type="button" className="fkp-secondary" onClick={refreshProfile} disabled={refreshing || submitting}>
            <RefreshCw size={17} className={refreshing ? "fkp-spin" : ""} />{refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </header>

        <section className="fkp-hero" aria-label="Your profile">
          <div className="fkp-hero-copy">
            <div className="fkp-avatar">
              {previews.profile_image_1 ? <img src={previews.profile_image_1} alt={`${displayName}'s profile photo`} /> : <UserRound size={52} strokeWidth={1.5} aria-hidden="true" />}
              <button type="button" className="fkp-avatar-edit" aria-label="Change primary photo" title="Change primary photo" onClick={() => primaryPhotoRef.current?.click()} disabled={submitting || refreshing}><Camera size={17} aria-hidden="true" /></button>
            </div>
            <div className="fkp-identity">
              <p className="fkp-kicker">YOUR FOODKINDL PROFILE</p>
              <h1>{displayName}</h1>
              {user?.email && <p className="fkp-email">{user.email}</p>}
              <div className="fkp-identity-meta">
                {form.role && <span><UserRound size={14} />{form.role}</span>}
                {form.city && <span><MapPin size={14} />{form.city}</span>}
                {dietLabel && <span><ChefHat size={14} />{dietLabel}</span>}
              </div>
            </div>
          </div>
          <span className="fkp-visibility-pill">
            {form.profile_visibility === "private" ? <LockKeyhole size={14} /> : <Globe2 size={14} />}
            {form.profile_visibility === "private" ? "Private profile" : "Public profile"}
          </span>
        </section>

        <nav className="fkp-section-nav" aria-label="Profile sections">
          <a href="#profile-about"><UserRound size={17} />About you</a>
          <a href="#profile-food"><ChefHat size={17} />Food identity</a>
          <a href="#profile-privacy"><ShieldCheck size={17} />Privacy & safety</a>
          <a href="#profile-gallery"><Camera size={17} />Gallery</a>
          <button type="submit" form="fkp-profile-form" className="fkp-primary" disabled={submitting || refreshing}>{submitting ? "Saving…" : "Save changes"}</button>
        </nav>

        <form id="fkp-profile-form" className="fkp-form" onSubmit={submit} encType="multipart/form-data">
          <div className="fkp-details-grid">
            <section id="profile-about" className="fkp-card">
              <div className="fkp-card-heading">
                <span className="fkp-section-icon"><UserRound size={23} /></span>
                <div><h2>About you</h2><p>Introduce yourself to the FoodKindl community.</p></div>
              </div>
              <div className="fkp-fields">
                <label>City<input type="text" name="city" value={form.city} onChange={handleInputChange} placeholder="Bengaluru" /></label>
                <label>Locality<input type="text" name="locality" value={form.locality} onChange={handleInputChange} placeholder="Indiranagar" /></label>
                <label>Postcode<input type="text" name="postcode" value={form.postcode} onChange={handleInputChange} placeholder="560038" maxLength={12} /></label>
                <label>College or workplace<input type="text" name="college_workplace" value={form.college_workplace} onChange={handleInputChange} placeholder="Your workplace or university" /></label>
                <label className="fkp-field-wide">Role<input type="text" name="role" value={form.role} onChange={handleInputChange} placeholder="Software engineer, chef…" /></label>
                <label className="fkp-field-wide">Bio<textarea name="bio" value={form.bio} onChange={handleInputChange} placeholder="Tell people a little about yourself…" rows={4} /></label>
              </div>
            </section>

            <section id="profile-food" className="fkp-card">
              <div className="fkp-card-heading">
                <span className="fkp-section-icon"><ChefHat size={24} /></span>
                <div><h2>Food identity</h2><p>Share your tastes and discover common interests.</p></div>
              </div>
              <div className="fkp-fields">
                <label>Gender
                  <select name="gender" value={form.gender} onChange={handleInputChange}>
                    <option value="">Select gender</option>
                    <option value="male">Male</option><option value="female">Female</option>
                    <option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </label>
                <label>Dietary preference
                  <select name="dietary_preference" value={form.dietary_preference} onChange={handleInputChange}>
                    <option value="non_vegetarian">Non-vegetarian</option>
                    <option value="vegetarian">Vegetarian</option><option value="other">Other</option>
                  </select>
                </label>
              </div>
              <div className="fkp-cuisine">
                <h3>Favourite cuisines</h3>
                <p>Choose the cuisines you enjoy.</p>
                <div className="fkp-cuisine-list" role="group" aria-label="Favourite cuisines">
                  {CUISINE_OPTIONS.map(option => {
                    const selected = isFoodOptionSelected("favorite_cuisines", option);
                    return (
                      <button key={option} type="button" className={`fkp-cuisine-option${selected ? " is-selected" : ""}`} aria-pressed={selected}
                        onClick={() => toggleFoodOption("favorite_cuisines", option)}>
                        {selected && <CheckCircle2 size={15} aria-hidden="true" />}{option}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          <section id="profile-privacy" className="fkp-card">
            <div className="fkp-card-heading">
              <span className="fkp-section-icon"><ShieldCheck size={24} /></span>
              <div><h2>Privacy & safety</h2><p>Choose how your profile is shared and set your gathering preferences.</p></div>
            </div>
            <div className="fkp-privacy-options" role="group" aria-label="Profile visibility">
              {[{
                value: "public", Icon: Globe2, title: "Public profile",
                copy: "FoodKindl members can discover your profile and food interests.",
              }, {
                value: "private", Icon: LockKeyhole, title: "Private profile",
                copy: "Only connected members can see your full profile details.",
              }].map(({ value, Icon, title, copy }) => {
                const selected = form.profile_visibility === value;
                return (
                  <button key={value} type="button" className={`fkp-privacy-choice${selected ? " is-selected" : ""}`} aria-pressed={selected}
                    onClick={() => setForm(prev => ({ ...prev, profile_visibility: value }))}>
                    <Icon size={23} aria-hidden="true" />
                    <span className="fkp-privacy-text"><strong>{title}</strong><small>{copy}</small></span>
                    <span className="fkp-radio" aria-hidden="true">{selected ? "✓" : ""}</span>
                  </button>
                );
              })}
            </div>
            <label className="fkp-safety-setting">
              <span className="fkp-safety-icon"><ShieldCheck size={21} /></span>
              <span className="fkp-safety-copy"><strong>Women-only preference</strong><small>Limit applicable gatherings to female members for added comfort.</small></span>
              <input type="checkbox" name="women_only_mode" checked={form.women_only_mode} onChange={handleInputChange} />
            </label>
          </section>

          <section id="profile-gallery" className="fkp-card fkp-gallery-card">
            <div className="fkp-card-heading fkp-gallery-heading">
              <span className="fkp-section-icon"><Camera size={24} /></span>
              <div><h2>Your gallery</h2><p>Add photos that help people recognise you. JPG, PNG or WebP, up to 4 MB each.</p></div>
              <span className="fkp-photo-count">{photoCount} / 3 photos</span>
            </div>
            <div className="fkp-gallery-grid">
              {photoFields.map((field, index) => (
                <div className="fkp-photo" key={field}>
                  <label className="fkp-photo-label" htmlFor={`fkp-photo-${index}`}>
                    <span className="fkp-photo-preview">
                      {previews[field] ? <img src={previews[field]} alt={index === 0 ? "Primary profile photo" : `Profile photo ${index + 1}`} /> : (
                        <span className="fkp-empty-photo"><Camera size={30} aria-hidden="true" /><span>Add photo</span></span>
                      )}
                    </span>
                    <span className="fkp-photo-toolbar">
                      <span>{index === 0 ? "Primary photo" : `Photo ${index + 1}`}</span>
                      <span className="fkp-photo-action"><Camera size={15} />{previews[field] ? "Replace" : "Upload"}</span>
                    </span>
                    {files[field] && <span className="fkp-photo-pending">Ready to upload when you save</span>}
                  </label>
                  <input ref={index === 0 ? primaryPhotoRef : undefined} id={`fkp-photo-${index}`} className="fkp-file-input" type="file" name={field}
                    accept="image/jpeg,image/png,image/webp" onChange={handleFileChange}
                    aria-label={index === 0 ? "Upload primary profile photo" : `Upload profile photo ${index + 1}`}
                    disabled={submitting || refreshing} />
                </div>
              ))}
            </div>
          </section>

          {uploadStatus && <div className="fkp-status" role="status"><RefreshCw size={17} className="fkp-spin" />{uploadStatus}</div>}
          {error && <p className="fkp-message fkp-error" role="alert">{error}</p>}
          {message && <p className="fkp-message fkp-success" role="status"><CheckCircle2 size={18} />{message}</p>}

          <div className="fkp-save">
            <div><strong>Keep your profile up to date</strong><p>Save your changes to update your FoodKindl profile.</p></div>
            <button type="submit" className="fkp-primary" disabled={submitting || refreshing}>{submitting ? "Saving profile…" : "Save changes"}</button>
          </div>
        </form>
      </div>
    </main>
  );
}
