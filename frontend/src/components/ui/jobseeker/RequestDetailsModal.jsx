import ModalShell from "./ModalShell";
import PhotoPreview from "./PhotoPreview";

const peso = (n) => `₱${Number(n || 0).toLocaleString("en-PH")}`;

const fmtDate = (key) => {
  if (!key) return "";
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" });
};

function Row({ label, children }) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 text-sm">
      <dt className="text-gray-500">{label}:</dt>
      <dd className="font-semibold text-navy">{children}</dd>
    </div>
  );
}

export default function RequestDetailsModal({ request: r, onClose, onOpenPhoto }) {
  return (
    <ModalShell
      onClose={onClose}
      maxWidth="max-w-lg"
      title="Request Details"
      subtitle="Review the job information before accepting."
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-primary px-8 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover"
          >
            Close
          </button>
        </div>
      }
    >
      <dl className="mt-2 space-y-2.5 rounded-lg border border-gray-200 p-4">
        <Row label="Client">{r.client}</Row>
        <Row label="Service">{r.serviceName}</Row>
        <Row label="Job">{r.job !== r.serviceName ? r.job : null}</Row>
        <Row label="Date">{fmtDate(r.date)}</Row>
        <Row label="Time">{r.timeLong}</Row>
        <Row label="Location">{r.location}</Row>
        <Row label="Address">{r.address}</Row>
        <Row label="Quantity">
          {r.quantity}
          {r.subcategories.length > 0 && ` · ${r.subcategories.join(", ")}`}
        </Row>
        <Row label="Payment">{r.paymentMethod}</Row>
        <Row label="Estimate">{r.budget > 0 ? peso(r.budget) : null}</Row>
        {/* Contact number is only shared once the job is accepted */}
        <Row label="Contact">{r.status === "accepted" ? r.contactNumber : null}</Row>
      </dl>

      <div className="mt-4 border-l-4 border-primary bg-slate-50 px-4 py-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Client note</p>
        <p className="mt-1 text-sm text-gray-700">{r.message || "The client didn't leave a message."}</p>
      </div>

      {r.instructions && (
        <div className="mt-3 border-l-4 border-amber-400 bg-amber-50 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Access / special instructions</p>
          <p className="mt-1 text-sm text-gray-700">{r.instructions}</p>
        </div>
      )}

      {r.photos.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
            Photos from the client ({r.photos.length})
          </p>
          <PhotoPreview photos={r.photos} onOpen={(i) => onOpenPhoto(r.photos, i)} />
        </div>
      )}
    </ModalShell>
  );
}