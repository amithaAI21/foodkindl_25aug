import { useState } from "react";
import { Flag } from "lucide-react";
import api from "../api";

const reasons = [
  ["unrelated", "Not related to food"],
  ["inappropriate", "Inappropriate content"],
  ["spam", "Spam or advertising"],
  ["harassment", "Harassment or abuse"],
  ["misleading", "Misleading content"],
  ["other", "Other reason"],
];

export default function ReportPostButton({
  postId,
  onReported,
  buttonClassName = "fk-action-button",
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("unrelated");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [reported, setReported] = useState(false);
  const [message, setMessage] = useState("");

  async function submitReport(event) {
    event.preventDefault();
    event.stopPropagation();
    if (loading || reported) return;
    setLoading(true);
    setMessage("");
    try {
      const response = await api.post(`/posts/${postId}/report/`, { reason, details });
      setReported(true);
      setOpen(false);
      setMessage(response.data?.detail || "Report submitted successfully.");
    } catch (error) {
      setMessage(error.response?.data?.detail || "Unable to report this post.");
      return;
    } finally {
      setLoading(false);
    }

    try {
      await onReported?.();
    } catch {
      // Reporting has already succeeded; a later refresh failure must not
      // incorrectly appear as a failed submission.
    }
  }

  return (
    <div
      className="fk-report-container"
      style={{ marginTop: 8, display: "grid", gap: 8 }}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className={buttonClassName}
        aria-expanded={open}
        disabled={reported}
        onClick={() => setOpen((current) => !current)}
      >
        <Flag size={18} />
        {reported ? "Reported" : "Report"}
      </button>

      {open && (
        <form
          onSubmit={submitReport}
          aria-label="Report this post"
          style={{
            display: "grid", gap: 10, padding: 12,
            border: "1px solid #a9a9a966", borderRadius: 10,
            width: "100%", maxWidth: 420, boxSizing: "border-box",
          }}
        >
          <label style={{ display: "grid", gap: 4 }}>
            Reason
            <select
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={loading}
              style={{ width: "100%", padding: 8 }}
            >
              {reasons.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label style={{ display: "grid", gap: 4 }}>
            Additional details (optional)
            <textarea
              value={details}
              maxLength={500}
              rows={3}
              disabled={loading}
              style={{ width: "100%", boxSizing: "border-box", padding: 8 }}
              onChange={(event) => setDetails(event.target.value)}
            />
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button type="submit" className={buttonClassName} disabled={loading}>
              {loading ? "Submitting..." : "Submit report"}
            </button>
            <button type="button" className={buttonClassName} disabled={loading}
              onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {message && <small role="status">{message}</small>}
    </div>
  );
}
