import { useEffect, useState } from "react";
import { CheckBadgeIcon, StarIcon, XMarkIcon } from "@heroicons/react/24/solid";
import bookings from "../../../api/bookings";

const initials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "?";

const memberSince = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-PH", { month: "long", year: "numeric" })
    : null;

const ago = (iso) => {
  if (!iso) return "";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days < 1) return "today";
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  return months < 12
    ? `${months} month${months === 1 ? "" : "s"} ago`
    : `${Math.floor(months / 12)} yr ago`;
};

function Stars({ value }) {
  return (
    <span className="flex">
      {Array.from({ length: 5 }).map((_, i) => (
        <StarIcon
          key={i}
          className={`h-3.5 w-3.5 ${
            i < Math.round(value) ? "text-amber-400" : "text-gray-200"
          }`}
        />
      ))}
    </span>
  );
}

function Bar({ label, percent, color }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="font-medium text-gray-600">{label}</span>
        <span className="font-semibold text-navy">
          {percent == null ? "No history yet" : `${percent}%`}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-gray-100">
        <div
          className={`h-1.5 rounded-full ${color}`}
          style={{ width: `${percent ?? 0}%` }}
        />
      </div>
    </div>
  );
}

export default function ClientProfileModal({
  request,
  busy = false,
  escapeEnabled = true,
  onClose,
  onAccept,
  onDecline,
  onReport,
}) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAllReviews, setShowAllReviews] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);

    const fetchProfile = bookings.clientProfile
      ? bookings.clientProfile(request.id)
      : Promise.reject(new Error("clientProfile method is missing from bookings API"));

    fetchProfile
      .then((res) => {
        if (!ignore) setProfile(res?.data ?? null);
      })
      .catch((e) => {
        if (!ignore) setError(e.message || "Couldn't load this client's profile.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [request.id]);

  // Close on Escape
  useEffect(() => {
    if (!escapeEnabled) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [escapeEnabled, onClose]);

  const pending = request.status === "pending";
  const name = profile?.name ?? request.client;
  const firstName = String(name).split(/\s+/)[0];
  const reviews = profile?.reviews ?? [];
  const shownReviews = showAllReviews ? reviews : reviews.slice(0, 2);

  const since = memberSince(profile?.member_since);
  const subtitleParts = [
    since && `Client since ${since}`,
    profile?.location,
  ].filter(Boolean);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Side Panel */}
      <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Client profile
            </p>
            <h2 className="text-lg font-bold text-navy">About this client</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {/* Identity */}
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-red-100 text-lg font-bold text-red-600">
              {initials(name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-lg font-bold text-navy">{name}</h3>
                {profile?.is_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold uppercase text-primary">
                    <CheckBadgeIcon className="h-3.5 w-3.5" />
                    Verified
                  </span>
                )}
              </div>
              {subtitleParts.length > 0 && (
                <p className="mt-0.5 text-xs text-muted">
                  {subtitleParts.join(" · ")}
                </p>
              )}
            </div>
          </div>

          {loading && (
            <p className="py-10 text-center text-sm text-muted">
              Loading client details…
            </p>
          )}

          {error && (
            <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}

          {profile && (
            <>
              {/* Stats */}
              <div className="mt-5 grid grid-cols-3 divide-x divide-gray-200 rounded-xl border border-gray-200 text-center">
                <div className="px-2 py-3">
                  <p className="text-lg font-bold text-navy">
                    {profile.average_rating != null
                      ? Number(profile.average_rating).toFixed(1)
                      : "—"}
                    {profile.average_rating != null && (
                      <StarIcon className="ml-1 inline h-4 w-4 -translate-y-px text-amber-400" />
                    )}
                  </p>
                  <p className="text-[11px] text-muted">Average client rating</p>
                </div>
                <div className="px-2 py-3">
                  <p className="text-lg font-bold text-navy">
                    {profile.reviews_count ?? 0}
                  </p>
                  <p className="text-[11px] text-muted">Reviews</p>
                </div>
                <div className="px-2 py-3">
                  <p className="text-lg font-bold text-navy">
                    {profile.completion_rate != null
                      ? `${profile.completion_rate}%`
                      : "—"}
                  </p>
                  <p className="text-[11px] text-muted">Completion rate</p>
                </div>
              </div>

              {/* About */}
              <h4 className="mt-6 text-sm font-bold text-navy">
                About {firstName}
              </h4>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                {profile.about || "This client hasn't added a description yet."}
              </p>

              {/* Reliability */}
              <h4 className="mt-6 text-sm font-bold text-navy">
                Client reliability
              </h4>
              <div className="mt-3 space-y-3">
                <Bar
                  label="Completion rate"
                  percent={profile.completion_rate}
                  color="bg-amber-400"
                />
                <Bar
                  label="Cancellation rate"
                  percent={profile.cancellation_rate}
                  color="bg-emerald-500"
                />
              </div>

              {profile.is_verified && (
                <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  ✓ Identity verified
                </p>
              )}

              {/* Reviews */}
              <div className="mt-6 flex items-center justify-between">
                <h4 className="text-sm font-bold text-navy">
                  Reviews from jobseekers
                </h4>
                {reviews.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setShowAllReviews((v) => !v)}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    {showAllReviews ? "Show fewer" : "See all reviews →"}
                  </button>
                )}
              </div>

              {reviews.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-gray-300 p-4 text-center text-sm text-muted">
                  No reviews from jobseekers yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {shownReviews.map((rv) => (
                    <li
                      key={rv.id}
                      className="rounded-xl border border-gray-200 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-navy">
                          {rv.reviewer_name}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-semibold text-navy">
                          <Stars value={rv.rating} />{" "}
                          {Number(rv.rating).toFixed(1)}
                        </span>
                      </div>
                      {rv.comment && (
                        <p className="mt-1 text-sm text-gray-600">
                          {rv.comment}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-gray-400">
                        {[rv.job, ago(rv.created_at)]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        {/* Footer actions */}
        <div className="border-t border-gray-100 bg-white px-5 py-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onReport(request)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-navy transition hover:bg-gray-50"
            >
              Report client
            </button>

            {pending ? (
              <>
                <button
                  type="button"
                  onClick={() => onDecline(request)}
                  disabled={busy}
                  className="rounded-lg border border-red-200 bg-white px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  Decline request
                </button>
                <button
                  type="button"
                  onClick={() => onAccept(request)}
                  disabled={busy}
                  className="rounded-lg bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {busy ? "Accepting..." : "Accept request"}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover sm:col-span-2"
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}