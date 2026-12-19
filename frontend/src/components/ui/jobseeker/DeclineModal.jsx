import { useState } from "react";
import ModalShell from "./ModalShell";

const DECLINE_REASONS = [
  "Not available that day",
  "Outside my service area",
  "Not a job I do",
  "Budget is too low",
  "Other",
];

export default function DeclineModal({ request, busy = false, onClose, onConfirm }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");

  const canSubmit = !busy && (reason || note.trim());

  return (
    <ModalShell
      onClose={onClose}
      title="Decline this request?"
      subtitle={`${request.client} will be told you can't take "${request.job}". A reason helps them find someone else faster.`}
      footer={
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            Keep request
          </button>
          <button
            type="button"
            onClick={() => onConfirm(request, { reason: reason || "Other", note: note.trim() })}
            disabled={!canSubmit}
            className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-50"
          >
            {busy ? "Declining..." : "Decline request"}
          </button>
        </div>
      }
    >
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Reason">
        {DECLINE_REASONS.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={reason === r}
            onClick={() => setReason(reason === r ? "" : r)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              reason === r
                ? "border-primary bg-primary-soft text-primary"
                : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <textarea
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={500}
        placeholder="Write your reason"
        className="mt-4 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-navy placeholder:text-gray-400 focus:border-primary focus:outline-none"
      />
    </ModalShell>
  );
}