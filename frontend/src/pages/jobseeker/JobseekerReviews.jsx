import React, { useMemo, useState } from "react";
import {
  StarIcon,
  LockClosedIcon,
  InboxIcon,
  DocumentTextIcon,
  ChartBarIcon,
  MagnifyingGlassIcon,
  CalendarDaysIcon,
} from "@heroicons/react/24/outline";

import { StarIcon as StarSolid } from "@heroicons/react/24/solid";
import { useVerificationStatus } from "../../hooks/useVerificationStatus";
import LockedState from "../../components/ui/dashboard/LockedState";

// Reviews received from clients
const DEMO_RECEIVED = [
  {
    id: 1,
    client: "Pedro Reyes",
    service: "Aircon Repair",
    rating: 5,
    comment:
      "Fast and clean work. Explained what was wrong before starting. Highly recommended.",
    date: "2026-11-02",
  },
  {
    id: 2,
    client: "Maria Santos",
    service: "Carpentry",
    rating: 5,
    comment:
      "Very professional and arrived on time. The cabinet looks great.",
    date: "2026-10-29",
  },
  {
    id: 3,
    client: "Ana Lim",
    service: "Electrical Wiring",
    rating: 4,
    comment:
      "Good work overall. Took a bit longer than expected but the result is solid.",
    date: "2026-10-20",
  },
  {
    id: 4,
    client: "Jun Pascual",
    service: "Plumbing Repair",
    rating: 5,
    comment: "",
    date: "2026-10-12",
  },
  {
    id: 5,
    client: "Rosa Dizon",
    service: "House Painting",
    rating: 3,
    comment:
      "Nice paint job, but communication could be better.",
    date: "2026-10-01",
  },
];

// Reviews given by the jobseeker to clients
const DEMO_GIVEN = [
  {
    id: 6,
    client: "Carla Santos",
    service: "House Cleaning",
    rating: 5,
    comment:
      "Very accommodating and easy to communicate with. Payment was prompt and all job details were clearly explained.",
    date: "2026-11-05",
  },
  {
    id: 7,
    client: "Miguel Cruz",
    service: "Plumbing Repair",
    rating: 4,
    comment:
      "Good client overall. Provided clear instructions and was available when I needed clarification.",
    date: "2026-10-30",
  },
  {
    id: 8,
    client: "Liza Ramos",
    service: "Laundry Service",
    rating: 5,
    comment:
      "Pleasant to work with. Very respectful and understanding throughout the service.",
    date: "2026-10-22",
  },
];

// Helpers
const fmtDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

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
    <span
      className="flex items-center gap-0.5"
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <StarSolid
          key={i}
          className={`${size} ${
            i < Math.round(value)
              ? "text-amber-400"
              : "text-gray-200"
          }`}
        />
      ))}
    </span>
  );
}

function RatingBar({ label, count, total }) {
  const pct =
    total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-12 shrink-0 text-gray-500">
        {label}
      </span>

      <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-amber-400 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      <span className="w-4 text-right font-medium text-gray-600">
        {count}
      </span>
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

      <p className="text-2xl font-bold text-navy">
        {value}
      </p>

      {sub && (
        <p className="mt-0.5 text-xs text-gray-400">
          {sub}
        </p>
      )}
    </div>
  );
}

