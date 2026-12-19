import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDaysIcon,
  MagnifyingGlassIcon,
  ChatBubbleLeftRightIcon,
  StarIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../../context/AuthContext";
import { useVerificationStatus } from "../../hooks/useVerificationStatus";
import LockedState from "../../components/ui/dashboard/LockedState";
import CancelDialog from "../../components/ui/dashboard/CancelDialog";
import ChatPanel from "../../components/ui/dashboard/ChatPanel";
import bookings from "../../api/bookings";

const TABS = [
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "completed", label: "Completed" },
  { key: "declined", label: "Declined" },
  { key: "cancelled", label: "Cancelled" },
];

const STATUS_BADGE = {
  pending: "bg-amber-100 text-amber-700",
  accepted: "bg-emerald-100 text-emerald-700",
  completed: "bg-blue-100 text-blue-700",
  declined: "bg-gray-100 text-gray-600",
  cancelled: "bg-red-100 text-red-700",
};

const STATUS_LABEL = {
  pending: "Pending",
  accepted: "Accepted",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
};

/* ---------- Review / Report Dialog ---------- */
function ReviewDialog({ open, onClose, onSubmit, isReport = false }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmit({
        rating: isReport ? 1 : rating,
        comment,
        type: isReport ? "report" : "review",
      });
      onClose();
    } catch (error) {
      alert(error.message || "Failed to submit");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>

        <h2 className="mb-2 text-xl font-bold text-navy">
          {isReport ? "Report an Issue" : "Leave Feedback"}
        </h2>
        <p className="mb-4 text-sm text-gray-500">
          {isReport
            ? "Tell us what went wrong. Our admin team will review this."
            : "How was your experience with this worker?"}
        </p>

        <form onSubmit={handleSubmit}>
          {!isReport && (
            <div className="mb-4 flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  className={`p-1 transition ${
                    rating >= star ? "text-amber-400" : "text-gray-300"
                  }`}
                >
                  <StarIcon className="h-8 w-8" />
                </button>
              ))}
            </div>
          )}

          <textarea
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={
              isReport
                ? "Please describe the issue..."
                : "Share a few words about their service..."
            }
            rows={3}
            className="mb-4 w-full resize-none rounded-xl border border-gray-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-300 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !comment.trim()}
              className={`flex-1 rounded-xl py-2.5 text-sm font-bold text-white transition disabled:opacity-50 ${
                isReport
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-primary hover:bg-primary-hover"
              }`}
            >
              {busy
                ? "Submitting..."
                : isReport
                ? "Submit Report"
                : "Submit Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------- Main Component ---------- */
export default function RequestBookings() {
  const { user } = useAuth();
  const { isVerified } = useVerificationStatus();
  const navigate = useNavigate();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [tab, setTab] = useState("pending");

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [chatId, setChatId] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [isReporting, setIsReporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    bookings
      .list()
      .then((data) => {
        if (!cancelled) {
          setRows(Array.isArray(data) ? data : data?.data ?? []);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setLoadError(e.message || "Couldn't load bookings");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(
    () => ({
      pending: rows.filter((r) => r.status === "pending").length,
      accepted: rows.filter((r) => r.status === "accepted").length,
      completed: rows.filter((r) => r.status === "completed").length,
      declined: rows.filter((r) => r.status === "declined").length,
      cancelled: rows.filter((r) => r.status === "cancelled").length,
    }),
    [rows]
  );

  const visible = useMemo(
    () => rows.filter((r) => r.status === tab),
    [rows, tab]
  );

  if (!isVerified) {
    return (
      <main className="w-full space-y-6 pb-10">
        <header>
          <h1 className="text-2xl font-bold text-navy">My hiring requests</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track requests you've sent and work you've booked.
          </p>
        </header>
        <LockedState
          icon={CalendarDaysIcon}
          title="Bookings are locked"
          text="To ensure safety and trust, only verified users can request services. Please complete your Level 2 verification."
        />
      </main>
    );
  }

  async function confirmCancel({ reason, note }) {
    setCancelling(true);
    try {
      await bookings.cancel(cancelTarget, { reason, note });
      setRows((rs) =>
        rs.map((r) =>
          r.id === cancelTarget
            ? { ...r, status: "cancelled", cancel_reason: reason }
            : r
        )
      );
      setCancelTarget(null);
    } catch (e) {
      alert(e.message || "Cancel failed");
    } finally {
      setCancelling(false);
    }
  }

  async function submitReview(data) {
    await bookings.review(reviewTarget, data);
    alert(isReporting ? "Report submitted to admin." : "Review submitted. Thank you!");
  }

  const formatSchedule = (iso) => {
    if (!iso) return "TBD";
    return new Date(iso).toLocaleString("en-PH", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <main className="w-full space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">My hiring requests</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track requests you've sent and work you've booked.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/client/search")}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-primary-hover"
        >
          <MagnifyingGlassIcon className="h-5 w-5" />
          Find a Worker
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full border px-4 py-1.5 text-sm font-bold transition ${
              tab === t.key
                ? "border-primary bg-primary text-white"
                : "border-gray-300 bg-white text-gray-600 hover:border-gray-400"
            }`}
          >
            {t.label} ({counts[t.key]})
          </button>
        ))}
      </div>

      {/* Error */}
      {loadError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {loadError}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-sm text-gray-500">
          Loading bookings…
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <CalendarDaysIcon className="mx-auto mb-3 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-bold text-navy">No {tab} requests</h3>
          <p className="mt-1 text-sm text-gray-500">
            You don't have any {tab} hiring requests right now.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((b) => (
            <article
              key={b.id}
              className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              {/* Left info */}
              <div className="min-w-0">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-navy">
                    {b.title ?? b.service?.name ?? "Service request"}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      STATUS_BADGE[b.status] ?? STATUS_BADGE.pending
                    }`}
                  >
                    {STATUS_LABEL[b.status] ?? b.status}
                  </span>
                </div>

                <p className="text-xs text-gray-600">
                  {b.jobseeker?.name ?? "Worker"}
                  <span className="mx-1.5 text-gray-300">·</span>
                  {formatSchedule(b.scheduled_at)}
                  <span className="mx-1.5 text-gray-300">·</span>
                  {b.agreed_rate
                    ? `₱${Number(b.agreed_rate).toLocaleString("en-PH")}`
                    : "Rate TBD"}
                </p>

                {b.status === "cancelled" && b.cancel_reason && (
                  <p className="mt-1 text-xs text-red-600">
                    Reason: {b.cancel_reason}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {(b.status === "pending" || b.status === "accepted") && (
                  <button
                    type="button"
                    onClick={() => setCancelTarget(b.id)}
                    className="rounded-lg border border-red-200 px-4 py-1.5 text-xs font-bold text-red-500 transition hover:bg-red-50"
                  >
                    Cancel
                  </button>
                )}

                {["accepted", "in_progress", "completed"].includes(b.status) && (
                  <button
                    type="button"
                    onClick={() => setChatId(b.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-4 py-1.5 text-xs font-bold text-emerald-600 transition hover:bg-emerald-50"
                  >
                    <ChatBubbleLeftRightIcon className="h-4 w-4" />
                    Message
                  </button>
                )}

                {b.status === "completed" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewTarget(b.id);
                        setIsReporting(false);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-bold text-amber-600 transition hover:bg-amber-100"
                    >
                      <StarIcon className="h-4 w-4" />
                      Review
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewTarget(b.id);
                        setIsReporting(true);
                      }}
                      className="rounded-lg border border-gray-200 px-4 py-1.5 text-xs font-bold text-gray-500 transition hover:bg-gray-50"
                    >
                      Report
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Dialogs */}
      <CancelDialog
        open={!!cancelTarget}
        role="client"
        busy={cancelling}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
      />

      <ReviewDialog
        open={!!reviewTarget}
        isReport={isReporting}
        onClose={() => setReviewTarget(null)}
        onSubmit={submitReview}
      />

      {chatId && (
        <ChatPanel
          requestId={chatId}
          currentUserId={user?.id}
          onClose={() => setChatId(null)}
        />
      )}
    </main>
  );
}