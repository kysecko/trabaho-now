import { useEffect, useMemo, useRef, useState } from "react";
import { InboxIcon } from "@heroicons/react/24/outline";

import { useVerificationStatus } from "../../hooks/useVerificationStatus";
import { useAuth } from "../../context/AuthContext";
import bookings from "../../api/bookings";
import { normalizeRequest } from "../../lib/requests";

import LockedState from "../../components/ui/dashboard/LockedState";
import CancelDialog from "../../components/ui/dashboard/CancelDialog";
import ChatPanel from "../../components/ui/dashboard/ChatPanel";

import RequestCard from "../../components/ui/jobseeker/RequestCard";
import RequestDetailsModal from "../../components/ui/jobseeker/RequestDetailsModal";
import ClientProfileModal from "../../components/ui/jobseeker/ClientProfileModal";
import ReportClientModal from "../../components/ui/jobseeker/ReportClientModal";
import DeclineModal from "../../components/ui/jobseeker/DeclineModal";
import PhotoLightbox from "../../components/ui/jobseeker/PhotoLightbox";

/* ---------- Constants ---------- */
const TABS = [
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "completed", label: "Completed" },
  { key: "declined", label: "Declined" },
  { key: "cancelled", label: "Cancelled" },
];

const SORTS = [
  { key: "urgent", label: "Urgent first" },
  { key: "soonest", label: "Soonest date" },
  { key: "budget", label: "Highest budget" },
];

const SORT_FNS = {
  urgent: (a, b) =>
    (a.severity === "emergency" ? 0 : 1) - (b.severity === "emergency" ? 0 : 1) ||
    a.date.localeCompare(b.date),
  soonest: (a, b) => a.date.localeCompare(b.date),
  budget: (a, b) => b.budget - a.budget,
};

const EMPTY = {
  pending: ["You're all caught up", "New requests from clients will show up here."],
  accepted: ["No accepted jobs yet", "Jobs you accept will be listed here."],
  completed: ["No completed jobs yet", "Jobs you mark as completed will show up here."],
  declined: ["No declined requests", "Requests you decline will be listed here."],
  cancelled: ["No cancelled jobs", "Jobs you cancel will be listed here."],
};

