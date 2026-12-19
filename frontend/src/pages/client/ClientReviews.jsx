import React, { useMemo, useState } from "react";
import {
  MagnifyingGlassIcon,
  PencilSquareIcon,
  TrashIcon,
  ChatBubbleBottomCenterTextIcon,
  LockClosedIcon,
  DocumentTextIcon,
  ChartBarIcon,
  CalendarDaysIcon,
} from "@heroicons/react/24/outline";
import { StarIcon as StarSolid } from "@heroicons/react/24/solid";
import { useAuth } from "../../context/AuthContext";

/* ---------- Mock data (replace with API later) ---------- */
const MOCK_GIVEN = [
  {
    id: 1,
    name: "Ana Dizon",
    service: "Garden Maintenance",
    rating: 5,
    comment:
      "Our garden has never looked better. Ana trimmed everything carefully, hauled away the clippings, and gave me tips on keeping the plants healthy. Great attention to detail.",
    date: "Dec 1, 2026 · 9:05 AM",
    ago: "3 days ago",
    avatar: null,
  },
  {
    id: 2,
    name: "Miguel Cruz",
    service: "Plumbing Repair",
    rating: 3,
    comment:
      "The leak was fixed, but he needed a second visit to finish the job. Polite and honest about the cost, though scheduling could be better.",
    date: "Nov 27, 2026 · 5:40 PM",
    ago: "7 days ago",
    avatar: null,
  },
  {
    id: 3,
    name: "Liza Ramos",
    service: "Laundry Service",
    rating: 5,
    comment:
      "Clothes came back neatly folded and fresh. Communication was clear the whole time and she even sent a photo update. Highly recommended for regular laundry help.",
    date: "Nov 25, 2026 · 2:15 PM",
    ago: "9 days ago",
    avatar: null,
  },
];

const MOCK_RECEIVED = [
  {
    id: 4,
    name: "Dennis Lim",
    service: "House Cleaning",
    rating: 3,
    comment:
      "The job was larger than the request described, so it took longer than planned. The client was polite and adjusted the payment once we talked about it.",
    date: "Dec 3, 2026 · 10:00 AM",
    ago: "Yesterday",
    avatar: null,
  },
  {
    id: 5,
    name: "Carla Santos",
    service: "Garden Maintenance",
    rating: 5,
    comment:
      "Pleasant to work with, paid promptly, and gave helpful feedback after the job.",
    date: "Dec 2, 2026 · 4:10 PM",
    ago: "2 days ago",
    avatar: null,
  },
  {
    id: 6,
    name: "Paolo Reyes",
    service: "Plumbing Repair",
    rating: 4,
    comment:
      "Good experience overall. The job details were accurate and the client was available to answer questions on site. The only issue was that access to the water valve took a few minutes to sort out.",
    date: "Nov 28, 2026 · 9:45 AM",
    ago: "6 days ago",
    avatar: null,
  },
];

/* ---------- Helpers ---------- */
const initials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "?";

function Stars({ value, size = "h-4 w-4" }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <StarSolid
          key={i}
          className={`${size} ${
            i < Math.round(value) ? "text-amber-400" : "text-gray-200"
          }`}
        />
      ))}
    </span>
  );
}

function RatingBar({ label, count, total }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-12 shrink-0 text-gray-500">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-amber-400 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-4 text-right font-medium text-gray-600">{count}</span>
    </div>
  );
}

function StatCard({ icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-gray-500">
        {icon}
        {label}
      </div>
      <p className="text-2xl font-bold text-navy">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
    </div>
  );
}

