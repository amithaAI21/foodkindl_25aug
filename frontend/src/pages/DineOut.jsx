// src/pages/DineOut.jsx

import React, { useEffect, useMemo, useRef, useState } from "react";



import FocusedRestaurantMap from "../components/FocusedRestaurantMap";

import {

  ExternalLink,

  CalendarDays,

  ChevronLeft,

  ChevronRight,

  Clock3,

  Map as MapIcon,

  MapPin,

  Navigation,

  Phone,

  Search,

  Sparkles,

  Utensils,
  Users,

  X,

} from "lucide-react";

import { useLocation, useNavigate } from "react-router-dom";

import "../styles/DineOutOriginal.css";

import "../styles/DineOutDetails.css";

import "../styles/DineOutVisibility.css";

import "../styles/DineOutReference.css";

import "../styles/DineOutOSM.css";

import "../styles/DineOutPlanPage.css";
import "../styles/DineOutPremium.css";
import "../styles/DineOutCuisineAssistant.css";
import "../styles/FocusedRestaurantMapFix.css";
import "../styles/DineOutDishDetails.css";
import "../styles/DineOutCompactPlan.css";
import "../styles/DineOutTableBooking.css";
import "../styles/DineOutSearchFix.css";
import api from "../api";
import ShareExperience from "../components/ShareExperience";

function backendMediaUrl(url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const base = new URL(api.defaults.baseURL || "/api/", window.location.origin);
  return new URL(url, base.origin).toString();
}

function safeWebsiteUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";

  try {
    const raw = value.trim();
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}


/* ============================================================

   GOOGLE MAPS DEFAULT CENTER

\\\\\============================================================ */

const DEFAULT_CENTER = [12.9716, 77.5946];

function localDateKey(date) {

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

}

function InviteDateTimePicker({ date, time, onDateChange, onTimeChange }) {
  const today = localDateKey(new Date());
  const tomorrow = localDateKey(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + 1));
  return (
    <div className="fk-compact-schedule">
      <div className="fk-plan-field">
        <label htmlFor="fk-plan-date"><CalendarDays size={16} /> Date</label>
        <input id="fk-plan-date" type="date" min={today} value={date}
          onChange={event => onDateChange(event.target.value)} />
        <div className="fk-plan-date-shortcuts">
          <button type="button" aria-pressed={date === today} onClick={() => onDateChange(today)}>Today</button>
          <button type="button" aria-pressed={date === tomorrow} onClick={() => onDateChange(tomorrow)}>Tomorrow</button>
        </div>
      </div>
      <div className="fk-plan-field">
        <label htmlFor="fk-plan-time"><Clock3 size={16} /> Time</label>
        <input id="fk-plan-time" type="time" step="900" value={time}
          onChange={event => onTimeChange(event.target.value)} />
        <small>Your local timezone</small>
      </div>
    </div>
  );
}

function cuisineTokens(restaurant) {
  return String(restaurant?.tags?.cuisine || restaurant?.cuisine || "")
    .split(/[;,]/)
    .map((token) => token.trim().replaceAll("_", " ").toLowerCase())
    .filter(Boolean);
}

// A Google Places "open now" flag is the most reliable source when available.
// When absent, derive a best-effort status from weekly hours, including
// opening intervals that continue after midnight (e.g. Sat 6:30 AM–1 AM Sun).
const RESTAURANT_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function parseRestaurantClock(value) {
  const match = String(value || "").replace(/[\u200e\u200f\u202f\u00a0]/g, " ")
    .match(/(\d{1,2})(?::(\d{2}))?\s*([AP])\.?M\.?/i);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  if (hour < 1 || hour > 12 || minute > 59) return null;
  return (hour % 12) * 60 + minute + (match[3].toUpperCase() === "P" ? 720 : 0);
}

function weeklyHoursOpenNow(restaurant, now = new Date()) {
  const hoursCandidates = [
    restaurant?.currentOpeningHours,
    restaurant?.current_opening_hours,
    restaurant?.regularOpeningHours,
    restaurant?.regular_opening_hours,
    restaurant?.opening_hours,
  ];
  const descriptions = hoursCandidates.map(hours =>
    Array.isArray(hours?.weekdayDescriptions) ? hours.weekdayDescriptions
    : Array.isArray(hours?.weekday_descriptions) ? hours.weekday_descriptions
    : Array.isArray(hours?.weekday_text) ? hours.weekday_text
    : typeof hours === "string"
      ? hours.split(/;\s*(?=(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*:)/i)
      : []
  ).find(value => value.length) || [];
  if (!descriptions.length) return null;

  const timezone = restaurant?.timeZoneId || restaurant?.timezone || restaurant?.time_zone;
  const address = String(restaurant?.formattedAddress || restaurant?.formatted_address || restaurant?.address || "");
  // For India-based listings, use IST. Otherwise require an explicit timezone;
  // browser-local time can be wrong for a restaurant in another country.
  const zone = timezone || (/\bIndia\b|\bBengaluru\b|\bBangalore\b|\bKarnataka\b/i.test(address)
    ? "Asia/Kolkata" : null);
  if (!zone) return null;

  let dayIndex;
  let minuteNow;
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone, weekday: "long", hour: "numeric", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(now);
    const dayName = parts.find(p => p.type === "weekday")?.value;
    dayIndex = RESTAURANT_DAYS.indexOf(dayName);
    minuteNow = Number(parts.find(p => p.type === "hour")?.value) * 60
      + Number(parts.find(p => p.type === "minute")?.value);
    if (dayIndex < 0 || !Number.isFinite(minuteNow)) return null;
  } catch {
    return null;
  }

  const entries = Object.create(null);
  descriptions.forEach(text => {
    const match = String(text).match(/^\s*(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\s*:\s*(.*)$/i);
    if (match) entries[RESTAURANT_DAYS.find(day => day.toLowerCase() === match[1].toLowerCase())] = match[2].trim();
  });
  const currentDay = RESTAURANT_DAYS[dayIndex];
  const previousDay = RESTAURANT_DAYS[(dayIndex + 6) % 7];
  if (!(currentDay in entries) || !(previousDay in entries)) return null;

  function intervals(dayName) {
    const value = entries[dayName] || "";
    if (/^open 24 hours$/i.test(value)) return [[0, 1440]];
    if (/^closed$/i.test(value)) return [];
    // Typical Google weekday descriptions use an en dash or thin-spaced en dash.
    const pieces = value.split(/\s*[,;]\s*(?=\d{1,2}(?::\d{2})?\s*[AP]M)/i);
    const parsed = [];
    for (const piece of pieces) {
      const match = piece.replace(/[\u200e\u200f\u202f\u00a0\u2009]/g, " ")
        .match(/^\s*(.*?)\s*[–—-]\s*(.*?)\s*$/);
      if (!match) return null;
      const from = parseRestaurantClock(match[1]);
      const to = parseRestaurantClock(match[2]);
      if (from === null || to === null) return null;
      parsed.push([from, to <= from ? to + 1440 : to]);
    }
    return parsed;
  }

  const today = intervals(currentDay);
  const yesterday = intervals(previousDay);
  if (!today || !yesterday) return null;
  if (today.some(([start, end]) => minuteNow >= start && minuteNow < end)) return true;
  if (yesterday.some(([, end]) => end > 1440 && minuteNow < end - 1440)) return true;
  return false;
}

function openNowStatus(restaurant) {
  const raw = restaurant?.currentOpeningHours?.openNow
    ?? restaurant?.current_opening_hours?.open_now
    ?? restaurant?.opening_hours?.open_now
    ?? restaurant?.openNow
    ?? restaurant?.open_now
    ?? restaurant?.is_open;
  if (raw === true || raw === 1 || raw === "true") return true;
  if (raw === false || raw === 0 || raw === "false") return false;
  return weeklyHoursOpenNow(restaurant);
}

function cuisineLabel(token) {

  return token.replace(/\b\w/g, (character) => character.toUpperCase());

}

const PLACE_TYPES = [

  ["all", "All places"],

  ["restaurant", "Restaurant"],

  ["cafe", "Café"],

];

/* ============================================================

   HELPERS

\\\\\============================================================ */

function coordinateValue(...values) {
  for (const value of values) {
    if (value === null || value === undefined || String(value).trim() === "") continue;
    if (typeof value !== "number" && typeof value !== "string") continue;
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return numeric;
  }
  return NaN;
}

function getLatitude(restaurant) {
  return coordinateValue(restaurant?.latitude, restaurant?.lat, restaurant?.center?.lat,
    restaurant?.location?.latitude, restaurant?.location?.lat);
}

function getLongitude(restaurant) {
  return coordinateValue(restaurant?.longitude, restaurant?.lon, restaurant?.lng,
    restaurant?.center?.lon, restaurant?.center?.lng,
    restaurant?.location?.longitude, restaurant?.location?.lng);
}

function hasValidCoordinates(restaurant) {
  const latitude = getLatitude(restaurant);
  const longitude = getLongitude(restaurant);
  return Number.isFinite(latitude) && Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 &&
    !(latitude === 0 && longitude === 0);
}

function isRegisteredPartner(restaurant) {
  const source = String(restaurant?.source || "").toLowerCase();
  return restaurant?.is_foodkindl_partner === true ||
    /^foodkindl-\d+$/.test(String(restaurant?.id || "")) ||
    ["foodkindl", "foodkindl_partner", "partner"].includes(source);
}

// Match the offer used in Food Walk. Do not show it on Google listings.
function DineOutPartnerOffer({ restaurant, showPartner = true }) {
  if (restaurant?.is_foodkindl_partner !== true) return null;

  return (
    <span style={{
      display: "inline-flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 7,
      maxWidth: "100%",
      margin: "4px 0",
    }}>
      {showPartner && (
        <span className="fk-partner-label" style={{
          display: "inline-block",
          padding: "5px 10px",
          borderRadius: 10,
          border: "1px solid #d95d38",
          color: "#ffb39b",
          fontWeight: 700,
          fontSize: 12,
          lineHeight: 1.2,
        }}>
          FoodKindl Partner
        </span>
      )}
      <span
        aria-label="Table reservation available"
        style={{
          display: "inline-block",
          padding: "5px 9px",
          borderRadius: 8,
          border: "1px solid rgba(165, 215, 163, .5)",
          background: "rgba(79, 153, 81, .14)",
          color: "#a5d7a3",
          fontWeight: 700,
          fontSize: 12,
          lineHeight: 1.2,
          whiteSpace: "nowrap",
        }}
      >
        Table reservation available
      </span>
    </span>
  );
}

function normalizedAreaText(value) {
  return String(value ?? "").normalize("NFKD").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function locationSelection(place) {
  if (!hasValidCoordinates(place)) return null;
  const label = [place?.name, place?.display_name, place?.location_label]
    .find(value => typeof value === "string" && value.trim());
  if (!label) return null;
  return {
    hasLocation: true,
    latitude: getLatitude(place),
    longitude: getLongitude(place),
    area: label.trim(),
    city: typeof place.city === "string" ? place.city.trim() : "",
  };
}

// Select a typed location only when the returned area is unambiguous.
// Never silently use an unrelated city or the default Bengaluru map centre.
function chooseTypedArea(places, query) {
  const wanted = normalizedAreaText(String(query || "").split(",")[0]);
  if (!wanted) return null;
  const parts = String(query || "").split(",").slice(1).map(normalizedAreaText).filter(Boolean);
  const matches = places.filter(place => {
    if (!locationSelection(place)) return false;
    const names = [place.name, place.display_name, place.location_label]
      .filter(value => typeof value === "string");
    const first = names.some(value => normalizedAreaText(value.split(",")[0]) === wanted);
    const full = normalizedAreaText(names.join(" "));
    return first && parts.every(part => ` ${full} `.includes(` ${part} `));
  });
  const distinct = new Map();
  for (const place of matches) {
    const key = `${getLatitude(place).toFixed(5)}:${getLongitude(place).toFixed(5)}`;
    if (!distinct.has(key)) distinct.set(key, place);
  }
  return distinct.size === 1 ? [...distinct.values()][0] : null;
}

function autocompleteRows(data) {
  const rows = Array.isArray(data) ? data : data?.results;
  return Array.isArray(rows) ? rows.filter(place => locationSelection(place)) : [];
}

function restaurantRequestError(error) {
  const status = error?.response?.status;
  if (status === 401 || status === 403) return `Sign in again or check your account access (HTTP ${status}).`;
  if (status === 429) return "Too many searches. Please wait a moment and try again (HTTP 429).";
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim() && (!status || status < 500)) {
    return `${detail.trim().slice(0, 220)}${status ? ` (HTTP ${status})` : ""}`;
  }
  if (status) return `The server could not complete the request (HTTP ${status}).`;
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return "The search timed out. Please try again.";
  }
  return "Could not reach the restaurant service. Check your connection and backend.";
}

function matchingPartnerArea(restaurant, area) {
  if (!isRegisteredPartner(restaurant)) return false;
  // For unmapped records, require an explicit locality/address match.
  // GPS alone cannot establish that the restaurant is within the radius.
  const areaName = normalizedAreaText(String(area || "").split(",")[0]);
  if (areaName.length < 2 || areaName === "current location" || areaName === "selected location") return false;
  return [restaurant.locality, restaurant.city, restaurant.address, restaurant.formattedAddress,
    restaurant.formatted_address, restaurant.location_label, restaurant.pincode]
    .some(value => ` ${normalizedAreaText(value)} `.includes(` ${areaName} `));
}

function listingSupportsVegetarian(restaurant) {
  const value = restaurant?.diet_vegetarian ?? restaurant?.tags?.["diet:vegetarian"];
  return restaurant?.serves_vegetarian === true || restaurant?.servesVegetarianFood === true ||
    ["true", "yes", "only"].includes(String(value ?? "").toLowerCase());
}

function listingSupportsVegan(restaurant) {
  const value = restaurant?.diet_vegan ?? restaurant?.tags?.["diet:vegan"];
  return restaurant?.serves_vegan === true ||
    ["true", "yes", "only"].includes(String(value ?? "").toLowerCase());
}

function restaurantDistanceForSort(restaurant) {
  if (restaurant?.distance_km == null || restaurant?.distance_km === "") return Infinity;
  const value = Number(restaurant.distance_km);
  return Number.isFinite(value) && value >= 0 ? value : Infinity;
}

function getPopularityScore(restaurant) {

  const rating = Number(restaurant.rating || 0);

  const reviews = Number(

    restaurant.review_count || restaurant.user_ratings_total || 0,

  );

  const distance = Number(restaurant.distance_km || 99);

  return rating * 100 + Math.log10(reviews + 1) * 20 - distance;

}