/* ---------- Main Component ---------- */
export default function BookingRequests({ initialRequests = null }) {
  const { isVerified } = useVerificationStatus();
  const { user } = useAuth();

  const [requests, setRequests] = useState(() =>
    initialRequests?.map(normalizeRequest) ?? []
  );
  const [loading, setLoading] = useState(!initialRequests);
  const [loadError, setLoadError] = useState(null);

  const [tab, setTab] = useState("pending");
  const [sort, setSort] = useState("urgent");

  const [detailsFor, setDetailsFor] = useState(null);
  const [profileFor, setProfileFor] = useState(null);
  const [reportingFor, setReportingFor] = useState(null);
  const [declining, setDeclining] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [chatId, setChatId] = useState(null);

  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  /* ---------- Load data ---------- */
  useEffect(() => {
    if (initialRequests) return;

    let cancelled = false;
    bookings
      .list()
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : data?.data ?? [];
        setRequests(list.map(normalizeRequest));
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setLoadError(e.message || "Couldn't load requests");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialRequests]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  /* ---------- Derived ---------- */
  const counts = useMemo(
    () => ({
      pending: requests.filter((r) => r.status === "pending").length,
      accepted: requests.filter((r) => r.status === "accepted").length,
      completed: requests.filter((r) => r.status === "completed").length,
      declined: requests.filter((r) => r.status === "declined").length,
      cancelled: requests.filter((r) => r.status === "cancelled").length,
    }),
    [requests]
  );

  const visible = useMemo(
    () => requests.filter((r) => r.status === tab).sort(SORT_FNS[sort]),
    [requests, tab, sort]
  );

  if (!isVerified) {
    return (
      <LockedState
        icon={InboxIcon}
        title="Requests are locked"
        text="Verify your identity to receive and accept booking requests from clients."
      />
    );
  }

  /* ---------- Helpers ---------- */
  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 6000);
  };

  const setStatus = (id, status, extra = {}) =>
    setRequests((rs) =>
      rs.map((r) => (r.id === id ? { ...r, status, ...extra } : r))
    );

  const openPhoto = (photos, index) => setLightbox({ photos, index });

  /* ---------- Actions ---------- */
  async function accept(r) {
    try {
      setBusy(true);
      await bookings.accept(r.id);
      setStatus(r.id, "accepted");
      setProfileFor(null);
      showToast(`Accepted ${r.client}'s request.`);
    } catch (e) {
      showToast(e.message || "Could not accept");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDecline(r, { reason, note }) {
    try {
      setBusy(true);
      await bookings.decline(r.id, { reason, note: note || null });
      setStatus(r.id, "declined", {
        reason: note ? `${reason} – ${note}` : reason,
      });
      setDeclining(null);
      showToast("Request declined.");
    } catch (e) {
      showToast(e.message || "Could not decline");
    } finally {
      setBusy(false);
    }
  }

  async function confirmCancel({ reason, note }) {
    setBusy(true);
    try {
      await bookings.cancel(cancelling.id, { reason, note });
      setStatus(cancelling.id, "cancelled", { cancel_reason: reason });
      setCancelling(null);
      showToast("Job cancelled.");
    } catch (e) {
      showToast(e.message || "Could not cancel");
    } finally {
      setBusy(false);
    }
  }

  async function markCompleted(r) {
    try {
      setBusy(true);
      await bookings.complete(r.id);
      setStatus(r.id, "completed");
      showToast("Job marked as completed.");
      // Optional: switch to Completed tab so the user sees it move
      setTab("completed");
    } catch (e) {
      showToast(e.message || "Could not mark as completed");
    } finally {
      setBusy(false);
    }
  }

  const empty = EMPTY[tab];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">Booking Requests</h1>
          <p className="mt-1 text-sm text-muted">
            Review job requests from clients and respond.
          </p>
        </div>

        <div>
          <label
            htmlFor="req-sort"
            className="mb-1 block text-xs font-semibold text-muted"
          >
            Sort by
          </label>
          <select
            id="req-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
          >
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-bold transition ${
              tab === t.key
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-navy"
            }`}
          >
            {t.label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                t.key === "pending" && counts.pending > 0
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {counts[t.key]}
            </span>
          </button>
        ))}
      </div>

      {loadError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-muted">
          Loading…
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <InboxIcon className="mx-auto h-12 w-12 text-gray-300" />
          <p className="mt-3 font-bold text-navy">{empty[0]}</p>
          <p className="mt-1 text-sm text-muted">{empty[1]}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              busy={busy}
              onViewProfile={setProfileFor}
              onViewDetails={setDetailsFor}
              onCheckAccept={setProfileFor}
              onDecline={setDeclining}
              onCancel={setCancelling}
              onMessage={(row) => setChatId(row.id)}
              onComplete={markCompleted}
              onOpenPhoto={openPhoto}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {detailsFor && (
        <RequestDetailsModal
          request={detailsFor}
          onClose={() => setDetailsFor(null)}
          onOpenPhoto={openPhoto}
        />
      )}

      {profileFor && (
        <ClientProfileModal
          request={profileFor}
          busy={busy}
          escapeEnabled={!reportingFor}
          onClose={() => setProfileFor(null)}
          onAccept={accept}
          onDecline={(r) => {
            setProfileFor(null);
            setDeclining(r);
          }}
          onReport={setReportingFor}
        />
      )}

      {reportingFor && (
        <ReportClientModal
          request={reportingFor}
          onClose={() => setReportingFor(null)}
          onSubmitted={showToast}
        />
      )}

      {declining && (
        <DeclineModal
          request={declining}
          busy={busy}
          onClose={() => setDeclining(null)}
          onConfirm={confirmDecline}
        />
      )}

      <CancelDialog
        open={!!cancelling}
        role="jobseeker"
        busy={busy}
        onClose={() => setCancelling(null)}
        onConfirm={confirmCancel}
      />

      {chatId && (
        <ChatPanel
          requestId={chatId}
          currentUserId={user?.id}
          onClose={() => setChatId(null)}
        />
      )}

      {lightbox && (
        <PhotoLightbox
          photos={lightbox.photos}
          startIndex={lightbox.index}
          onClose={() => setLightbox(null)}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-90 flex max-w-[92vw] -translate-x-1/2 items-center gap-4 rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white shadow-lg"
        >
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}