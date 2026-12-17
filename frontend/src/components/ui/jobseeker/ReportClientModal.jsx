import { useState } from "react";
import ModalShell from "./ModalShell";
import bookings from "../../../api/bookings";

const REASONS = [
  "Client is unresponsive / no-show",
  "Payment issues / refused to pay",
  "Inappropriate behavior / harassment",
  "Suspected scam or fake account",
  "Other issue",
];

export default function ReportClientModal({ request, onClose, onSubmitted }) {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const otherNeedsText = reason === "Other issue" && !description.trim();
  const canSubmit = !!reason && !otherNeedsText && !busy;

  const submit = async () => {
    try {
      setBusy(true);
      setError(null);
      await bookings.reportClient(request.id, { reason, description: description.trim() || null });
      onSubmitted?.("Report sent. Thank you for helping keep the community safe.");
      onClose();
    } catch (e) {
      const fieldMessages = e?.errors ? Object.values(e.errors).flat().join(" ") : "";
      setError(fieldMessages || e.message || "Couldn't send your report. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      onClose={onClose}
      z="z-[60]"
      title="Report Client"
      subtitle="Please let us know why you are reporting this client. Your report is anonymous and helps keep the community safe."
      footer={
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-50"
          >
            {busy ? "Sending..." : "Submit report"}
          </button>
        </div>
      }
    >
      <fieldset className="mt-3">
        <legend className="mb-2 text-sm font-bold text-navy">Reason for reporting</legend>
        <div className="space-y-2">
          {REASONS.map((r) => (
            <label
              key={r}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
                reason === r ? "border-primary bg-primary-soft text-navy" : "border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              <input
                type="radio"
                name="report-reason"
                value={r}
                checked={reason === r}
                onChange={() => setReason(r)}
                className="h-4 w-4 accent-[#ff4d00]"
              />
              {r}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4">
        <label htmlFor="report-description" className="mb-1.5 block text-sm font-bold text-navy">
          Description of the issue {reason === "Other issue" ? <span className="text-primary">*</span> : <span className="font-normal text-gray-400">(optional)</span>}
        </label>
        <textarea
          id="report-description"
          rows={3}
          maxLength={1000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Tell us what happened..."
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-navy placeholder:text-gray-400 focus:border-primary focus:outline-none"
        />
      </div>

      {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
    </ModalShell>
  );
}