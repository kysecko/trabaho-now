import {
  CalendarDaysIcon,
  CheckCircleIcon,
  ChatBubbleLeftRightIcon,
  ClockIcon,
  EyeIcon,
  ExclamationTriangleIcon,
  MapPinIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import PhotoGrid from "./PhotoGrid";

const STATUS_PILL = {
  pending: { label: "Pending", cls: "bg-amber-100 text-amber-700" },
  accepted: { label: "Accepted", cls: "bg-green-100 text-green-700" },
  completed: { label: "Completed", cls: "bg-blue-100 text-blue-700" },
  declined: { label: "Declined", cls: "bg-gray-100 text-gray-600" },
  cancelled: { label: "Cancelled", cls: "bg-red-100 text-red-700" },
};

const peso = (n) => `₱${Number(n || 0).toLocaleString("en-PH")}`;

const timeAgo = (mins) => {
  if (!mins) return "just now";
  if (mins < 60) return `${Math.max(1, mins)} min ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)} hr ago`;
  const d = Math.floor(mins / 1440);
  return `${d} day${d === 1 ? "" : "s"} ago`;
};

const initials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "?";

const fmtDate = (key) => {
  if (!key) return "";
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};

const grayBtn =
  "inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-200 px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-slate-300 lg:flex-none";

export default function RequestCard({
  request: r,
  busy = false,
  onViewProfile,
  onViewDetails,
  onCheckAccept,
  onDecline,
  onCancel,
  onMessage,
  onComplete,
  onOpenPhoto,
}) {
  const pill = STATUS_PILL[r.status] ?? STATUS_PILL.pending;
  const pending = r.status === "pending";
  const urgent = r.severity === "emergency";

  return (
    <article
      className={`rounded-2xl border border-gray-200 bg-white p-5 shadow-sm ${pending && urgent ? "border-l-4 border-l-red-500" : ""
        }`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        {/* ---------- Left: request info ---------- */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-200 font-bold text-red-600">
              {initials(r.client)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-bold text-navy">{r.client}</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${pill.cls}`}
                >
                  {pill.label}
                </span>
                {urgent && (
                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                    Urgent
                  </span>
                )}
              </div>
              <p className="text-xs text-muted">
                Received {timeAgo(r.receivedMinsAgo ?? 0)}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-gray-600">
            <span className="font-semibold text-red-600">{r.job}</span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDaysIcon className="h-4 w-4 text-muted" /> {fmtDate(r.date)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="h-4 w-4 text-muted" /> {r.time}
            </span>
            {r.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPinIcon className="h-4 w-4 text-muted" /> {r.location}
              </span>
            )}
            {r.budget > 0 && (
              <span className="font-semibold text-navy">{peso(r.budget)}</span>
            )}
          </div>

          <div className="mt-3 rounded-lg bg-slate-100 px-4 py-2.5 text-sm">
            {r.message ? (
              <p className="text-gray-600">“{r.message}”</p>
            ) : (
              <p className="text-muted">The client didn't leave a message.</p>
            )}
          </div>

          {r.photos?.length > 0 && (
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-semibold text-muted">
                Photos from the client ({r.photos.length})
              </p>
              <PhotoGrid
                photos={r.photos}
                max={4}
                onOpen={(i) => onOpenPhoto?.(r.photos, i)}
              />
            </div>
          )}

          {pending && r.conflict && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{r.conflict}</p>
            </div>
          )}

          {r.status === "declined" && (
            <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-gray-500">
              <XCircleIcon className="h-5 w-5" />
              Declined{r.reason ? ` · ${r.reason}` : ""}
            </p>
          )}
          {r.status === "cancelled" && (
            <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-red-700">
              <XCircleIcon className="h-5 w-5" />
              Cancelled{r.cancel_reason ? ` · ${r.cancel_reason}` : ""}
            </p>
          )}
        </div>

        {/* ---------- Right: actions ---------- */}
        <div className="flex shrink-0 flex-wrap gap-2 lg:w-48 lg:flex-col">
          {/* Always available */}
          <button
            type="button"
            onClick={() => onViewProfile?.(r)}
            className={grayBtn}
          >
            <EyeIcon className="h-4 w-4" /> View Profile
          </button>

          {/* Pending */}
          {pending && (
            <>
              <button
                type="button"
                onClick={() => onDecline?.(r)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 lg:flex-none"
              >
                <XCircleIcon className="h-4 w-4" /> Decline
              </button>
              <button
                type="button"
                onClick={() => onCheckAccept?.(r)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 lg:flex-none"
              >
                <CheckCircleIcon className="h-4 w-4" /> Check &amp; accept
              </button>
            </>
          )}

          {/* Accepted — shape matches View Profile */}
          {r.status === "accepted" && (
            <>
              <button
                type="button"
                onClick={() => onMessage?.(r)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600 lg:flex-none"
              >
                <ChatBubbleLeftRightIcon className="h-4 w-4" />
                Message
              </button>

              <button
                type="button"
                onClick={() => onCancel?.(r)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 lg:flex-none"
              >
                Cancel Booking
              </button>

              <button
                type="button"
                onClick={() => onComplete?.(r)}
                disabled={busy}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60 lg:flex-none"
              >
                <CheckCircleIcon className="h-4 w-4" />
                Mark as Completed
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}