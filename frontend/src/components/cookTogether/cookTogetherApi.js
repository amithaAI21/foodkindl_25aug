// src/components/cookTogether/cookTogetherApi.js
import api from "../../api";

function apiError(error, fallbackMessage) {
  const status = error?.response?.status;
  const data = error?.response?.data;
  if (typeof data?.detail === "string") return new Error(data.detail);
  if (data && typeof data === "object") {
    const message = Object.entries(data).map(([field, errors]) =>
      `${field}: ${Array.isArray(errors) ? errors.join(", ") : String(errors)}`
    ).join(" ");
    if (message) return new Error(message);
  }
  if (status === 401) return new Error("Your login session has expired. Please log out and log in again.");
  if (status === 403) return new Error("You do not have permission to perform this action.");
  if (status === 404) return new Error("The Cook Together API URL was not found.");
  return new Error(error?.message || fallbackMessage);
}

export async function saveCookTogether(payload, id = null) {
  try {
    const response = id ? await api.patch(`/cook-togethers/${id}/`, payload)
      : await api.post("/cook-togethers/", payload);
    return response.data;
  } catch (error) { throw apiError(error, "Could not save the Cook Together."); }
}

export async function publishCookTogether(id) {
  if (!id) throw new Error("Save the Cook Together before publishing.");
  try {
    return (await api.post(`/cook-togethers/${id}/publish/`)).data;
  } catch (error) { throw apiError(error, "Could not publish the Cook Together."); }
}

export async function getCookTogethers() {
  try { return (await api.get("/cook-togethers/")).data; }
  catch (error) { throw apiError(error, "Could not load Cook Together invites."); }
}

export async function getCookTogether(id) {
  if (!id) throw new Error("Cook Together ID is required.");
  try { return (await api.get(`/cook-togethers/${id}/`)).data; }
  catch (error) { throw apiError(error, "Could not load the Cook Together."); }
}

export async function requestToJoinCookTogether(id, note = "") {
  if (!id) throw new Error("Cook Together ID is required.");
  try { return (await api.post(`/cook-togethers/${id}/request_to_join/`, { note })).data; }
  catch (error) { throw apiError(error, "Could not send the join request."); }
}

export async function approveJoinRequest(requestId) {
  if (!requestId) throw new Error("Join request ID is required.");
  try { return (await api.post(`/cook-together-requests/${requestId}/approve/`)).data; }
  catch (error) { throw apiError(error, "Could not approve the join request."); }
}

export async function declineJoinRequest(requestId) {
  if (!requestId) throw new Error("Join request ID is required.");
  try { return (await api.post(`/cook-together-requests/${requestId}/decline/`)).data; }
  catch (error) { throw apiError(error, "Could not decline the join request."); }
}

export async function searchFoodKindlMembers(query = "", options = {}) {
  try {
    const params = { q: String(query ?? "").trim() };
    if (typeof options.womenOnly === "boolean") {
      params.purpose = "cook_together";
      params.women_only = options.womenOnly ? "true" : "false";
    }
    const response = await api.get("/members/", { params });
    const members = response.data?.results || response.data || [];
    return Array.isArray(members)
      ? members.filter(member =>
          member?.profile?.account_type !== "partner" && member?.account_type !== "partner")
      : [];
  } catch (error) {
    throw apiError(error, "Could not load FoodKindl members.");
  }
}