function distanceBetweenCoordinates(first, second) {

  if (!first || !second) {

    return Infinity;

  }

  const toRadians = (value) => (value * Math.PI) / 180;

  const earthRadiusMetres = 6371000;

  const latitudeDifference = toRadians(second[0] - first[0]);

  const longitudeDifference = toRadians(second[1] - first[1]);

  const firstLatitude = toRadians(first[0]);

  const secondLatitude = toRadians(second[0]);

  const value =

    Math.sin(latitudeDifference / 2) ** 2 +

    Math.cos(firstLatitude) *

      Math.cos(secondLatitude) *

      Math.sin(longitudeDifference / 2) ** 2;

  return (

    earthRadiusMetres * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))

  );

}

function getDrivingInstruction(step) {

  if (!step) {

    return "Continue on the current road";

  }

  const maneuver = step.maneuver || {};

  const modifier = maneuver.modifier || "";

  const road = step.name ? ` onto ${step.name}` : "";

  if (maneuver.type === "arrive") {

    return "You have reached the restaurant";

  }

  if (maneuver.type === "depart") {

    return `Start driving${road}`;

  }

  if (maneuver.type === "roundabout" || maneuver.type === "rotary") {

    return maneuver.exit

      ? `At the roundabout, take exit ${maneuver.exit}${road}`

      : `Enter the roundabout${road}`;

  }

  const instructions = {

    left: "Turn left",

    "slight left": "Keep slightly left",

    "sharp left": "Make a sharp left",

    right: "Turn right",

    "slight right": "Keep slightly right",

    "sharp right": "Make a sharp right",

    straight: "Continue straight",

    uturn: "Make a U-turn",

  };

  return `${instructions[modifier] || "Continue"}${road}`;

}

function RestaurantImage({ restaurant, className = "restaurant-image" }) {
  const photo = backendMediaUrl(
    restaurant?.photo_url ||
    restaurant?.image_url ||
    restaurant?.images?.[0]?.image_url ||
    restaurant?.images?.[0]?.url
  );
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photo]);
  return (
    <div className={`${className} osm-restaurant-art`} style={{ position: "relative", overflow: "hidden" }}>
      {photo && !failed ? (
        <img src={photo} alt={`${restaurant?.name || "Restaurant"} food or venue`}
          loading="lazy" onError={() => setFailed(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      ) : <Utensils size={48} strokeWidth={1.15} />}
      {photo && !failed && (restaurant?.photo_attributions || []).map((a, i) => (
        <small key={i} style={{position:"absolute",bottom:0,left:0,background:"#000b",color:"white",fontSize:10,padding:3}}>
          {a.uri?.startsWith("https://") ? <a href={a.uri} target="_blank" rel="noreferrer" style={{color:"white"}}>{a.displayName || "Photographer"}</a> : a.displayName}
        </small>
      ))}
    </div>
  );
}

function googleField(restaurant, ...keys) {
  return keys.map((key) => restaurant?.[key]).find((value) => value !== undefined && value !== null && value !== "");
}

const WIKI_FOOD_ALIASES = {
  "manchurian": "Manchurian (dish)",
  "gobi manchurian": "Manchurian (dish)",
  "cauliflower manchurian": "Manchurian (dish)",
  "chicken manchurian": "Manchurian (dish)",
  "veg manchurian": "Manchurian (dish)",
  "vegetable manchurian": "Manchurian (dish)",
  "paneer manchurian": "Manchurian (dish)",
  "risotti": "Risotto",
  "risotto": "Risotto",
  "classic lasagna": "Lasagne",
  "lasagna": "Lasagne",
  "lasagne": "Lasagne",
  "andhra meals": "Andhra cuisine",
  "malabari dum biriyani": "Biryani",
  "malabari dum biryani": "Biryani",
};

function normalizeWikiTitle(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\bbiriyani\b/g, "biryani")
    .replace(/\brisotti\b/g, "risotto")
    .replace(/\blasagne\b/g, "lasagna")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function canonicalWikiFoodTitle(food) {
  const normalized = normalizeWikiTitle(food)
    .replace(/\b(classic|traditional|authentic|spicy|homemade|food|dish|recipe|style)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const alias = WIKI_FOOD_ALIASES[normalized] || WIKI_FOOD_ALIASES[normalizeWikiTitle(food)];
  if (alias) return alias;
  return normalized.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function wikiTitleMatchesFood(articleTitle, expectedTitle) {
  const actual = normalizeWikiTitle(articleTitle);
  const expected = normalizeWikiTitle(expectedTitle);
  return Boolean(actual && expected && (
    actual === expected || actual.startsWith(`${expected} `)
  ));
}

function twoSentenceWikiSummary(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const sentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
  const firstTwo = sentences.slice(0, 2).join(" ").trim();
  const words = firstTwo.split(/\s+/);
  return words.length > 34 ? `${words.slice(0, 34).join(" ")}…` : firstTwo;
}

function WikiDishPreview({ query, description, image, source, loading }) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [image]);
  if (!query || (!loading && !description)) return null;

  const imageUrl = typeof image === "string" && image.startsWith("//")
    ? "https:" + image
    : image;
  const showImage = Boolean(imageUrl && !imageFailed && !loading);
  return (
    <section id="fk-dineout-dish-preview" className={showImage ? "has-wiki-image" : ""}
      aria-labelledby="fk-dineout-dish-title" aria-live="polite" aria-busy={loading}>
      {showImage && (
        <figure className="fk-dish-preview-photo">
          <img src={imageUrl} alt={`${query} – Wikipedia food reference`}
            onError={() => setImageFailed(true)} decoding="async" />
          <figcaption>Wikipedia reference image · not a restaurant photo</figcaption>
        </figure>
      )}
      <div className="fk-dish-preview-content">
        <span className="fk-dish-preview-kicker"><Utensils size={14} aria-hidden="true" /> Food discovery</span>
        <h2 id="fk-dineout-dish-title">About {query}</h2>
        <p>{loading ? "Finding a short description from Wikipedia…" : description}</p>
        {!loading && source && (
          <div className="fk-dish-preview-source">
            <a href={source} target="_blank" rel="noopener noreferrer">Read more on Wikipedia <ExternalLink size={13} /></a>
            <small>Excerpt shortened · CC BY-SA</small>
          </div>
        )}
      </div>
    </section>
  );
}

// Keep rating and review information on the card, without the full
// RestaurantSummary component (which also renders contact and listing data).
function RestaurantRatingBadge({ restaurant }) {
  const rating = googleField(restaurant, "rating");
  const reviews = googleField(restaurant, "userRatingCount", "review_count", "user_ratings_total");
  const count = Number(reviews);
  if (rating === undefined || rating === null || !Number.isFinite(Number(rating)) || Number(rating) <= 0) {
    return <span className="fk-card-unrated">Not rated yet</span>;
  }
  return (
    <span className="fk-card-rating">
      ★ {Number(rating).toFixed(1)}
      {reviews != null && Number.isFinite(count) && count >= 0
        ? ` · ${count.toLocaleString("en-IN")} ratings` : ""}
    </span>
  );
}

function RestaurantListingCredit({ restaurant }) {
  return (
    <div className="fk-card-listing-credit">
      {restaurant.source === "google" && <small>Listing provided by Google Maps</small>}
      {(Array.isArray(restaurant.attributions) ? restaurant.attributions : []).map((a, i) => (
        <small key={i}>
          {a.providerUri && /^https?:\/\//i.test(a.providerUri)
            ? <a href={a.providerUri} target="_blank" rel="noopener noreferrer" onClick={event => event.stopPropagation()}>{a.provider || "Data provider"}</a>
            : (a.provider || "Data provider")}
        </small>
      ))}
    </div>
  );
}

function formatMenuPrice(value) {
  if (value == null || String(value).trim() === "") {
    return "";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return String(value);
  }

  return amount.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatRestaurantPhone(value) {
  const original = String(value || "").trim();
  const digits = original.replace(/\D/g, "");

  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }

  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }

  return original;
}

// function RestaurantDetailsSection({ restaurant, onClose, onChoose, onNavigate, searchedFood = "" }) {
//   if (!restaurant) return null;
//   const rawMenu = Array.isArray(restaurant.menu_items) ? restaurant.menu_items : Array.isArray(restaurant.menu) ? restaurant.menu : [];
//   const menuItems = rawMenu.map((item) => typeof item === "string"
//     ? { name: item, price: "", description: "" }
//     : { name: item?.name || item?.title || item?.item_name || "", price: item?.price || item?.price_label || "", description: item?.description || "" }
//   ).filter((item) => item.name);
//   const phone = googleField(restaurant, "phone", "phone_number", "nationalPhoneNumber", "internationalPhoneNumber", "national_phone_number", "international_phone_number");
//   const phoneHref = phone ? `tel:${String(phone).replace(/[^+\d]/g, "")}` : null;
//   const website = safeWebsiteUrl(googleField(restaurant, "website", "websiteUri", "website_uri", "website_url"));
//   const address = googleField(restaurant, "address", "formattedAddress", "formatted_address", "location_label");
//   const mapsUrl = googleField(restaurant, "google_maps_uri", "googleMapsUri", "google_maps_url");
//   const validMapsUrl = typeof mapsUrl === "string" && /^https?:\/\//i.test(mapsUrl) ? mapsUrl : null;
//   const cuisine = googleField(restaurant, "cuisine", "primaryTypeDisplayName", "primaryType");
//   const rating = googleField(restaurant, "rating");
//   const reviews = googleField(restaurant, "userRatingCount", "review_count", "user_ratings_total");
//   const readableHours = [
//     restaurant.currentOpeningHours,
//     restaurant.current_opening_hours,
//     restaurant.regularOpeningHours,
//     restaurant.regular_opening_hours,
//     restaurant.opening_hours,
//   ].map(hours => {
//     const lines = Array.isArray(hours) ? hours
//       : Array.isArray(hours?.weekdayDescriptions) ? hours.weekdayDescriptions
//       : Array.isArray(hours?.weekday_descriptions) ? hours.weekday_descriptions
//       : Array.isArray(hours?.weekday_text) ? hours.weekday_text
//       : typeof hours === "string"
//         ? hours.split(/\s*·\s*|\n+|;\s*(?=(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*:)/i)
//         : [];
//     return lines.filter(item => typeof item === "string" && item.trim());
//   }).find(lines => lines.length) || [];
//   return (
//     <section id="fk-restaurant-details" className="fk-restaurant-detail" aria-labelledby="fk-restaurant-detail-title" tabIndex="-1">
//         <button className="fk-restaurant-detail-close" type="button" onClick={onClose} aria-label="Close restaurant details"><X size={20} /></button>
//         <div className="fk-restaurant-detail-heading">
//           <RestaurantImage restaurant={restaurant} />
//           <div>
//             <span className="fk-detail-eyebrow">RESTAURANT DETAILS</span>
//             <h2 id="fk-restaurant-detail-title">{restaurant.name}</h2>
//             <DineOutPartnerOffer restaurant={restaurant} />
//             {rating != null && <p className="fk-detail-rating">★ {rating}{reviews ? ` · ${Number(reviews).toLocaleString("en-IN")} ratings` : ""}</p>}
//             {cuisine && <p className="fk-detail-cuisine">{String(cuisine).replaceAll("_", " ")}</p>}
//           </div>
//         </div>
//         <div className="fk-restaurant-detail-facts">
//           <div><strong>Address</strong><span>{address || "Address not provided by the listing."}</span></div>
//           <div><strong>Phone</strong>{phoneHref ? <a href={phoneHref}>{phone}</a> : <span>Phone number not listed.</span>}</div>
//           <div><strong>Website</strong>{website ? <a href={website} target="_blank" rel="noopener noreferrer">Visit website</a> : <span>Website not listed.</span>}</div>
//           {validMapsUrl && <div><strong>Google Maps</strong><a href={validMapsUrl} target="_blank" rel="noopener noreferrer">View listing</a></div>}
//           <div className="fk-detail-hours-row">
//             <strong>Opening hours</strong>
//             {readableHours.length ? (
//               <ul className="fk-detail-hours-list">
//                 {readableHours.map((line, index) => <li key={index}>{line}</li>)}
//               </ul>
//             ) : <span>Opening hours not provided by the listing.</span>}
//           </div>
//         </div>
//         <section className="fk-restaurant-menu-panel" aria-labelledby="fk-restaurant-menu-title">
//           <h3 id="fk-restaurant-menu-title">Menu</h3>
//           {menuItems.length > 0 ? (
//             <ul className="fk-menu-items">{menuItems.map((item, index) => <li key={`${item.name}-${index}`}><span><strong>{item.name}</strong>{item.description && <small>{item.description}</small>}</span>{item.price && <strong className="fk-menu-price">{item.price}</strong>}</li>)}</ul>
//           ) : <p className="fk-menu-unavailable">This restaurant hasn’t shared menu items with FoodKindl yet.</p>}
//           {searchedFood && phoneHref && <a className="fk-confirm-food-button" href={phoneHref}><Phone size={16} /> Call to confirm {searchedFood}</a>}
//           {searchedFood && !phoneHref && <p className="fk-menu-unavailable">No phone number is listed, so availability can’t be confirmed from this page.</p>}
//         </section>
//         <RestaurantListingCredit restaurant={restaurant} />
//         {!hasValidCoordinates(restaurant) && <p className="fk-menu-unavailable">Map location pending. The restaurant can still be contacted directly.</p>}
//         <div className="fk-restaurant-detail-actions">
//           <button type="button" className="primary-button" disabled={!hasValidCoordinates(restaurant)} title={!hasValidCoordinates(restaurant) ? "Map location pending" : undefined} onClick={() => onChoose(restaurant)}><CalendarDays size={16} /> Plan a Dine & Connect</button>
//           <button type="button" className="secondary-button" disabled={!hasValidCoordinates(restaurant)} title={!hasValidCoordinates(restaurant) ? "Map location pending" : undefined} onClick={() => onNavigate(restaurant)}><MapIcon size={16} /> View on map</button>
//           <button type="button" className="secondary-button" onClick={onClose}>Close</button>
//         </div>
//     </section>
//   );
// }