// Main component
export default function JobseekerReviews() {
  const { isVerified } = useVerificationStatus();

  const [activeTab, setActiveTab] = useState("received");
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [expandedReviews, setExpandedReviews] = useState([]);

  const reviews =
    activeTab === "received" ? DEMO_RECEIVED : DEMO_GIVEN;

  // Statistics for the selected tab
  const stats = useMemo(() => {
    const total = reviews.length;

    const sum = reviews.reduce(
      (acc, review) => acc + Number(review.rating || 0),
      0
    );

    const avg = total ? (sum / total).toFixed(1) : "0.0";

    const breakdown = [5, 4, 3, 2, 1].map(
      (star) =>
        reviews.filter(
          (review) => Number(review.rating) === star
        ).length
    );

    return { total, avg, breakdown };
  }, [reviews]);

  // Search, filter, and sort
  const filtered = useMemo(() => {
    let result = [...reviews];

    if (search.trim()) {
      const query = search.toLowerCase();

      result = result.filter(
        (review) =>
          (review.client || "").toLowerCase().includes(query) ||
          (review.service || "").toLowerCase().includes(query) ||
          (review.comment || "").toLowerCase().includes(query)
      );
    }

    if (ratingFilter !== "all") {
      result = result.filter(
        (review) =>
          Number(review.rating) === Number(ratingFilter)
      );
    }

    if (sort === "newest") {
      result.sort(
        (a, b) =>
          new Date(b.date || 0) - new Date(a.date || 0)
      );
    } else if (sort === "highest") {
      result.sort(
        (a, b) => Number(b.rating) - Number(a.rating)
      );
    } else if (sort === "lowest") {
      result.sort(
        (a, b) => Number(a.rating) - Number(b.rating)
      );
    }

    return result;
  }, [reviews, search, ratingFilter, sort]);

  const toggleExpanded = (id) => {
    setExpandedReviews((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  // Locked state
  if (!isVerified) {
    return (
      <main className="w-full space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy">
            Reviews
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage the feedback you give and receive.
          </p>
        </div>

        <LockedState
          icon={StarIcon}
          title="Reviews are locked"
          text="Verify your identity to start receiving jobs and reviews from clients."
        />
      </main>
    );
  }

  return (
    <main className="w-full space-y-6 pb-10">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-navy">
          {activeTab === "received"
            ? "Reviews Received"
            : "Reviews Given"}
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          {activeTab === "received"
            ? "Feedback clients have shared about your work."
            : "Feedback you have shared with clients after completing jobs."}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-gray-200">
        <button
          type="button"
          onClick={() => {
            setActiveTab("received");
            setSearch("");
            setRatingFilter("all");
            setSort("newest");
          }}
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
            {DEMO_RECEIVED.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("given");
            setSearch("");
            setRatingFilter("all");
            setSort("newest");
          }}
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
            {DEMO_GIVEN.length}
          </span>
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={<DocumentTextIcon className="h-4 w-4 text-primary" />}
          label={
            activeTab === "received"
              ? "Total reviews received"
              : "Total reviews given"
          }
          value={stats.total}
          sub={
            activeTab === "received"
              ? "From clients you worked with"
              : "For clients you worked with"
          }
        />

        <StatCard
          icon={<StarSolid className="h-4 w-4 text-amber-400" />}
          label="Average rating"
          value={`${stats.avg} / 5`}
          sub={
            activeTab === "received"
              ? "Your average client rating"
              : "Your average rating of clients"
          }
        />

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-gray-500">
            <ChartBarIcon className="h-4 w-4 text-primary" />
            Rating breakdown
          </div>

          <div className="space-y-1.5">
            {[5, 4, 3, 2, 1].map((star, index) => (
              <RatingBar
                key={star}
                label={`${star} star`}
                count={stats.breakdown[index]}
                total={stats.total}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Review list and filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-bold text-navy">
          {activeTab === "received"
            ? "Reviews from clients"
            : "Reviews you gave"}{" "}
          ({filtered.length})
        </h2>

        <div className="flex flex-wrap items-center gap-2">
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
            <InboxIcon className="mx-auto h-10 w-10 text-gray-300" />

            <p className="mt-3 font-semibold text-navy">
              No reviews found
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Try changing the search or filters.
            </p>
          </div>
        ) : (
          filtered.map((review) => {
            const comment = review.comment || "";
            const isLong = comment.length > 160;
            const isExpanded = expandedReviews.includes(review.id);

            return (
              <article
                key={review.id}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex items-start gap-3 sm:gap-4">
                  {/* Avatar */}
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-100 text-sm font-bold text-primary">
                    {initials(review.client)}
                  </div>

                  {/* Review content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-navy">
                          {review.client}
                        </h3>

                        <p className="text-xs text-gray-500">
                          {review.service}
                        </p>
                      </div>
                    </div>

                    {/* Stars */}
                    <div className="mt-1.5 flex items-center gap-2">
                      <Stars value={review.rating} />

                      <span className="text-sm font-semibold text-navy">
                        {Number(review.rating).toFixed(1)}
                      </span>
                    </div>

                    {/* Comment */}
                    <p className="mt-2 text-sm leading-relaxed text-gray-700">
                      {!comment ? (
                        <span className="italic text-gray-400">
                          No written comment provided.
                        </span>
                      ) : isLong && !isExpanded ? (
                        <>
                          {comment.slice(0, 160)}...{" "}
                          <button
                            type="button"
                            onClick={() => toggleExpanded(review.id)}
                            className="font-semibold text-primary hover:underline"
                          >
                            Read more
                          </button>
                        </>
                      ) : (
                        <>
                          {comment}

                          {isLong && (
                            <>
                              {" "}
                              <button
                                type="button"
                                onClick={() => toggleExpanded(review.id)}
                                className="font-semibold text-primary hover:underline"
                              >
                                Show less
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </p>

                    {/* Date */}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDaysIcon className="h-3.5 w-3.5" />
                        {fmtDate(review.date)}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}