/* ---------- Main Component ---------- */
export default function ClientReviews() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("given"); // "given" | "received"
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [sort, setSort] = useState("newest");

  const isVerified =
    user?.verification_status === "approved" || user?.is_verified === true;

  const reviews = activeTab === "given" ? MOCK_GIVEN : MOCK_RECEIVED;

  const stats = useMemo(() => {
    const total = reviews.length;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const avg = total ? (sum / total).toFixed(1) : "0.0";
    const breakdown = [5, 4, 3, 2, 1].map(
      (star) => reviews.filter((r) => r.rating === star).length
    );
    return { total, avg, breakdown };
  }, [reviews]);

  const filtered = useMemo(() => {
    let list = [...reviews];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.service.toLowerCase().includes(q) ||
          r.comment.toLowerCase().includes(q)
      );
    }

    if (ratingFilter !== "all") {
      list = list.filter((r) => r.rating === Number(ratingFilter));
    }

    if (sort === "newest") {
      // already in newest-first order in mock
    } else if (sort === "highest") {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sort === "lowest") {
      list.sort((a, b) => a.rating - b.rating);
    }

    return list;
  }, [reviews, search, ratingFilter, sort]);

  /* ---------- Locked state ---------- */
  if (!isVerified) {
    return (
      <main className="w-full space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy">Reviews</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage the feedback you give and receive.
          </p>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-white p-6 opacity-70 shadow-sm">
          <div className="mb-3 flex gap-1 text-amber-400">
            {[...Array(5)].map((_, i) => (
              <StarSolid key={i} className="h-5 w-5" />
            ))}
          </div>
          <p className="text-lg italic text-gray-600">
            "Excellent service! Very professional and arrived on time. Highly
            recommended!"
          </p>
          <p className="mt-4 text-sm font-bold text-gray-800">
            — Maria S. (Verified Client)
          </p>
          <div className="absolute inset-0 flex items-end justify-center bg-linear-to-t from-white via-white/90 to-transparent pb-6">
            <span className="flex items-center gap-2 text-sm font-bold text-gray-500">
              <LockClosedIcon className="h-4 w-4" />
              Get verified and hire first to see reviews
            </span>
          </div>
        </div>

        <VerificationLock
          title="Reviews & Reputation"
          Icon={ChatBubbleBottomCenterTextIcon}
          description="Unverified accounts cannot leave or receive reviews. Complete your verification to build trust with the community."
        />
      </main>
    );
  }

  /* ---------- Verified state ---------- */
  return (
    <main className="w-full space-y-6 pb-10">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-navy">
          {activeTab === "given" ? "Reviews Given" : "Reviews Received"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {activeTab === "given"
            ? "Feedback you've shared with jobseekers after completed jobs."
            : "What jobseekers have said about working with you."}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setActiveTab("given")}
          className={`-mb-px flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition ${
            activeTab === "given"
              ? "border-primary text-primary"
              : "border-transparent text-gray-500 hover:text-navy"
          }`}
        >
          Reviews Given
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              activeTab === "given"
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {MOCK_GIVEN.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("received")}
          className={`-mb-px flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition ${
            activeTab === "received"
              ? "border-primary text-primary"
              : "border-transparent text-gray-500 hover:text-navy"
          }`}
        >
          Reviews Received
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              activeTab === "received"
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {MOCK_RECEIVED.length}
          </span>
        </button>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={<DocumentTextIcon className="h-4 w-4 text-primary" />}
          label={
            activeTab === "given"
              ? "Total reviews given"
              : "Total reviews received"
          }
          value={stats.total}
          sub={
            activeTab === "given"
              ? "Across all completed jobs"
              : "From jobseekers you hired"
          }
        />
        <StatCard
          icon={<StarSolid className="h-4 w-4 text-amber-400" />}
          label="Average rating"
          value={`${stats.avg} / 5`}
          sub={
            activeTab === "given"
              ? "Average of the ratings you gave"
              : "Average of the ratings you received"
          }
        />
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-gray-500">
            <ChartBarIcon className="h-4 w-4 text-primary" />
            Rating breakdown
          </div>
          <div className="space-y-1.5">
            {[5, 4, 3, 2, 1].map((star, i) => (
              <RatingBar
                key={star}
                label={`${star} star`}
                count={stats.breakdown[i]}
                total={stats.total}
              />
            ))}
          </div>
        </div>
      </div>

      {/* List header + filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-bold text-navy">
          {activeTab === "given" ? "Reviews you gave" : "Reviews you received"}{" "}
          ({filtered.length})
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, service or keyword"
              className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none sm:w-64"
            />
          </div>

          {/* Rating filter */}
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
          >
            <option value="all">All ratings</option>
            <option value="5">5 stars</option>
            <option value="4">4 stars</option>
            <option value="3">3 stars</option>
            <option value="2">2 stars</option>
            <option value="1">1 star</option>
          </select>

          {/* Sort */}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
          >
            <option value="newest">Newest first</option>
            <option value="highest">Highest rating</option>
            <option value="lowest">Lowest rating</option>
          </select>
        </div>
      </div>

      {/* Review cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <p className="font-semibold text-navy">No reviews found</p>
            <p className="mt-1 text-sm text-gray-500">
              Try changing the search or filters.
            </p>
          </div>
        ) : (
          filtered.map((r) => (
            <article
              key={r.id}
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex items-start gap-3 sm:gap-4">
                {/* Avatar */}
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-100 text-sm font-bold text-primary">
                  {r.avatar ? (
                    <img
                      src={r.avatar}
                      alt={r.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials(r.name)
                  )}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-navy">{r.name}</h3>
                      <p className="text-xs text-gray-500">{r.service}</p>
                    </div>

                    {/* Actions (only on Given) */}
                    {activeTab === "given" && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-navy"
                          title="Edit review"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                          title="Delete review"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Stars + score */}
                  <div className="mt-1.5 flex items-center gap-2">
                    <Stars value={r.rating} />
                    <span className="text-sm font-semibold text-navy">
                      {r.rating.toFixed(1)}
                    </span>
                  </div>

                  {/* Comment */}
                  <p className="mt-2 text-sm leading-relaxed text-gray-700">
                    {r.comment.length > 160 ? (
                      <>
                        {r.comment.slice(0, 160)}…{" "}
                        <button
                          type="button"
                          className="font-semibold text-primary hover:underline"
                        >
                          Read more
                        </button>
                      </>
                    ) : (
                      r.comment
                    )}
                  </p>

                  {/* Footer meta */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDaysIcon className="h-3.5 w-3.5" />
                      {r.date} ({r.ago})
                    </span>
                    {activeTab === "given" && (
                      <button
                        type="button"
                        className="font-semibold text-primary hover:underline"
                      >
                        View hiring request
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </main>
  );
}