function RestaurantDetailsSection({
  restaurant,
  onClose,
  onChoose,
  onNavigate,
  searchedFood = "",
}) {
  if (!restaurant) return null;

  const rawMenu = Array.isArray(restaurant.menu_items)
    ? restaurant.menu_items
    : Array.isArray(restaurant.menu)
      ? restaurant.menu
      : [];

  const menuItems = rawMenu
    .filter(item => item?.is_available !== false)
    .map(item =>
      typeof item === "string"
        ? {
            name: item,
            price: "",
            description: "",
          }
        : {
            name:
              item?.name ||
              item?.title ||
              item?.item_name ||
              "",

            price: formatMenuPrice(
              item?.price ?? item?.price_label
            ),

            description: String(
              item?.description || ""
            ).trim(),
          }
    )
    .filter(item => item.name);

  const phone = googleField(
    restaurant,
    "phone",
    "phone_number",
    "nationalPhoneNumber",
    "internationalPhoneNumber",
    "national_phone_number",
    "international_phone_number"
  );

  const phoneHref = phone
    ? `tel:${String(phone).replace(/[^+\d]/g, "")}`
    : null;

  const website = safeWebsiteUrl(
    googleField(
      restaurant,
      "website",
      "websiteUri",
      "website_uri",
      "website_url"
    )
  );

  /* COMPLETE RESTAURANT ADDRESS */

  const addressParts = [
    googleField(
      restaurant,
      "formattedAddress",
      "formatted_address",
      "address",
      "location_label"
    ),
    restaurant.locality,
    restaurant.city,
    restaurant.pincode,
  ];

  const uniqueAddressParts = [];

  addressParts.forEach(value => {
    const part = String(value || "").trim();

    if (
      part &&
      !uniqueAddressParts.some(existing =>
        existing.toLowerCase().includes(
          part.toLowerCase()
        )
      )
    ) {
      uniqueAddressParts.push(part);
    }
  });

  const address = uniqueAddressParts.join(", ");

  const mapsUrl = googleField(
    restaurant,
    "google_maps_uri",
    "googleMapsUri",
    "google_maps_url"
  );

  const validMapsUrl =
    typeof mapsUrl === "string" &&
    /^https?:\/\//i.test(mapsUrl)
      ? mapsUrl
      : null;

  const cuisine = googleField(
    restaurant,
    "cuisine",
    "primaryTypeDisplayName",
    "primaryType"
  );

  const rating = googleField(
    restaurant,
    "rating"
  );

  const reviews = googleField(
    restaurant,
    "userRatingCount",
    "review_count",
    "user_ratings_total"
  );

  const readableHours = [
    restaurant.currentOpeningHours,
    restaurant.current_opening_hours,
    restaurant.regularOpeningHours,
    restaurant.regular_opening_hours,
    restaurant.opening_hours,
  ]
    .map(hours => {
      const lines = Array.isArray(hours)
        ? hours
        : Array.isArray(hours?.weekdayDescriptions)
          ? hours.weekdayDescriptions
          : Array.isArray(hours?.weekday_descriptions)
            ? hours.weekday_descriptions
            : Array.isArray(hours?.weekday_text)
              ? hours.weekday_text
              : typeof hours === "string"
                ? hours.split(
                    /\s*·\s*|\n+|;\s*(?=(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*:)/i
                  )
                : [];

      return lines.filter(
        item =>
          typeof item === "string" &&
          item.trim()
      );
    })
    .find(lines => lines.length) || [];

  /* PARTNER RESTAURANT OPENING TIMES */

  const openingHours = readableHours.length
    ? readableHours
    : restaurant.opening_time &&
        restaurant.closing_time
      ? [
          `${String(restaurant.opening_time).slice(0, 5)} – ${String(
            restaurant.closing_time
          ).slice(0, 5)}`,
        ]
      : [];

  const mapped = hasValidCoordinates(restaurant);

  const acceptsBooking =
    isRegisteredPartner(restaurant) &&
    restaurant.accepts_foodkindl_booking === true;

  return (
    <section
      id="fk-restaurant-details"
      className="fk-restaurant-detail"
      aria-labelledby="fk-restaurant-detail-title"
      tabIndex={-1}
    >
      {/* CLOSE BUTTON */}

      <button
        className="fk-restaurant-detail-close"
        type="button"
        onClick={onClose}
        aria-label="Close restaurant details"
      >
        <X size={20} />
      </button>

      {/* RESTAURANT HEADER */}

      <div className="fk-restaurant-detail-heading">

        <RestaurantImage restaurant={restaurant} />

        <div>
          <span className="fk-detail-eyebrow">
            RESTAURANT DETAILS
          </span>

          <h2 id="fk-restaurant-detail-title">
            {restaurant.name}
          </h2>

          <DineOutPartnerOffer
            restaurant={restaurant}
          />

          {rating != null && Number(rating) > 0 && (
            <p className="fk-detail-rating">
              ★ {rating}

              {reviews
                ? ` · ${Number(reviews).toLocaleString(
                    "en-IN"
                  )} ratings`
                : ""}
            </p>
          )}

          {cuisine && (
            <p className="fk-detail-cuisine">
              {cuisineLabel(
                String(cuisine).replaceAll("_", " ")
              )}
            </p>
          )}
        </div>
      </div>

      {/* RESTAURANT INFORMATION */}

      <div className="fk-restaurant-detail-facts">

        {address && (
          <div>
            <strong>Address</strong>
            <span>{address}</span>
          </div>
        )}

        {phoneHref && (
          <div>
            <strong>Phone</strong>

            <a href={phoneHref}>
              {formatRestaurantPhone(phone)}
            </a>
          </div>
        )}

        {website && (
          <div>
            <strong>Website</strong>

            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer"
            >
              Visit website
            </a>
          </div>
        )}

        {validMapsUrl && (
          <div>
            <strong>Google Maps</strong>

            <a
              href={validMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              View listing
            </a>
          </div>
        )}

        {openingHours.length > 0 && (
          <div className="fk-detail-hours-row">

            <strong>Opening hours</strong>

            <ul className="fk-detail-hours-list">
              {openingHours.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>

          </div>
        )}
      </div>

      {/* RESTAURANT MENU */}

      <section
        className="fk-restaurant-menu-panel"
        aria-labelledby="fk-restaurant-menu-title"
      >
        <h3 id="fk-restaurant-menu-title">
          Menu
        </h3>

        {menuItems.length > 0 ? (
          <ul className="fk-menu-items">

            {menuItems.map((item, index) => (
              <li key={`${item.name}-${index}`}>

                <span>
                  <strong>{item.name}</strong>

                  {item.description && (
                    <small>
                      {item.description}
                    </small>
                  )}
                </span>

                {item.price !== "" && (
                  <strong className="fk-menu-price">
                    {item.price}
                  </strong>
                )}

              </li>
            ))}

          </ul>
        ) : (
          <p className="fk-menu-unavailable">
            This restaurant hasn’t shared menu
            items with FoodKindl yet.
          </p>
        )}

        {searchedFood && phoneHref && (
          <a
            className="fk-confirm-food-button"
            href={phoneHref}
          >
            <Phone size={16} />
            Call to confirm {searchedFood}
          </a>
        )}

        {searchedFood && !phoneHref && (
          <p className="fk-menu-unavailable">
            Contact details are unavailable.
          </p>
        )}

      </section>

      <RestaurantListingCredit
        restaurant={restaurant}
      />

      {!mapped && (
        <p className="fk-menu-unavailable">
          Map location pending.
        </p>
      )}

      {/* RESERVATION INFORMATION */}

      {acceptsBooking && (
        <p className="fk-reservation-note">
          Plan your dining experience first.
          Table reservations are subject to
          restaurant confirmation.
        </p>
      )}

      {/* ACTION BUTTONS */}

      <div className="fk-restaurant-detail-actions">

        <button
          type="button"
          className="primary-button"
          disabled={!mapped}
          title={!mapped ? "Map location pending" : undefined}
          onClick={() => onChoose(restaurant)}
        >
          <CalendarDays size={16} />
          Plan a Dine &amp; Connect
        </button>

        <button
          type="button"
          className="secondary-button"
          disabled={!mapped}
          title={!mapped ? "Map location pending" : undefined}
          onClick={() => onNavigate(restaurant)}
        >
          <MapIcon size={16} />
          View on map
        </button>

      </div>
    </section>
  );
}
/* ============================================================

   DINE OUT PAGE

\\\\\============================================================ */

export default function DineOut() {

  const navigate = useNavigate();

  const routeLocation = useLocation();

  const isPlanPage = new URLSearchParams(routeLocation.search).get("step") === "plan";

  const skipAutocompleteRef = useRef(false);

  const autocompleteRequestRef = useRef(0);
  const autocompleteCacheRef = useRef({ query: "", results: [] });
  const areaResolveAbortRef = useRef(null);
  const pendingAreaSearchRef = useRef(false);
  const [resolvingArea, setResolvingArea] = useState(false);

  /* ----------------------------------------------------------

     LOCATION AND RESTAURANTS

  ---------------------------------------------------------- */

  const [location, setLocation] = useState("");

  const [locationSelected, setLocationSelected] = useState(false);
  const selectedAreaCityRef = useRef("");

  const [searchedLocation, setSearchedLocation] = useState("");

  const [cuisine, setCuisine] = useState("All cuisines");

  const [cuisineDescription, setCuisineDescription] = useState("");
  const [predictedCuisines, setPredictedCuisines] = useState([]);
  const [selectedPredictedCuisine, setSelectedPredictedCuisine] = useState("");
  const [predictingCuisine, setPredictingCuisine] = useState(false);
  const [cuisinePredictionError, setCuisinePredictionError] = useState("");
  const [foodDescription, setFoodDescription] = useState("");
  const [searchedFoodQuery, setSearchedFoodQuery] = useState("");
  const [foodDescriptionImage, setFoodDescriptionImage] = useState("");
  const [foodDescriptionSource, setFoodDescriptionSource] = useState("");
  const [foodDescriptionLoading, setFoodDescriptionLoading] = useState(false);
  const wikiRequestRef = useRef(0);

  const [placeType, setPlaceType] = useState("all");

  // Restaurant discovery: FoodKindl partners or live Google Places listings.

  const [restaurantSource, setRestaurantSource] = useState("other");

  const [foodFilter, setFoodFilter] = useState("all");

  const [radiusKm, setRadiusKm] = useState(5);

  const [searchCoverage, setSearchCoverage] = useState("");

  const [restaurantQuery, setRestaurantQuery] = useState("");

  const [searchedRestaurantQuery, setSearchedRestaurantQuery] = useState("");
  const [minimumRating, setMinimumRating] = useState(0);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [restaurantSort, setRestaurantSort] = useState("distance");

  const [locationSuggestions, setLocationSuggestions] = useState([]);

  const [restaurants, setRestaurants] = useState([]);

  const [selectedRestaurant, setSelectedRestaurant] = useState(() => routeLocation.state?.selectedRestaurant ?? null);

  const [highlightedRestaurant, setHighlightedRestaurant] = useState(null);
  const [focusRequest, setFocusRequest] = useState(0);

  const [detailsRestaurant, setDetailsRestaurant] = useState(() => {
  const params = new URLSearchParams(routeLocation.search);

  return params.get("step") === "details"
    ? routeLocation.state?.selectedRestaurant ?? null
    : null;
});

useEffect(() => {
  const params = new URLSearchParams(routeLocation.search);

  if (
    params.get("step") === "details" &&
    routeLocation.state?.selectedRestaurant
  ) {
    setDetailsRestaurant(
      routeLocation.state.selectedRestaurant
    );
  }
}, [
  routeLocation.key,
  routeLocation.search,
  routeLocation.state,
]);

  const restaurantDialogRef = useRef(null);
  const restaurantDetailTriggerRef = useRef(null);

  useEffect(() => {
    const dialog = restaurantDialogRef.current;
    if (!detailsRestaurant || !dialog || isPlanPage) return;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [detailsRestaurant, isPlanPage]);

  const [navigationRestaurant, setNavigationRestaurant] = useState(null);

  const [navigationStatus, setNavigationStatus] = useState({

    loading: false,

    error: "",

    instruction: "Waiting for your live location",

    instructionDistance: 0,

    distance: 0,

    duration: 0,

    gpsAccuracy: null,

    lastGpsUpdate: "",

  });

  const [coordinates, setCoordinates] = useState({

    latitude: DEFAULT_CENTER[0],

    longitude: DEFAULT_CENTER[1],

  });

  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);

  /* ----------------------------------------------------------

     LOADING AND MESSAGES

  ---------------------------------------------------------- */

  const [locationLoading, setLocationLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsNotice, setGpsNotice] = useState("");
  const [gpsOrigin, setGpsOrigin] = useState(null);

  const [restaurantLoading, setRestaurantLoading] = useState(false);

  const restaurantRequestRef = useRef(0);

  const restaurantAbortRef = useRef(null);
  const searchedOnceRef = useRef(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => () => {

    restaurantRequestRef.current += 1;

    restaurantAbortRef.current?.abort();
    areaResolveAbortRef.current?.abort();

  }, []);

  const [creating, setCreating] = useState(false);

  const [bookingRestaurant, setBookingRestaurant] = useState(null);

  const [bookingInvitations, setBookingInvitations] = useState([]);
  const [bookingInviteId, setBookingInviteId] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingListError, setBookingListError] = useState("");
  const [bookingHasMore, setBookingHasMore] = useState(false);
  const [bookingRefresh, setBookingRefresh] = useState(0);
  const tableDialogRef = useRef(null);
  const bookingTriggerRef = useRef(null);

  const [bookingNotes, setBookingNotes] = useState("");

  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  const [bookingError, setBookingError] = useState("");

  const [bookingSuccess, setBookingSuccess] = useState("");

  const selectedBookingInvite = bookingInvitations.find(
    invite => String(invite.dine_out_id) === bookingInviteId
  );

  useEffect(() => {
    if (!bookingRestaurant) return;
    const dialog = tableDialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
      const trigger = bookingTriggerRef.current;
      if (trigger?.isConnected) requestAnimationFrame(() => trigger.focus({ preventScroll: true }));
    };
  }, [bookingRestaurant]);

  useEffect(() => {
    if (!bookingRestaurant) return;
    const match = String(bookingRestaurant.id).match(/^foodkindl-(\d+)$/);
    if (!match) return;
    const controller = new AbortController();

    setBookingLoading(true);
    setBookingListError("");
    api.get("/table-bookings/", {
      params: { eligible_restaurant_id: Number(match[1]) },
      signal: controller.signal,
    }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (!Array.isArray(data?.results)) {
        throw new Error("Booking invitations API returned an unexpected response. Update booking_api.py.");
      }
      const invitations = data.results.filter(item => item && item.dine_out_id);
      setBookingInvitations(invitations);
      setBookingHasMore(Boolean(data.has_more));
      setBookingInviteId(previous => {
        if (invitations.some(item => String(item.dine_out_id) === previous)) return previous;
        const first = invitations.find(item => item.can_book === true) || invitations[0];
        return first ? String(first.dine_out_id) : "";
      });
    }).catch(error => {
      if (controller.signal.aborted) return;
      setBookingInvitations([]);
      setBookingInviteId("");
      setBookingHasMore(false);
      setBookingListError(error.response?.data?.detail || error.message || "Unable to load your invitations.");
    }).finally(() => {
      if (!controller.signal.aborted) setBookingLoading(false);
    });
    return () => controller.abort();
  }, [bookingRestaurant, bookingRefresh]);

  const [pageError, setPageError] = useState("");

  const [createError, setCreateError] = useState("");

  const [createSuccess, setCreateSuccess] = useState("");

  const [createdInviteId, setCreatedInviteId] = useState(null);

  const [reviewEligible, setReviewEligible] = useState(false);
  const accessToken = localStorage.getItem("foodkindl_access") ||
    localStorage.getItem("access") || localStorage.getItem("access_token") || "";

  useEffect(() => {
    setReviewEligible(false);
    if (!createSuccess || !accessToken) return;
    const controller = new AbortController();
    api.get("/testimonials/eligibility/", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setReviewEligible(Array.isArray(data?.completed_features) &&
            data.completed_features.includes("dine_out"));
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) console.error("Dine & Connect review eligibility:", error);
      });
    return () => controller.abort();
  }, [createSuccess, createdInviteId, accessToken]);


  /* ----------------------------------------------------------

     DINE OUT FORM

  ---------------------------------------------------------- */

  const [meetupTitle, setMeetupTitle] = useState("");

  const [meetupNotes, setMeetupNotes] = useState("");

  const [eventDate, setEventDate] = useState("");

  const [eventTime, setEventTime] = useState("");

  const [maximumGuests, setMaximumGuests] = useState(3);

  const [bookingStatus, setBookingStatus] = useState("not_booked");

  const [dietaryNotes, setDietaryNotes] = useState("");

  const [visibility, setVisibility] = useState("public");

  const [availableMembers, setAvailableMembers] = useState([]);

  const [selectedMemberIds, setSelectedMemberIds] = useState([]);

  const [membersLoading, setMembersLoading] = useState(false);

  const [membersError, setMembersError] = useState("");

  /* ----------------------------------------------------------

     LOAD ELIGIBLE FOODKINDL MEMBERS FOR PRIVATE INVITATIONS

     /people/ is handled by FoodKindlPeopleView, which already

     excludes restaurant partners, inactive accounts, blocked

     users and the logged-in user at the Django level.

     Note: the current People API returns up to 20 members.

     For a larger directory, add pagination to the backend.

  ---------------------------------------------------------- */

  useEffect(() => {

    if (visibility !== "invited_only") return undefined;

    let cancelled = false;

    async function loadMembers() {

      setMembersLoading(true);

      setMembersError("");

      try {

        // Never use the unfiltered /dineout/members/ endpoint here.

        const response = await api.get("/auth/people/");

        const data = response.data;

        const rawMembers = Array.isArray(data)

          ? data

          : Array.isArray(data?.results)

            ? data.results

            : [];

        const normalizedMembers = rawMembers

          .map((item) => {

            const user = item?.user || item;

            const id = Number(user?.id ?? item?.user_id ?? item?.member_id);

            const name = String(

              user?.full_name ||

              [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||

              user?.display_name ||

              user?.username ||

              "Member"

            ).trim();

            if (!Number.isInteger(id) || id <= 0) return null;

            return { id, name, email: user?.email || "" };

          })

          .filter(Boolean);

        if (!cancelled) {

          setAvailableMembers(normalizedMembers);

          const allowedIds = new Set(normalizedMembers.map((member) => member.id));

          setSelectedMemberIds((current) =>

            current.filter((id) => allowedIds.has(id))

          );

        }

      } catch (error) {

        console.error("Dine & Connect member directory error:", error);

        if (!cancelled) {

          setAvailableMembers([]);

          setMembersError("Could not load FoodKindl members. Please try again.");

        }

      } finally {

        if (!cancelled) setMembersLoading(false);

      }

    }

    loadMembers();

    return () => { cancelled = true; };

  }, [visibility]);

  function toggleInvitedMember(memberId) {

    setSelectedMemberIds((current) =>

      current.includes(memberId)

        ? current.filter((id) => id !== memberId)

        : [...current, memberId],

    );

  }

  async function fetchWikipediaFoodDescription(food) {
    const query = String(food || "").trim();
    if (!query) return;
    const requestId = ++wikiRequestRef.current;
    const expectedTitle = canonicalWikiFoodTitle(query);
    setFoodDescription("");
    setFoodDescriptionImage("");
    setFoodDescriptionSource("");
    setFoodDescriptionLoading(true);

    const fetchSummary = async (title) => {
      const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(String(title).replaceAll(" ", "_"))}`;
      const response = await fetch(summaryUrl, { headers: { Accept: "application/json" } });
      if (!response.ok) return null;
      const data = await response.json();
      if (data.type === "disambiguation" || !wikiTitleMatchesFood(data.title, expectedTitle)) return null;
      const foodText = `${data.description || ""} ${String(data.extract || "").slice(0, 900)}`;
      if (!/\b(dish|dishes|cuisine|food|recipe|meal|snack|dessert|beverage|bread|soup|stew|salad|curry|noodles?|dumplings?|pastry|fried|cooked|culinary|sauce|confectionery|sandwich|cake|pudding|cheese|sweets|savory|savoury|drink|ingredients?)\b/i.test(foodText)) return null;
      return data;
    };

    try {
      // Try the normalized food article first (e.g. “Risotti” → “Risotto”).
      let summaryData = await fetchSummary(expectedTitle);

      let searchResultImage = "";
      // If the summary is missing, or has no image, search only for a page
      // whose title matches the food name. This avoids unrelated images.
      if (
        !summaryData ||
        (!summaryData.thumbnail?.source && !summaryData.originalimage?.source)
      ) {
        const searchUrl = `https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(expectedTitle)}&limit=10`;
        const searchResponse = await fetch(searchUrl, { headers: { Accept: "application/json" } });
        if (searchResponse.ok) {
          const searchData = await searchResponse.json();
          const pages = Array.isArray(searchData.pages) ? searchData.pages : [];
          const matchingPage = pages.find((page) => wikiTitleMatchesFood(page.title, expectedTitle));
          if (matchingPage?.title) {
            searchResultImage = matchingPage.thumbnail?.source || matchingPage.thumbnail?.url || "";
            if (!summaryData) summaryData = await fetchSummary(matchingPage.title);
          }
        }
      }

      if (!summaryData) throw new Error("No matching food article found");
      const summary = twoSentenceWikiSummary(summaryData.extract);
      if (!summary || requestId !== wikiRequestRef.current) return;
      setFoodDescription(summary);
      setFoodDescriptionImage(summaryData.thumbnail?.source || summaryData.originalimage?.source || searchResultImage);
      setFoodDescriptionSource(summaryData.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(summaryData.title.replaceAll(" ", "_"))}`);
    } catch {
      if (requestId !== wikiRequestRef.current) return;
      setFoodDescription("");
      setFoodDescriptionImage("");
      setFoodDescriptionSource("");
    } finally {
      if (requestId === wikiRequestRef.current) setFoodDescriptionLoading(false);
    }
  }

  async function detectCuisineFromDescription() {
    const description = cuisineDescription.trim();
    if (!description || predictingCuisine) return;

    setPredictingCuisine(true);
    setCuisinePredictionError("");
    setPredictedCuisines([]);
    setSelectedPredictedCuisine("");

    try {
      const response = await api.post(
        "/dineout/restaurants/predict-cuisine/",
        { description }
      );

      const cuisines = Array.isArray(response.data?.cuisines)
        ? response.data.cuisines
            .filter((item) => typeof item === "string" && item.trim())
            .map((item) => item.trim().replace(/\s+cuisine$/i, ""))
        : [];

      if (!cuisines.length) {
        setCuisinePredictionError(
          "I couldn't identify a cuisine. Try mentioning a region or dish."
        );
        return;
      }

      setPredictedCuisines(cuisines);
      const firstCuisine = cuisines[0].toLowerCase();
      setCuisine(firstCuisine);
      setSelectedPredictedCuisine(firstCuisine);
    } catch (error) {
      setCuisinePredictionError(
        error.response?.data?.detail ||
          "Cuisine detection is temporarily unavailable. Please try again."
      );
    } finally {
      setPredictingCuisine(false);
    }
  }

  function selectPredictedCuisine(label) {
    const cuisineQuery = String(label || "").trim().toLowerCase();
    if (!cuisineQuery) return;

    setCuisine(cuisineQuery);
    setSelectedPredictedCuisine(cuisineQuery);
    setCuisinePredictionError("");
  }
  /* ----------------------------------------------------------

     POPULAR RESTAURANTS

  ---------------------------------------------------------- */

  const availableCuisines = useMemo(() => {

    const values = new Set();

    restaurants.forEach((restaurant) => {

      if (restaurant?.name && (hasValidCoordinates(restaurant) || matchingPartnerArea(restaurant, searchedLocation))) {

        cuisineTokens(restaurant).forEach((token) => values.add(token));

      }

    });

    return [...values].sort((a, b) => a.localeCompare(b));

  }, [restaurants, searchedLocation]);

  const visibleRestaurants = useMemo(() => {

    const query = searchedRestaurantQuery.trim().toLowerCase();

    const seen = new Set();

    return restaurants.filter((restaurant) => {

      const name = String(restaurant?.name || restaurant?.tags?.name || "").trim();

      if (!name) return false;
      const mapped = hasValidCoordinates(restaurant);
      const isPartner = isRegisteredPartner(restaurant);
      if (!mapped && !matchingPartnerArea(restaurant, searchedLocation)) return false;

      if (restaurantSource === "partner" && !isPartner) return false;

      if (restaurantSource === "other" && isPartner) return false;

      const key = mapped
        ? `${normalizedAreaText(name)}:${getLatitude(restaurant).toFixed(5)}:${getLongitude(restaurant).toFixed(5)}`
        : `unmapped:${restaurant.id || normalizedAreaText(name + " " + (restaurant.address || restaurant.locality || ""))}`;

      if (seen.has(key)) return false;

      const amenity = String(restaurant?.amenity || restaurant?.tags?.amenity || restaurant?.restaurant_type || restaurant?.category || "").toLowerCase();

      const cuisineValues = cuisineTokens(restaurant);

      const cuisineText = cuisineValues.join(" ");

      const matchesType = placeType === "all" ||

        (placeType === "restaurant" && amenity === "restaurant") ||

        (placeType === "cafe" && amenity === "cafe");

      const matchesFood = foodFilter === "all" ||

        (foodFilter === "veg" && (listingSupportsVegetarian(restaurant) || listingSupportsVegan(restaurant))) ||
        (foodFilter === "vegan" && listingSupportsVegan(restaurant));

      const matchesCuisine =
        cuisine === "All cuisines" ||
        cuisineValues.includes(String(cuisine).replaceAll("_", " ").toLowerCase()) ||
        (restaurant.source === "google" && cuisine !== "All cuisines");
      const matchesOpen = !openNowOnly || openNowStatus(restaurant) === true;

      const matchesSearch = restaurant.source === "google" || !query || `${name} ${cuisineText}`.toLowerCase().includes(query);
      const numericRating = Number(restaurant?.rating);
      const matchesRating = minimumRating === 0 || (restaurant?.rating != null && Number.isFinite(numericRating) && numericRating >= minimumRating);

      if (!matchesType || !matchesFood || !matchesCuisine || !matchesSearch || !matchesRating || !matchesOpen) return false;

      seen.add(key);

      return true;

    }).sort((a, b) => {
      if (restaurantSort === "rating") return (Number(b.rating) || 0) - (Number(a.rating) || 0) || (Number(b.review_count) || 0) - (Number(a.review_count) || 0);
      if (restaurantSort === "reviews") return (Number(b.review_count) || 0) - (Number(a.review_count) || 0);
      if (restaurantSort === "partner_first" && isRegisteredPartner(a) !== isRegisteredPartner(b)) {
        return isRegisteredPartner(a) ? -1 : 1;
      }
      const distanceA = restaurantDistanceForSort(a);
      const distanceB = restaurantDistanceForSort(b);
      return distanceA === distanceB ? 0 : distanceA < distanceB ? -1 : 1;
    });

  }, [restaurants, searchedRestaurantQuery, placeType, foodFilter, cuisine, selectedPredictedCuisine, restaurantSource, minimumRating, restaurantSort, openNowOnly, searchedLocation]);

  const mappedRestaurants = useMemo(() => visibleRestaurants.filter(hasValidCoordinates), [visibleRestaurants]);

  useEffect(() => {

    const query = location.trim();

    /*

     * A location was selected.

     * Do not search for it again.

     */

    if (skipAutocompleteRef.current) {

      skipAutocompleteRef.current = false;

      setLocationSuggestions([]);

      return undefined;

    }

    if (query.length < 3) {

      setLocationSuggestions([]);

      setLocationLoading(false);

      return undefined;

    }

    const requestNumber = ++autocompleteRequestRef.current;

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {

      try {

        if (controller.signal.aborted || requestNumber !== autocompleteRequestRef.current) return;
        setLocationLoading(true);

        const response = await api.get("/dineout/locations/autocomplete/", {

          signal: controller.signal, timeout: 15000,

          params: {

            q: query,

            limit: 8,

          },

        });

        if (controller.signal.aborted || requestNumber !== autocompleteRequestRef.current) {

          return;

        }

        const results = autocompleteRows(response.data);
        autocompleteCacheRef.current = { query, results };
        setLocationSuggestions(results);

      } catch (requestError) {

        if (controller.signal.aborted || requestNumber !== autocompleteRequestRef.current) return;

        setPageError(requestError.response?.data?.detail || "Location suggestions are unavailable. You can try Search Restaurants again.");

        if (requestNumber === autocompleteRequestRef.current) {

          setLocationSuggestions([]);

        }

      } finally {

        if (requestNumber === autocompleteRequestRef.current) {

          setLocationLoading(false);

        }

      }

    }, 700);

    return () => {

      window.clearTimeout(timer);

      controller.abort();

    };

  }, [location]);

  /* ----------------------------------------------------------

     FETCH RESTAURANTS

  ---------------------------------------------------------- */

  async function fetchRestaurants(selection, source, query) {
    const requestId = ++restaurantRequestRef.current;
    restaurantAbortRef.current?.abort();
    const controller = new AbortController();
    restaurantAbortRef.current = controller;
    const current = () => !controller.signal.aborted &&
      requestId === restaurantRequestRef.current;

    searchedOnceRef.current = true;
    setHasSearched(true);
    setRestaurantLoading(true);
    setRestaurants([]);
    setPageError("");
    setSearchCoverage("");
    setSelectedRestaurant(null);
    setHighlightedRestaurant(null);

    try {
      const hasLocation = Boolean(selection?.hasLocation);
      const sourceLabel = source === "partner" ? "FoodKindl Partners" : "Google Maps Restaurants";
      const selectedCuisineLabel = cuisine !== "All cuisines" ? cuisine : "";
      const foodText = cuisineDescription.trim();
      const combinedText = [foodText, selectedCuisineLabel, query].filter(Boolean).join(" ").trim();
      const searchText = source === "other" && (foodText || selectedCuisineLabel)
        ? (/\brestaurants?\b/i.test(combinedText) ? combinedText : `${combinedText} restaurants`)
        : query;
      const params = {
        source,
        limit: 100,
        search: searchText,
        ...(hasLocation ? {
          latitude: selection.latitude,
          longitude: selection.longitude,
          radius: radiusKm * 1000,
          ...(source === "partner" && selection.area !== "Current location" ? {
            area: selection.area,
            ...(selection.city ? { area_city: selection.city } : {}),
          } : {}),
        } : {}),
        ...(source === "partner" && selectedCuisineLabel ? { cuisine: selectedCuisineLabel } : {}),
      };

      if (hasLocation && !hasValidCoordinates(selection)) {
        throw new Error("LOCATION_INVALID");
      }

      if (searchText.length > 100) {
        setPageError("Shorten the restaurant or food search to 100 characters or fewer.");
        return;
      }
      setSearchCoverage(`Searching ${sourceLabel}${hasLocation ? ` within ${radiusKm} km` : ""}…`);

      const response = await api.get("/dineout/restaurants/recommendations/", {
        params,
        signal: controller.signal,
        timeout: 45000,
      });
      if (!current()) return;

      const rawRows = Array.isArray(response.data) ? response.data :
        response.data?.results ?? response.data?.restaurants;
      if (!Array.isArray(rawRows)) {
        setPageError("The restaurant service returned an unexpected response. Check the recommendations API.");
        setSearchCoverage("");
        return;
      }
      const rows = rawRows.filter(row => row && typeof row === "object" &&
        (source === "partner" ? isRegisteredPartner(row) : !isRegisteredPartner(row)));
      setRestaurants(rows);
      if (!hasLocation) {
        const first = rows.find(hasValidCoordinates);
        if (first) setMapCenter([getLatitude(first), getLongitude(first)]);
      }
      setSearchCoverage(`${rows.length} ${source === "partner" ? "FoodKindl partner" : "Google Maps restaurant"}${rows.length === 1 ? "" : "s"} found${hasLocation ? ` within your ${radiusKm} km search` : ""}.`);
      if (response.data?.warning) setPageError(String(response.data.warning));
    } catch (error) {
      if (!current()) return;
      setSearchCoverage("");
      setPageError(error?.message === "LOCATION_INVALID"
        ? "Your location coordinates are invalid. Select your area again or use your current location."
        : restaurantRequestError(error));
      console.error("Dine Out recommendations failed:", error?.response?.status || error?.message);
    } finally {
      if (current()) setRestaurantLoading(false);
    }
  }

  function changeRestaurantSource(nextSource) {
    if (nextSource === restaurantSource) return;
    const shouldSearch = searchedOnceRef.current;
    cancelAreaResolution();
    restaurantRequestRef.current += 1;
    restaurantAbortRef.current?.abort();
    setRestaurantLoading(false);
    setRestaurantSource(nextSource);
    setRestaurants([]);
    setPageError("");
    setSearchCoverage("");
    setSelectedRestaurant(null);
    setHighlightedRestaurant(null);
    if (shouldSearch) {
      void searchPlaces(nextSource);
    }
  }

  /* ----------------------------------------------------------

     SELECT LOCATION

  ---------------------------------------------------------- */

  function selectLocation(place) {
    const selection = locationSelection(place);
    if (!selection) {
      setPageError("This location does not have valid coordinates. Choose another suggestion.");
      return null;
    }

    cancelAreaResolution();
    searchedOnceRef.current = false;
    setHasSearched(false);
    setSearchCoverage("");
    restaurantRequestRef.current += 1;
    restaurantAbortRef.current?.abort();
    setRestaurantLoading(false);
    autocompleteRequestRef.current += 1;
    skipAutocompleteRef.current = true;

    selectedAreaCityRef.current = selection.city;
    setLocation(selection.area);
    setLocationSuggestions([]);
    setLocationLoading(false);
    setCoordinates({ latitude: selection.latitude, longitude: selection.longitude });
    setMapCenter([selection.latitude, selection.longitude]);
    setLocationSelected(true);
    setRestaurants([]);
    setSelectedRestaurant(null);
    setHighlightedRestaurant(null);
    setSearchedLocation("");
    setGpsNotice("");
    setGpsOrigin(null);
    setPageError("");
    return selection;
  }

  /* ----------------------------------------------------------

     LOCATION INPUT

  ---------------------------------------------------------- */

  function handleLocationChange(event) {
    cancelAreaResolution();
    autocompleteRequestRef.current += 1;
    autocompleteCacheRef.current = { query: "", results: [] };
    setLocationSuggestions([]);
    setLocationLoading(false);
    selectedAreaCityRef.current = "";
    searchedOnceRef.current = false;
    setHasSearched(false);
    setSearchCoverage("");

    restaurantRequestRef.current += 1;

    restaurantAbortRef.current?.abort();

    setRestaurantLoading(false);

    skipAutocompleteRef.current = false;

    setLocation(event.target.value);

    setLocationSelected(false);

    setRestaurants([]);

    setSelectedRestaurant(null);

    setHighlightedRestaurant(null);

    setSearchedLocation("");

    setPageError("");
    setGpsNotice("");
    setGpsOrigin(null);

  }

  function clearLocation() {
    cancelAreaResolution();
    autocompleteCacheRef.current = { query: "", results: [] };
    selectedAreaCityRef.current = "";
    searchedOnceRef.current = false;
    setHasSearched(false);
    setSearchCoverage("");

    restaurantRequestRef.current += 1;

    restaurantAbortRef.current?.abort();

    setRestaurantLoading(false);

    autocompleteRequestRef.current += 1;

    skipAutocompleteRef.current = false;

    setLocation("");

    setLocationSelected(false);

    setRestaurants([]);

    setSelectedRestaurant(null);

    setHighlightedRestaurant(null);

    setSearchedLocation("");

    setPageError("");

    setLocationSuggestions([]);

    setLocationLoading(false);
    setGpsNotice("");
    setGpsOrigin(null);

  }

  /* ----------------------------------------------------------

     CURRENT LOCATION

  ---------------------------------------------------------- */

  function useCurrentLocation() {
    cancelAreaResolution();
    // GPS is optional: users can always select a city/area manually.
    setPageError("");
    setGpsNotice("");

    if (!navigator.geolocation) {
      setPageError("Your browser cannot access GPS. Type a city or area above and select a suggestion instead.");
      return;
    }

    if (!window.isSecureContext) {
      setPageError("Location requires HTTPS (or localhost). Type a city or area above instead.");
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setGpsLoading(false);
        const latitude = Number(coords.latitude);
        const longitude = Number(coords.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          setPageError("Could not read your coordinates. Enter a city or area manually.");
          return;
        }

        // Cancel older searches only after GPS succeeded, preserving manual search on failure.
        searchedOnceRef.current = false;
        setHasSearched(false);
        setSearchCoverage("");
        restaurantRequestRef.current += 1;
        restaurantAbortRef.current?.abort();
        setRestaurantLoading(false);
        autocompleteRequestRef.current += 1;
        skipAutocompleteRef.current = true;
        selectedAreaCityRef.current = "";
        setLocation("Current location");
        setLocationSuggestions([]);
        setCoordinates({ latitude, longitude });
        setGpsOrigin({ lat: latitude, lng: longitude, accuracy: Number(coords.accuracy), timestamp: Date.now() });
        setMapCenter([latitude, longitude]);
        setLocationSelected(true);
        setRestaurants([]);
        setSelectedRestaurant(null);
        setHighlightedRestaurant(null);
        setSearchedLocation("");
        setPageError("");

        const accuracy = Number(coords.accuracy);
        setGpsNotice(
          Number.isFinite(accuracy)
            ? `Location detected (accuracy ±${Math.round(accuracy)} m). You can refine your search by selecting an area manually.`
            : "Location detected. You can refine your search by selecting an area manually."
        );
      },
      (error) => {
        setGpsLoading(false);
        const reason = error?.code === 1
          ? "Location permission was denied."
          : error?.code === 3
            ? "Location request timed out."
            : "Your current location is unavailable.";
        setPageError(`${reason} Type a city or area above, choose a suggestion, and press Search. GPS is not required for Dine & Connect.`);
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
  }

  function cancelAreaResolution() {
    areaResolveAbortRef.current?.abort();
    areaResolveAbortRef.current = null;
    pendingAreaSearchRef.current = false;
    setResolvingArea(false);
  }

  async function resolveTypedArea(query) {
    const controller = new AbortController();
    areaResolveAbortRef.current?.abort();
    areaResolveAbortRef.current = controller;
    const current = () => areaResolveAbortRef.current === controller && !controller.signal.aborted;
    autocompleteRequestRef.current += 1;
    setResolvingArea(true);
    setLocationLoading(false);
    setPageError("");
    pendingAreaSearchRef.current = false;

    try {
      const cached = autocompleteCacheRef.current;
      let results = cached.query === query && cached.results.length ? cached.results : null;
      if (!results) {
        const response = await api.get("/dineout/locations/autocomplete/", {
          signal: controller.signal,
          timeout: 15000,
          params: { q: query, limit: 8 },
        });
        if (!current()) return null;
        results = autocompleteRows(response.data);
        autocompleteCacheRef.current = { query, results };
      }
      if (!current()) return null;

      const selected = chooseTypedArea(results, query);
      if (selected) return selected;
      setLocationSuggestions(results);
      if (results.length) {
        pendingAreaSearchRef.current = true;
        setPageError("Choose the correct area from the suggestions above to continue your restaurant search.");
      } else {
        setPageError(`No matching location found for "${query}". Try adding the city or PIN code.`);
      }
      return null;
    } catch (error) {
      if (current()) setPageError(`Could not find your typed location. ${restaurantRequestError(error)}`);
      return null;
    } finally {
      if (areaResolveAbortRef.current === controller) {
        areaResolveAbortRef.current = null;
        setResolvingArea(false);
      }
    }
  }

  async function searchPlaces(sourceOverride = restaurantSource, explicitSelection = null) {
    try {
      await runRestaurantSearch(sourceOverride, explicitSelection);
    } catch (error) {
      setRestaurantLoading(false);
      setResolvingArea(false);
      setSearchCoverage("");
      setPageError("Restaurant search could not start. Please try again. Check the browser console if this continues.");
      console.error("Dine Out search could not start:", error);
    }
  }

  async function runRestaurantSearch(sourceOverride, explicitSelection) {
    if (areaResolveAbortRef.current) {
      setPageError("Still finding your area. Please wait or choose a suggestion.");
      return;
    }
    setPageError("");
    let selection = explicitSelection || (locationSelected ? {
      hasLocation: true,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      area: location,
      city: selectedAreaCityRef.current,
    } : null);

    const typedArea = location.trim();
    if (!selection && typedArea) {
      if (typedArea.length < 3) {
        setPageError("Enter at least three characters for the city, area or landmark.");
        return;
      }
      const place = await resolveTypedArea(typedArea);
      if (!place) return;
      // React state updates are asynchronous. Use the returned coordinates
      // directly for this request instead of waiting for the next render.
      selection = selectLocation(place);
      if (!selection) return;
    }

    const hasSelectedCuisine = cuisine !== "All cuisines";
    const nameOrFoodQuery = restaurantQuery.trim() || cuisineDescription.trim();
    if (!selection && !nameOrFoodQuery && !hasSelectedCuisine) {
      setPageError("Enter an area, use your current location or enter a restaurant name.");
      return;
    }
    if (!selection && nameOrFoodQuery && nameOrFoodQuery.length < 2) {
      setPageError("Enter at least two characters for the food or restaurant search.");
      return;
    }
    if (!selection && sourceOverride === "partner") {
      setPageError("Enter an area to find FoodKindl Partners, or switch to Google Maps Restaurants for a name-only search.");
      return;
    }

    setLocationSuggestions([]);
    const foodQuery = cuisineDescription.trim() || restaurantQuery.trim();
    setSearchedFoodQuery(foodQuery);
    if (foodQuery) {
      void fetchWikipediaFoodDescription(foodQuery);
    } else {
      wikiRequestRef.current += 1;
      setFoodDescription("");
      setFoodDescriptionImage("");
      setFoodDescriptionSource("");
      setFoodDescriptionLoading(false);
    }

    setSearchedLocation(selection?.area || "");
    setSearchedRestaurantQuery(restaurantQuery);
    await fetchRestaurants(selection, sourceOverride, restaurantQuery.trim());
  }

  function handleLocationSuggestion(place) {
    const continueSearch = pendingAreaSearchRef.current;
    const selection = selectLocation(place);
    if (selection && continueSearch) void searchPlaces(restaurantSource, selection);
  }

  function openRestaurantDetails(restaurant) {
    restaurantDetailTriggerRef.current = document.activeElement;
    setDetailsRestaurant(restaurant);
  }

  function closeRestaurantDetails() {
    const dialog = restaurantDialogRef.current;
    if (dialog?.open) dialog.close();
    setDetailsRestaurant(null);
    const trigger = restaurantDetailTriggerRef.current;
    if (trigger?.isConnected) {
      window.requestAnimationFrame(() => trigger.focus({ preventScroll: true }));
    }
  }

  function viewRestaurantOnMap(restaurant) {

    if (!hasValidCoordinates(restaurant)) {

      setPageError("This restaurant does not have a map location.");

      return;

    }

    setPageError("");

    setHighlightedRestaurant(restaurant);
    setFocusRequest(n => n + 1);

    setMapCenter([getLatitude(restaurant), getLongitude(restaurant)]);

    // Keep users in restaurant discovery; do not switch to the directions screen.
    window.requestAnimationFrame(() => {
      document.getElementById("dineout-map")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

  }

  /* ----------------------------------------------------------

     CHOOSE RESTAURANT

  ---------------------------------------------------------- */

  function openTableBooking(restaurant, preferredInviteId = "") {
    if (
      restaurant?.is_foodkindl_partner !== true ||
      !restaurant.accepts_foodkindl_booking ||
      !/^foodkindl-\d+$/.test(String(restaurant.id))
    ) {
      setPageError("Table booking is only available for enabled FoodKindl Partners.");
      return;
    }
    bookingTriggerRef.current = document.activeElement;
    setBookingSuccess("");
    setBookingError("");
    setBookingListError("");
    setBookingInvitations([]);
    setBookingInviteId(preferredInviteId ? String(preferredInviteId) : "");
    setBookingHasMore(false);
    setBookingLoading(true);
    setBookingNotes("");
    setBookingRestaurant(restaurant);
  }

  function closeTableBooking() {
    if (!bookingSubmitting) setBookingRestaurant(null);
  }

  function formatBookingDate(value) {
    if (!value) return "—";
    const parts = String(value).split("-");
    if (parts.length !== 3) return value;
    const [year, month, day] = parts.map(Number);
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, day)));
  }

  function formatBookingTime(value) {
    const match = String(value || "").match(/^(\d{1,2}):(\d{2})/);
    if (!match) return "—";
    const hour = Number(match[1]);
    return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? "PM" : "AM"}`;
  }

  async function submitTableBooking(event) {
    event.preventDefault();
    setBookingError("");

    if (bookingSubmitting || bookingLoading) return;
    if (
      bookingRestaurant?.is_foodkindl_partner !== true ||
      !bookingRestaurant.accepts_foodkindl_booking
    ) {
      setBookingError("Table booking is only available for enabled FoodKindl Partners.");
      return;
    }

    const invite = selectedBookingInvite;
    const id = Number(invite?.dine_out_id);
    if (!invite || invite.can_book !== true || !Number.isSafeInteger(id) || id <= 0) {
      setBookingError(invite?.detail || "Choose an eligible Dine & Connect invitation.");
      return;
    }

    try {
      setBookingSubmitting(true);
      // Recheck immediately before submitting. Date, time and guest count
      // are derived from the invitation on the server, not editable fields.
      const { data: eligibility } = await api.get(`/table-bookings/eligibility/${id}/`);
      if (eligibility?.can_book !== true) {
        setBookingError(eligibility?.detail || "This invitation is not eligible for booking.");
        setBookingRefresh(previous => previous + 1);
        return;
      }
      if (String(eligibility.restaurant_id) !== String(bookingRestaurant.id).slice("foodkindl-".length)) {
        setBookingError("This invitation belongs to a different restaurant.");
        return;
      }

      const reviewedCount = Number(invite.guest_count);
      if (
        !Number.isSafeInteger(reviewedCount) ||
        reviewedCount < 2 ||
        Number(eligibility.guest_count) !== reviewedCount
      ) {
        setBookingError("Your group has changed. Review the updated guest count and confirm again.");
        setBookingRefresh(previous => previous + 1);
        return;
      }

      const response = await api.post("/table-bookings/", {
        dine_out_id: id,
        expected_guest_count: reviewedCount,
        special_request: bookingNotes.trim(),
      });

      setBookingRestaurant(null);
      setBookingSuccess(`Booking request sent. Reference: ${response.data.booking_reference}. Await partner confirmation.`);
    } catch (error) {
      const data = error.response?.data;
      setBookingError(typeof data?.detail === "string" ? data.detail :
        data ? Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : v}`).join(" | ") :
        "Could not send booking request.");
      if ([400, 404, 409].includes(error.response?.status)) {
        setBookingRefresh(previous => previous + 1);
      }
    } finally {
      setBookingSubmitting(false);
    }
  }

  function chooseRestaurant(restaurant) {
    if (!hasValidCoordinates(restaurant)) {
      setPageError("This FoodKindl partner's map location is pending. You can view its details or request a table if enabled.");
      return;
    }

    setSelectedRestaurant(restaurant);

    setHighlightedRestaurant(restaurant);

    setDetailsRestaurant(null);

    navigate(`${routeLocation.pathname}?step=plan`, {

      state: { selectedRestaurant: restaurant },

    });

    window.scrollTo({ top: 0, behavior: "smooth" });

  }

  function startRestaurantNavigation(restaurant) {

    if (!hasValidCoordinates(restaurant)) {

      setPageError("This restaurant has no valid coordinates.");

      return;

    }

    setDetailsRestaurant(null);

    viewRestaurantOnMap(restaurant);

  }

  function endRestaurantNavigation() {

    setNavigationRestaurant(null);

    setNavigationStatus({

      loading: false,

      error: "",

      instruction: "Waiting for your live location",

      instructionDistance: 0,

      distance: 0,

      duration: 0,

    });

  }

  /* ----------------------------------------------------------

     CREATE ERROR

  ---------------------------------------------------------- */

  function showCreateError(message) {

    setCreateError(message);

    setCreateSuccess("");

    document.getElementById("plan-meetup")?.scrollIntoView({

      behavior: "smooth",

      block: "start",

    });

  }

  /* ----------------------------------------------------------

     CREATE DINE OUT

  ---------------------------------------------------------- */

  async function createDineOut() {

    setCreateError("");

    setCreateSuccess("");

    setCreatedInviteId(null);

    if (!selectedRestaurant) {

      showCreateError("Please choose a restaurant.");

      return;

    }

    if (!meetupTitle.trim()) {

      showCreateError("Please enter a meetup title.");

      return;

    }

    if (!eventDate || !eventTime) {

      showCreateError("Please choose a valid date and time.");

      return;

    }

    const startsAt = new Date(`${eventDate}T${eventTime}:00`);

    if (Number.isNaN(startsAt.getTime())) {

      showCreateError("The selected date or time is invalid.");

      return;

    }

    if (startsAt <= new Date()) {

      showCreateError("Please choose a future date and time.");

      return;

    }

    const guestCount = Number(maximumGuests);

    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20) {

      showCreateError("Maximum guests must be between 1 and 20.");

      return;

    }

    if (visibility === "invited_only" && selectedMemberIds.length === 0) {

      showCreateError(

        "Please select at least one guest for a private Dine & Connect.",

      );

      return;

    }

    if (

      visibility === "invited_only" &&

      selectedMemberIds.some((id) => !availableMembers.some((member) => member.id === id))

    ) {

      showCreateError("Guest list changed. Please select FoodKindl members again.");

      return;

    }

    if (selectedMemberIds.length > guestCount) {

      showCreateError(

        `You selected ${selectedMemberIds.length} guests, but the maximum is ${guestCount}.`,

      );

      return;

    }

        const latitude = Number(getLatitude(selectedRestaurant).toFixed(6));
    const longitude = Number(getLongitude(selectedRestaurant).toFixed(6));

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      showCreateError("The selected restaurant has invalid coordinates.");
      return;
    }

    // Preserve the food that the host searched for so invitees can see it.
    const searchedFoodForInvite = String(
      searchedFoodQuery || cuisineDescription || restaurantQuery || ""
    ).trim();

    const rawMenuItems = Array.isArray(selectedRestaurant.menu_items)
      ? selectedRestaurant.menu_items
      : Array.isArray(selectedRestaurant.menu)
        ? selectedRestaurant.menu
        : [];

    const restaurantMenuItems = rawMenuItems
      .map((item) => {
        const menuItem = typeof item === "string" ? { name: item } : item || {};
        const image = menuItem.image_url || menuItem.photo_url || menuItem.image || "";
        return {
          name: menuItem.name || menuItem.title || menuItem.item_name || "",
          description: menuItem.description || "",
          image_url: image ? backendMediaUrl(image) : "",
        };
      })
      .filter((item) => item.name);

    const payload = {
      title: meetupTitle.trim(),
      description: meetupNotes.trim(),
      restaurant_external_id: String(selectedRestaurant.id || ""),
      restaurant_name: selectedRestaurant.name || "",
      restaurant_address: selectedRestaurant.address || selectedRestaurant.location_label || "",
      restaurant_cuisine: selectedRestaurant.cuisine || "",
      restaurant_phone: selectedRestaurant.phone || selectedRestaurant.phone_number || "",
      restaurant_website: safeWebsiteUrl(
        selectedRestaurant.website ||
        selectedRestaurant.websiteUri ||
        selectedRestaurant.website_uri ||
        selectedRestaurant.website_url
      ),
      restaurant_image_url: backendMediaUrl(
        selectedRestaurant.restaurant_image_url ||
        selectedRestaurant.photo_url ||
        selectedRestaurant.image_url ||
        selectedRestaurant.images?.[0]?.image_url ||
        selectedRestaurant.images?.[0]?.url
      ) || "",
      searched_food: searchedFoodForInvite,
      food_description: foodDescription || "",
      food_image_url: foodDescriptionImage || "",
      food_description_source: foodDescriptionSource || "",
      restaurant_menu_items: restaurantMenuItems,
      latitude,
      longitude,
      starts_at: startsAt.toISOString(),
      maximum_guests: guestCount,
      budget_label: "",
      booking_status: bookingStatus,
      dietary_notes: dietaryNotes.trim(),
      meetup_notes: meetupNotes.trim(),
      verified_only: false,
      women_only: false,
      visibility,
      invited_member_ids: visibility === "invited_only" ? selectedMemberIds : [],
      status: "published",
    };

    try {

      setCreating(true);

      const response = await api.post("/dineout/dine-outs/", payload);

      setCreateSuccess("Dine & Connect invitation created successfully.");

      setCreatedInviteId(response.data?.id || null);

      document.getElementById("plan-meetup")?.scrollIntoView({

        behavior: "smooth",

        block: "start",

      });

      setMeetupTitle("");

      setMeetupNotes("");

      setEventDate("");

      setEventTime("");

      setMaximumGuests(2);

      setBookingStatus("not_booked");

      setDietaryNotes("");

      setVisibility("public");

      setSelectedMemberIds([]);

    } catch (requestError) {

      console.error("CREATE DINE OUT FAILED:", {

        status: requestError.response?.status,

        response: requestError.response?.data,

        message: requestError.message,

      });

      const responseStatus = requestError.response?.status;

      const responseData = requestError.response?.data;

      if (responseStatus === 401) {

        showCreateError("Your login session has expired. Please log in again.");

        return;

      }

      if (responseStatus === 403) {

        showCreateError(

          "You do not have permission to create this invitation.",

        );

        return;

      }

      if (responseStatus === 404) {

        showCreateError(

          "The Dine & Connect API was not found. Check your Django URLs.",

        );

        return;

      }

      if (responseData && typeof responseData === "object") {

        const backendError = Object.entries(responseData)

          .map(([field, value]) => {

            const message = Array.isArray(value)

              ? value.join(" ")

              : String(value);

            return `${field}: ${message}`;

          })

          .join(" ");

        showCreateError(backendError || "Unable to create the invitation.");

        return;

      }

      showCreateError("Unable to create the Dine & Connect invitation.");

    } finally {

      setCreating(false);

    }

  }

  /* ============================================================

     JSX

  ============================================================ */

  return (

    <main id={isPlanPage ? "fk-compact-dineout-plan" : undefined}
      className={`dineout-page fk-dashboard-shell${isPlanPage ? " dineout-plan-page" : ""}`}>
      {!isPlanPage && (
        <aside className="fk-dine-sidebar fk-filter-sidebar" aria-label="Restaurant filters">
          <div className="fk-filter-side-header">
            <div className="fk-filter-side-title"><Sparkles size={19} /> Filters</div>
            <p>Find your ideal dining spot.</p>
          </div>
          <div className="fk-filter-side-body">
            <div className="fk-side-group">
              <span className="fk-side-label">Restaurant source</span>
              <div className="fk-side-choice fk-side-source">
                <button type="button" className={restaurantSource === "partner" ? "active" : ""} aria-pressed={restaurantSource === "partner"} onClick={() => changeRestaurantSource("partner")}>FoodKindl Partners</button>
                <button type="button" className={restaurantSource === "other" ? "active" : ""} aria-pressed={restaurantSource === "other"} onClick={() => changeRestaurantSource("other")}>Google Maps Restaurants</button>
              </div>
            </div>
            <div className="fk-side-group">
              <span className="fk-side-label">Place type</span>
              <div className="fk-side-choice">
                {PLACE_TYPES.map(([value,label]) => (
                  <button key={value} type="button" className={placeType === value ? "active" : ""} aria-pressed={placeType === value} onClick={() => setPlaceType(value)}>{label}</button>
                ))}
              </div>
            </div>
            <label className="fk-side-group fk-side-check">
              <input type="checkbox" checked={openNowOnly} onChange={e => setOpenNowOnly(e.target.checked)} />
              <span>Open now <small>Only places listed as open</small></span>
            </label>
            <label className="fk-side-group fk-side-field">
              <span className="fk-side-label">Minimum rating</span>
              <select value={minimumRating} onChange={e => setMinimumRating(Number(e.target.value))}>
                <option value={0}>Any rating</option><option value={3}>3.0★ and above</option>
                <option value={3.5}>3.5★ and above</option><option value={4}>4.0★ and above</option>
                <option value={4.5}>4.5★ and above</option>
              </select>
            </label>
            <div className="fk-side-group">
              <span className="fk-side-label">Food preference</span>
              <div className="fk-side-choice">
                {[["all", "All"], ["veg", "Vegetarian options"], ["vegan", "Vegan options"]].map(([value,label]) => (
                  <button type="button" key={value} className={foodFilter === value ? "active" : ""} aria-pressed={foodFilter === value} onClick={() => setFoodFilter(value)}>{label}</button>
                ))}
              </div>
            </div>
            <label className="fk-side-group fk-side-field">
              <span className="fk-side-label">Cuisine</span>
              <select value={cuisine} onChange={e => {
                setCuisine(e.target.value);
                setSelectedPredictedCuisine("");
              }}>
                <option value="All cuisines">All cuisines</option>
                {[...new Set([
                  ...availableCuisines,
                  ...predictedCuisines.map((item) => item.toLowerCase()),
                ])].map(item => <option value={item} key={item}>{cuisineLabel(item)}</option>)}
              </select>
            </label>

            <section className="fk-side-group fk-cuisine-assistant">
              <label className="fk-side-label" htmlFor="cuisine-description">
                What food are you craving?
              </label>
              <p className="fk-cuisine-help">
                Enter a cuisine or a specific dish. We’ll identify its cuisine,
                then search Google Maps for nearby restaurants.
              </p>

              <textarea
                id="cuisine-description"
                className="fk-cuisine-input"
                value={cuisineDescription}
                maxLength={1000}
                rows={3}
                placeholder="e.g. Classic lasagna, Bengali sweets, or Kerala seafood"
                onChange={(event) => {
                  setCuisineDescription(event.target.value);
                  wikiRequestRef.current += 1;
                  setFoodDescription("");
                  setFoodDescriptionImage("");
                  setFoodDescriptionSource("");
                  setFoodDescriptionLoading(false);
                  setCuisinePredictionError("");
                  setPredictedCuisines([]);
                  setSelectedPredictedCuisine("");
                  setCuisine("All cuisines");
                }}
              />

              <button
                type="button"
                className="fk-cuisine-detect-button"
                onClick={detectCuisineFromDescription}
                disabled={predictingCuisine || !cuisineDescription.trim()}
                aria-busy={predictingCuisine}
              >
                {predictingCuisine ? "Understanding your craving…" : "Find cuisine"}
              </button>

              {predictedCuisines.length > 0 && (
                <div className="fk-cuisine-results" role="status">
                  <span>Choose a cuisine to search nearby:</span>
                  <div className="fk-cuisine-chips">
                    {predictedCuisines.map((item) => (
                      <button
                        type="button"
                        key={item}
                        className={
                          selectedPredictedCuisine === item.toLowerCase()
                            ? "is-selected"
                            : ""
                        }
                        aria-pressed={
                          selectedPredictedCuisine === item.toLowerCase()
                        }
                        onClick={() => selectPredictedCuisine(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {cuisinePredictionError && (
                <p className="fk-cuisine-error" role="alert">
                  {cuisinePredictionError}
                </p>
              )}
            </section>
            <label className="fk-side-group fk-side-field">
              <span className="fk-side-label">Search radius: <strong>{radiusKm} km</strong></span>
              <div className="fk-radius-presets" aria-label="Choose search radius">
                {[5, 10].map((km) => (
                  <button
                    type="button"
                    key={km}
                    className={radiusKm === km ? "is-active" : ""}
                    aria-pressed={radiusKm === km}
                    onClick={() => setRadiusKm(km)}
                  >
                    {km} km
                  </button>
                ))}
              </div>
              <input type="range" min="1" max="10" step="1" value={radiusKm} onChange={e => setRadiusKm(Number(e.target.value))} />
            </label>
            <button type="button" className="fk-side-reset" onClick={() => {
              cancelAreaResolution();
              restaurantRequestRef.current += 1;
              restaurantAbortRef.current?.abort();
              searchedOnceRef.current = false;
              setHasSearched(false);
              setRestaurantLoading(false); setRestaurants([]); setSearchCoverage(""); setPageError("");
              setHighlightedRestaurant(null); setSelectedRestaurant(null); setSearchedLocation("");
              setPlaceType("all"); setOpenNowOnly(false);
              setMinimumRating(0); setFoodFilter("all"); setCuisine("All cuisines");
              setCuisineDescription(""); setPredictedCuisines([]); setSelectedPredictedCuisine("");
              setRadiusKm(5);
            }}>↺ Reset filters</button>
            <p className="fk-side-footnote">Radius applies when an area is selected. Some filters require listing data.</p>
          </div>
        </aside>
      )}
      <div className="fk-dine-main-content">
        <button
          type="button"
          className="secondary-button fk-dine-back-dashboard"
          onClick={() => navigate("/connect-dashboard")}
          style={{ display: "inline-flex", alignItems: "center", gap: 6,
            alignSelf: "flex-start", width: "fit-content", margin: "0 0 16px" }}
        >
          <ChevronLeft size={18} aria-hidden="true" />
          Back to Dashboard
        </button>


      {!isPlanPage && <>

      <section className="dineout-hero">

        <div>

          <p className="eyebrow">FOODKINDL DINE OUT</p>

          <h1>

            Where shall we dine?

          </h1>

          <p className="hero-text">

            Discover restaurants, choose a place and invite people.

          </p>

        </div>

        <div className="hero-card">

          <span>MEET OVER FOOD</span>

          <strong>Pick a place. Invite your people.</strong>

        </div>

      </section>

      <div className="fk-search-panel fk-discovery-panel">
        <section className="location-card fk-discovery-card" aria-label="Discover restaurants">
          <div className="fk-section-head">
            <span className="fk-section-symbol"><MapPin size={20}/></span>
            <div><h2>Find your next dining spot</h2><p>Choose an area, or look up a restaurant by name.</p></div>
          </div>
          <div className="fk-discovery-fields">
            <div className="fk-discovery-location">
              <label htmlFor="fk-area-input">City, area or landmark</label>
              <div className="fk-location-row">
                <div className="location-input-wrap">
                  <MapPin size={19}/>
                  <input id="fk-area-input" type="text" value={location} onChange={handleLocationChange}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void searchPlaces(); } }}
                    placeholder="e.g. Indiranagar, Bengaluru" autoComplete="off"/>
                  {location && <button type="button" className="icon-button" onClick={clearLocation} aria-label="Clear location"><X size={18}/></button>}
                </div>
                <button type="button" className="secondary-button fk-gps-button" onClick={useCurrentLocation} disabled={gpsLoading}
                  aria-busy={gpsLoading}>
                  <Navigation size={17}/>{gpsLoading ? "Detecting..." : "Use my location"}
                </button>
              </div>
              {gpsLoading && <p className="search-status" role="status">Detecting your location...</p>}
              {!gpsLoading && gpsNotice && <p className="fk-location-success" role="status">📍 {gpsNotice}</p>}
              {!gpsLoading && locationSelected && !gpsNotice && <p className="fk-location-success" role="status">✓ Area selected. Search nearby restaurants below.</p>}
              {(locationLoading || resolvingArea) && <p className="search-status" role="status">Finding matching areas...</p>}
              {locationSuggestions.length > 0 && <div className="location-suggestions">
                {locationSuggestions.map((place, index) => <button key={place.id || index}
                  type="button" className="location-suggestion" onClick={() => handleLocationSuggestion(place)}>
                  <MapPin size={18}/><span><strong>{place.name || place.display_name}</strong>
                  <small>{place.display_name || ""}</small></span>
                </button>)}
              </div>}
              {!locationSelected && !gpsLoading && !locationLoading && !pageError && (
                <p className="fk-help-text">{restaurantSource === "partner" ? "Choose an area to find registered FoodKindl partners." : "Search by area or restaurant name."}</p>
              )}
              {restaurantSource === "partner" && (
                <p className="fk-help-text" style={{ color: "#a5d7a3", fontWeight: 600 }}>
                  Enjoy immediate table reservation at FoodKindl Partner restaurants.
                </p>
              )}
            </div>
            <div className="fk-discovery-name">
              <label htmlFor="fk-restaurant-input">Restaurant name (optional)</label>
              <div className="fk-name-search"><Search size={18}/>
                <input id="fk-restaurant-input" type="search" value={restaurantQuery}
                  onChange={e => setRestaurantQuery(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void searchPlaces(); } }}
                  placeholder="Search restaurant name, cuisine or keyword"/>
              </div>
              <p className="fk-help-text">Leave blank to discover restaurants in your selected area.</p>
            </div>
          </div>
          {selectedPredictedCuisine && (
            <p className="fk-cuisine-selection-message" role="status">
              ✓ You chose <strong>{cuisineLabel(selectedPredictedCuisine)}</strong> cuisine
              {cuisineDescription.trim() && <> for <strong>{cuisineDescription.trim()}</strong></>}.
              {" "}Search within <strong>{radiusKm} km</strong> of {gpsOrigin ? "your current location" : "your selected area"},
              {" "}then press <strong>Search Restaurants</strong>.
            </p>
          )}
          <button id="fk-dineout-search-button" className="primary-button fk-search-submit" type="button"
            onClick={() => void searchPlaces()}
            disabled={restaurantLoading || resolvingArea || gpsLoading} aria-busy={restaurantLoading || resolvingArea}
            aria-describedby={pageError ? "fk-search-feedback" : undefined}>
            <Search size={18}/>{resolvingArea ? "Finding area..." : restaurantLoading ? "Searching restaurants..." : "Search Restaurants"}
          </button>
          {pageError && (
            <p id="fk-search-feedback" role="alert" style={{ marginTop: 12, padding: "12px 14px", border: "1px solid #c86f48",
              borderRadius: 10, color: "#ffe0d0", background: "#45251c", lineHeight: 1.5 }}>{pageError}</p>
          )}
        </section>
      </div>

      <WikiDishPreview
        query={searchedFoodQuery}
        description={foodDescription}
        image={foodDescriptionImage}
        source={foodDescriptionSource}
        loading={foodDescriptionLoading}
      />

      <section className="results-layout">

        <div id="fk-dineout-results" className="restaurant-list">

          <div className="results-heading">

            <div>

              <p className="eyebrow">RESTAURANTS NEAR YOU</p>

              <h2>{searchedLocation ? `Places to dine in ${searchedLocation}` : "Places to dine"}</h2>

            </div>

            <div className="fk-results-tools">
              <span>{visibleRestaurants.length} {visibleRestaurants.length === 1 ? "place" : "places"}</span>
              <label>Sort by <select value={restaurantSort} onChange={e => setRestaurantSort(e.target.value)}>
                <option value="distance">Nearest first</option>
                <option value="rating">Highest rated</option>
                <option value="reviews">Most reviewed</option>
              </select></label>
            </div>

          </div>

          {searchCoverage && <p className="search-status" role="status">{searchCoverage}</p>}


          {restaurantLoading && (

            <div className="empty-state">Finding nearby restaurants…</div>

          )}

          {!restaurantLoading && visibleRestaurants.length === 0 && (

            <div className="empty-state">

              {openNowOnly && restaurants.length > 0 ? "Open now is enabled. Turn it off to check for matching restaurants with closed or unknown hours." : pageError ? "Restaurant results are unavailable or do not match the current filters." :
                restaurantSource === "partner" && restaurants.length === 0 && hasSearched

                ? "No FoodKindl Partner restaurants found in this area. Try a different location or radius."

                : restaurantSource === "partner" && hasSearched && !restaurants.some(isRegisteredPartner)

                  ? "No registered FoodKindl Partner restaurants found within the searched radius."

                : restaurants.length > 0 && (foodFilter === "veg" || foodFilter === "vegan")

                  ? "No restaurants here have confirmed options for this food preference. Try All to see places with unknown dietary details."

                  : restaurants.length > 0

                    ? "No restaurants match these filters. Try another cuisine or place type."

                    : hasSearched ? "No restaurants were returned for this search. Try another area or radius."
                      : "Enter an area or restaurant name, then press Search Restaurants."}
              {openNowOnly && restaurants.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <button type="button" className="secondary-button" onClick={() => setOpenNowOnly(false)}>Show restaurants regardless of opening hours</button>
                </div>
              )}

            </div>

          )}

          {visibleRestaurants.map((restaurant, index) => (

            <article

              key={restaurant.id || index}

              className={`restaurant-card fk-dine-result-card ${

                highlightedRestaurant === restaurant ? "selected" : ""

              }`}

              onClick={event => {
                if (!event.target.closest?.("button, a, input, select, textarea")) {
                  openRestaurantDetails(restaurant);
                }
              }}

            >

              <RestaurantImage restaurant={restaurant} />

              <div className="restaurant-content">

                <h3>{restaurant.name}</h3>

                <div className="fk-card-meta">
                  <RestaurantRatingBadge restaurant={restaurant} />
                  {openNowStatus(restaurant) === true && <span className="fk-open-badge">● Open now</span>}
                  {openNowStatus(restaurant) === false && <span className="fk-closed-badge">Closed now</span>}
                </div>

                {restaurant.is_foodkindl_partner && (

                  <DineOutPartnerOffer restaurant={restaurant} />

                )}

                {(restaurant.cuisine || restaurant.tags?.cuisine) && <p>{String(restaurant.cuisine || restaurant.tags.cuisine).replaceAll(";", " · ")}</p>}

                <div className="osm-badges">

                  {(restaurant.amenity || restaurant.tags?.amenity) && <span>{restaurant.amenity || restaurant.tags.amenity}</span>}

                  {listingSupportsVegetarian(restaurant) && <span>Vegetarian options</span>}
                  {listingSupportsVegan(restaurant) && <span>Vegan options</span>}
                  {!hasValidCoordinates(restaurant) && <span>Address match · map location pending</span>}

                </div>

                {isRegisteredPartner(restaurant) && (restaurant.address || restaurant.locality) && (
                  <p>{restaurant.address || restaurant.locality}</p>
                )}
                <RestaurantListingCredit restaurant={restaurant} />

                <div className="restaurant-actions">

                  {restaurant.is_foodkindl_partner === true && restaurant.accepts_foodkindl_booking && /^foodkindl-\d+$/.test(String(restaurant.id)) }

                  {restaurant.is_foodkindl_partner && !restaurant.accepts_foodkindl_booking && (

                    <span style={{ fontSize: 12, opacity: .8, alignSelf: "center" }}>Table bookings not enabled</span>

                  )}

                  <button

                    type="button"

                    className="primary-button"
                    disabled={!hasValidCoordinates(restaurant)}
                    title={!hasValidCoordinates(restaurant) ? "Map location pending" : undefined}
                    onClick={(event) => {

                      event.stopPropagation();

                      chooseRestaurant(restaurant);

                    }}

                  >

                    <CalendarDays size={16} />

                    Plan a Dine & Connect

                  </button>

                  <button
                    type="button"
                    className="secondary-button fk-view-details-button"
                    onClick={(event) => {
                      event.stopPropagation();
                      openRestaurantDetails(restaurant);
                    }}
                  >
                    View details <ChevronRight size={16} />
                  </button>

                  <button

                    type="button"

                    className="secondary-button"
                    disabled={!hasValidCoordinates(restaurant)}
                    title={!hasValidCoordinates(restaurant) ? "Map location pending" : undefined}
                    onClick={(event) => {

                      event.stopPropagation();

                      viewRestaurantOnMap(restaurant);

                    }}

                  >

                    <MapIcon size={16} />

                    View on map

                  </button>

                </div>

              </div>

            </article>

          ))}

        </div>

        <aside id="dineout-map" className="map-panel fk-dine-map-card" aria-label="Restaurant map">
          <div className="fk-dine-map-heading">
            <div>
              <span className="fk-dine-map-eyebrow">EXPLORE THE AREA</span>
              <h2>{highlightedRestaurant ? highlightedRestaurant.name : "Restaurants near you"}</h2>
              <p>{highlightedRestaurant ? "Only this restaurant is shown · route from your location" : `${mappedRestaurants.length} restaurant locations`}</p>
            </div>
            {highlightedRestaurant && (
              <button type="button" className="fk-dine-map-reset" onClick={() => setHighlightedRestaurant(null)}>
                Show all restaurants
              </button>
            )}
          </div>
          <div className="fk-dine-map-canvas">
            <FocusedRestaurantMap
              center={mapCenter}
              restaurants={highlightedRestaurant ? [] : mappedRestaurants}
              highlightedRestaurant={highlightedRestaurant}
              focusRequest={focusRequest}
              currentLocation={gpsOrigin}
              onSelect={viewRestaurantOnMap}
            />
          </div>
          {highlightedRestaurant ? (
            <div className="fk-dine-selected-summary">
              <strong>{highlightedRestaurant.name}</strong>
              <span>{highlightedRestaurant.address || highlightedRestaurant.location_label || "Restaurant location"}</span>
              <div className="fk-dine-map-actions">
                <button type="button" onClick={() => openRestaurantDetails(highlightedRestaurant)}>View details</button>
                <button type="button" className="fk-dine-map-primary" onClick={() => chooseRestaurant(highlightedRestaurant)}>Plan a Dine & Connect</button>
              </div>
            </div>
          ) : (
            <p className="fk-dine-map-tip">Select a restaurant or click <b>View on map</b> to focus its pin.</p>
          )}
        </aside>

      </section>

      </>}

      {isPlanPage && <section id="plan-meetup" className="plan-meetup fk-compact-plan">

        <header className="fk-plan-header">
          <div>
            <button type="button" className="secondary-button dineout-plan-back" onClick={() => navigate(routeLocation.pathname)}>
              <ChevronLeft size={16} /> Back to restaurants
            </button>
            <h2>Plan a Dine & Connect</h2>
          </div>
        </header>

        {selectedRestaurant && (
          <div className="fk-plan-venue">
            <RestaurantImage restaurant={selectedRestaurant} />
            <div className="fk-plan-venue-copy">
              <span className="fk-plan-venue-label"><MapPin size={14} /> Selected restaurant</span>
              <h3>{selectedRestaurant.name}</h3>
              <DineOutPartnerOffer restaurant={selectedRestaurant} />
              {(selectedRestaurant.address || selectedRestaurant.location_label) &&
                <p>{selectedRestaurant.address || selectedRestaurant.location_label}</p>}
            </div>
          </div>
        )}

        {createError && (

          <div className="error-message" role="alert">

            {createError}

          </div>

        )}

        {createSuccess && (

          <div className="success-message" role="status" aria-live="polite">

            <strong>{createSuccess}</strong>

            {createdInviteId && (

              <button

                type="button"

                className="secondary-button"

                onClick={() => navigate(`/dine-out/${createdInviteId}`)}

              >

                View invitation
              </button>
            )}
            {createdInviteId && isRegisteredPartner(selectedRestaurant) &&
              selectedRestaurant?.accepts_foodkindl_booking && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => openTableBooking(selectedRestaurant, createdInviteId)}
                >
                  Request a table
                </button>
              )}
          </div>

        )}


        {createSuccess && reviewEligible && accessToken && (
          <div style={{ width: "100%", margin: "20px 0" }}>
            <ShareExperience feature="dine_out" eligible={reviewEligible} accessToken={accessToken} />
          </div>
        )}

        <div className="fk-plan-columns">
          <section className="fk-plan-panel" aria-labelledby="fk-plan-meetup-heading">
            <h3 id="fk-plan-meetup-heading" className="fk-plan-panel-heading"><CalendarDays size={19} /> Meetup details</h3>
            <div className="fk-plan-field">
              <label htmlFor="fk-plan-title">Meetup title</label>
              <input id="fk-plan-title" type="text" value={meetupTitle}
                onChange={event => setMeetupTitle(event.target.value)}
                placeholder="e.g. Pizza and conversations" />
            </div>
            <InviteDateTimePicker date={eventDate} time={eventTime}
              onDateChange={setEventDate} onTimeChange={setEventTime} />
            <div className="fk-plan-field">
              <label htmlFor="fk-plan-notes">Notes</label>
              <textarea id="fk-plan-notes" rows={2} value={meetupNotes}
                onChange={event => setMeetupNotes(event.target.value)}
                placeholder="Add notes for your guests" />
            </div>
            <div className="fk-plan-field">
              <label htmlFor="fk-plan-dietary">Dietary preferences</label>
              <textarea id="fk-plan-dietary" rows={2} value={dietaryNotes}
                onChange={event => setDietaryNotes(event.target.value)}
                placeholder="Dietary preferences or allergies" />
            </div>
          </section>

          <section className="fk-plan-panel fk-plan-guests" aria-labelledby="fk-plan-guests-heading">
            <h3 id="fk-plan-guests-heading" className="fk-plan-panel-heading"><Users size={19} /> Guests &amp; visibility</h3>
            <div className="fk-plan-capacity">
              <div>
                <label htmlFor="fk-plan-capacity">Maximum guests</label>
              </div>
              <input id="fk-plan-capacity" type="number" min="2" max="20" value={maximumGuests}
                onChange={event => setMaximumGuests(event.target.value)} />
            </div>
        <fieldset className="dineout-visibility-fieldset">

          <legend>Who can see this Dine & Connect?</legend>

          <label className="dineout-visibility-option">

            <input

              type="radio"

              name="dineout-visibility"

              value="public"

              checked={visibility === "public"}

              onChange={() => {

                setVisibility("public");

                setSelectedMemberIds([]);

              }}

            />

            <span>

              <strong>Everyone</strong>

              <small>Visible to all FoodKindl members.</small>

            </span>

          </label>

          <label className="dineout-visibility-option">

            <input

              type="radio"

              name="dineout-visibility"

              value="invited_only"

              checked={visibility === "invited_only"}

              onChange={() => setVisibility("invited_only")}

            />

            <span>

              <strong>Selected guests only</strong>

              <small>Only you and selected guests can see it.</small>

            </span>

          </label>

        </fieldset>

        {visibility === "invited_only" && (

          <section className="dineout-member-picker">

            <div className="dineout-member-picker__heading">

              <strong>Select guests</strong>

              <span>

                {selectedMemberIds.length}/{maximumGuests} selected

              </span>

            </div>

            {membersLoading && <p>Loading members...</p>}

            {membersError && (

              <p className="error-message" role="alert">

                {membersError}

              </p>

            )}

            {!membersLoading &&

              !membersError &&

              availableMembers.length === 0 && (

                <p>No members are available to invite.</p>

              )}

            {!membersLoading && !membersError && (

              <div className="dineout-member-picker__list">

                {availableMembers.map((member) => {
                  const isSelected = selectedMemberIds.includes(member.id);
                  return (
                    <div key={member.id} className={`fk-plan-member-row${isSelected ? " is-selected" : ""}`}>
                      <label className="dineout-member-option">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={!isSelected && selectedMemberIds.length >= Number(maximumGuests)}
                          onChange={() => toggleInvitedMember(member.id)}
                        />
                        <span>
                          <strong>{member.name}</strong>
                          {member.email && <small>{member.email}</small>}
                        </span>
                      </label>
                      {isSelected && (
                        <a className="fk-plan-view-profile"
                          href={`/connect/member/${encodeURIComponent(member.id)}`}
                          target="_blank" rel="noopener noreferrer"
                          aria-label={`View ${member.name}'s profile (opens in a new tab)`}>
                          View profile <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  );
                })}

              </div>

            )}

          </section>

        )}


          </section>
        </div>

        <footer className="fk-plan-footer">
          <button type="button" className="primary-button fk-plan-submit" onClick={createDineOut} disabled={creating}>
            <CalendarDays size={17} /> {creating ? "Creating invitation..." : "Create Dine & Connect invite"}
          </button>
        </footer>
      </section>}

      {bookingSuccess && <p role="status" className="search-status" style={{padding:16}}>{bookingSuccess}</p>}

      {bookingRestaurant?.is_foodkindl_partner === true && /^foodkindl-\d+$/.test(String(bookingRestaurant.id)) && (
        <dialog
          ref={tableDialogRef}
          className="fk-table-dialog"
          aria-labelledby="fk-table-title"
          onCancel={event => {
            event.preventDefault();
            closeTableBooking();
          }}
          onClick={event => {
            if (event.target === event.currentTarget) closeTableBooking();
          }}
        >
          <form className="fk-table-form" onSubmit={submitTableBooking}>
            <header className="fk-table-header">
              <div className="fk-table-icon"><Utensils size={22} /></div>
              <div className="fk-table-heading">
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                  <span className="fk-table-partner">FoodKindl Partner</span>
                  <DineOutPartnerOffer restaurant={bookingRestaurant} showPartner={false} />
                </div>
                <h2 id="fk-table-title">Request a table</h2>
                <p>{bookingRestaurant.name}</p>
              </div>
              <button className="fk-table-close" type="button" aria-label="Close"
                disabled={bookingSubmitting} onClick={closeTableBooking}>
                <X size={20} />
              </button>
            </header>

            <p className="fk-table-notice is-ready" style={{ margin: 0 }}>
              <strong>Immediate Table reservationF</strong> at FoodKindl Partner restaurants. Confirm the offer with the restaurant.
            </p>

            <div className="fk-table-invite-row">
              <label htmlFor="fk-table-invite">Dine &amp; Connect invitation</label>
              <button type="button" className="fk-table-text-button"
                disabled={bookingLoading || bookingSubmitting}
                onClick={() => { setBookingError(""); setBookingRefresh(n => n + 1); }}>
                Refresh
              </button>
            </div>

            {bookingLoading ? (
              <p role="status" className="fk-table-notice">Checking your invitations…</p>
            ) : bookingListError ? (
              <p role="alert" className="fk-table-error">{bookingListError}</p>
            ) : bookingInvitations.length ? (
              <select id="fk-table-invite" value={bookingInviteId}
                disabled={bookingSubmitting}
                onChange={event => { setBookingInviteId(event.target.value); setBookingError(""); }}>
                {bookingInvitations.map(invite => (
                  <option key={invite.dine_out_id} value={String(invite.dine_out_id)}>
                    {invite.title || "Dine & Connect"} · {formatBookingDate(invite.booking_date)}
                    {invite.can_book ? " · Ready" : " · Not eligible"}
                  </option>
                ))}
              </select>
            ) : (
              <div className="fk-table-notice">
                <strong>No upcoming invitations for this restaurant</strong>
                <p>Create a Dine &amp; Connect invitation first, then request your table once at least one guest accepts.</p>
              </div>
            )}

            {!bookingLoading && selectedBookingInvite && (
              <>
                <div className="fk-table-summary">
                  <div className="fk-table-field">
                    <span><CalendarDays size={16} /> Date</span>
                    <strong>{formatBookingDate(selectedBookingInvite.booking_date)}</strong>
                  </div>
                  <div className="fk-table-field">
                    <span><Clock3 size={16} /> Time</span>
                    <strong>{formatBookingTime(selectedBookingInvite.booking_time)}</strong>
                  </div>
                  <div className="fk-table-field">
                    <span><Users size={16} /> Table size</span>
                    <strong>{selectedBookingInvite.guest_count} people</strong>
                  </div>
                </div>
                <section className="fk-table-group" aria-labelledby="fk-table-group-title">
                  <h3 id="fk-table-group-title">Confirm your group</h3>
                  <dl>
                    <div><dt>Host</dt><dd>{selectedBookingInvite.host_count ?? 1}</dd></div>
                    <div><dt>Accepted guests</dt><dd>{selectedBookingInvite.accepted_guests}</dd></div>
                    <div>
                      <dt>Pending invitations</dt>
                      <dd>{selectedBookingInvite.pending_guests ?? "—"}</dd>
                    </div>
                    <div className="fk-table-group-total">
                      <dt>{selectedBookingInvite.existing_booking_status ? "Current group" : "Table required for"}</dt>
                      <dd>{selectedBookingInvite.guest_count} people</dd>
                    </div>
                    {selectedBookingInvite.reserved_guest_count != null && (
                      <div>
                        <dt>Currently reserved</dt>
                        <dd>{selectedBookingInvite.reserved_guest_count} people</dd>
                      </div>
                    )}
                  </dl>
                  <p>Only the host and accepted guests are included in the request.</p>
                  {selectedBookingInvite.reserved_guest_count != null &&
                    selectedBookingInvite.reserved_guest_count !== selectedBookingInvite.guest_count && (
                      <p className="fk-table-group-warning">
                        Your group has changed since booking. Contact the restaurant to confirm any change to the reservation.
                      </p>
                    )}
                </section>
                <div className={"fk-table-notice" + (selectedBookingInvite.can_book ? " is-ready" : "")}>
                  {selectedBookingInvite.can_book
                    ? "Your group is eligible for a table booking."
                    : selectedBookingInvite.detail || "This invitation is not yet eligible."}
                </div>
              </>
            )}

            {bookingHasMore && (
              <small className="fk-table-muted">Showing your next 50 invitations.</small>
            )}

            {selectedBookingInvite?.can_book && !bookingLoading && !bookingListError && (
              <div className="fk-table-notes">
                <label htmlFor="fk-table-notes">Special requests <small>(optional)</small></label>
                <textarea id="fk-table-notes" rows={3} maxLength={2000}
                  disabled={bookingSubmitting} value={bookingNotes}
                  onChange={event => setBookingNotes(event.target.value)}
                  placeholder="Seating preference, dietary needs or other requests…" />
              </div>
            )}

            {bookingError && <p role="alert" className="fk-table-error">{bookingError}</p>}

            <footer className="fk-table-actions">
              {selectedBookingInvite?.can_book && !bookingLoading && !bookingListError ? (
                <>
                  <p className="fk-table-muted">Your booking is confirmed only after the restaurant accepts.</p>
                  <button type="submit" className="fk-table-primary" disabled={bookingSubmitting}>
                    {bookingSubmitting
                      ? "Sending request…"
                      : `Request table for ${selectedBookingInvite.guest_count}`}
                  </button>
                </>
              ) : !bookingLoading && !bookingListError ? (
                selectedBookingInvite ? (
                  <button type="button" className="fk-table-primary" onClick={() => {
                    setBookingRestaurant(null);
                    navigate(`/dine-out/${selectedBookingInvite.dine_out_id}`);
                  }}>View invitation</button>
                ) : (
                  <button type="button" className="fk-table-primary"
                    disabled={!hasValidCoordinates(bookingRestaurant)}
                    onClick={() => {
                      const restaurant = bookingRestaurant;
                      setBookingRestaurant(null);
                      chooseRestaurant(restaurant);
                    }}>Create Dine &amp; Connect invite</button>
                )
              ) : null}
              <button type="button" className="fk-table-secondary" disabled={bookingSubmitting}
                onClick={closeTableBooking}>Cancel</button>
            </footer>
          </form>
        </dialog>
      )}

      {!isPlanPage && detailsRestaurant && (
        <dialog id="fk-dineout-details-dialog"
          ref={restaurantDialogRef}
          aria-labelledby="fk-restaurant-detail-title"
          onCancel={event => {
            event.preventDefault();
            closeRestaurantDetails();
          }}
          onClick={event => {
            if (event.target === event.currentTarget) closeRestaurantDetails();
          }}
        >
          <RestaurantDetailsSection
            restaurant={detailsRestaurant}
            onClose={closeRestaurantDetails}
            onChoose={chooseRestaurant}
            onNavigate={startRestaurantNavigation}
            searchedFood={searchedFoodQuery}
          />
        </dialog>
      )}

      </div>
    </main>

  );

}
