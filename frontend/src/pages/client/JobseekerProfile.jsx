import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeftIcon, StarIcon, CheckBadgeIcon } from "@heroicons/react/24/solid";
import { ChevronLeftIcon, ChevronRightIcon, ClockIcon } from "@heroicons/react/24/outline";

import { useAuth } from "../../context/AuthContext";
import api from "../../api/client";
import VerifyRequiredModal from "../../components/ui/VerifyRequiredModal";
import {
    buildTimeline,
    startTimes,
    formatMinutes,
    formatHours,
    toTimeValue,
} from "../../lib/schedule";

const STATUS = {
    available: { label: "Available for work", cls: "bg-green-50 text-green-700", dot: "bg-green-500" },
    busy: { label: "Busy", cls: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
    unavailable: { label: "Unavailable", cls: "bg-gray-100 text-gray-500", dot: "bg-gray-400" },
};

// Calendar cell styles, keyed by the status the API returns for a date
const DAY_STYLES = {
    available: "border-green-200 bg-green-50 text-green-700",
    limited: "border-amber-200 bg-amber-50 text-amber-700",
    booked: "border-red-200 bg-red-50 text-red-700",
    off: "border-gray-100 bg-gray-50 text-gray-400",
};

// Timeline bar + slot list colours
const SEGMENT_STYLES = {
    free: { bar: "bg-emerald-400", label: "Available", text: "text-emerald-700" },
    booked: { bar: "bg-rose-500", label: "Booked", text: "text-rose-600" },
    buffer: { bar: "bg-slate-300", label: "Travel Buffer", text: "text-slate-500" },
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Used to compute which start times fit. Tweak if you want longer minimum jobs.
const MIN_JOB_MINUTES = 60;

const getInitials = (name) =>
    name?.trim().split(/\s+/).filter(Boolean).slice(0, 2)
        .map((p) => p[0]).join("").toUpperCase() || "?";

const money = (n) => `₱${Number(n ?? 0).toLocaleString("en-PH")}`;

const toISO = (y, m, d) =>
    `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

const formatTime = (t) => {
    if (!t) return "";
    const [h, m] = t.split(":").map(Number);
    if (Number.isNaN(h)) return t;
    const suffix = h >= 12 ? "PM" : "AM";
    return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${suffix}`;
};

const longDate = (iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
    });
};

function Avatar({ src, name }) {
    const [error, setError] = useState(false);
    const base = "h-16 w-16 shrink-0 rounded-full sm:h-20 sm:w-20";
    if (!src || error) {
        return (
            <div className={`${base} flex items-center justify-center bg-orange-100 text-xl font-bold text-primary`}>
                {getInitials(name)}
            </div>
        );
    }
    return (
        <img
            src={src}
            alt={name || "Jobseeker"}
            onError={() => setError(true)}
            className={`${base} border-2 border-white object-cover shadow-md ring-1 ring-gray-200`}
        />
    );
}

function StatBox({ value, label, suffix }) {
    return (
        <div className="rounded-xl border border-gray-100 bg-slate-50 px-4 py-3">
            <p className="text-lg font-bold text-navy">
                {value}
                {suffix}
            </p>
            <p className="text-xs text-gray-500">{label}</p>
        </div>
    );
}

function Section({ title, subtitle, children, aside }) {
    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold text-navy">{title}</h2>
                    {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
                </div>
                {aside}
            </div>
            {children}
        </section>
    );
}

/** The panel that opens under the calendar for the selected day. */
function DaySchedule({ iso, entry, selectedTime, onSelectTime, onBook }) {
    const timeline = buildTimeline(entry);
    const times = startTimes(timeline, MIN_JOB_MINUTES);

    let notice = null;
    if (!entry) notice = "The provider hasn't posted hours for this day.";
    else if (entry.status === "booked") notice = "This day is fully booked.";
    else if (entry.status === "off") notice = "The provider is off on this day.";

    return (
        <div className="mt-5 rounded-xl border border-gray-200 bg-slate-50 p-4 sm:p-5">
            <h3 className="text-base font-bold text-navy">{longDate(iso)}</h3>

            {notice || !timeline ? (
                <p className="mt-3 text-sm text-gray-500">{notice ?? "No open hours on this day."}</p>
            ) : (
                <>
                    <p className="mt-2 text-2xl font-bold text-primary">
                        {formatHours(timeline.openMinutes)} hrs{" "}
                        <span className="text-sm font-medium text-gray-500">open hours available</span>
                    </p>

                    {/* Timeline bar */}
                    <div className="mt-3">
                        <div className="flex h-3 w-full overflow-hidden rounded-full bg-gray-200">
                            {timeline.segments.map((seg, i) => (
                                <div
                                    key={i}
                                    className={SEGMENT_STYLES[seg.type].bar}
                                    style={{ width: `${((seg.end - seg.start) / (timeline.end - timeline.start)) * 100}%` }}
                                    title={`${formatMinutes(seg.start)} – ${formatMinutes(seg.end)}`}
                                />
                            ))}
                        </div>
                        <div className="mt-1 flex justify-between text-[10px] text-gray-400">
                            <span>{formatMinutes(timeline.start)}</span>
                            <span>{formatMinutes(timeline.end)}</span>
                        </div>
                    </div>

                    {/* Slot list */}
                    <ul className="mt-3 space-y-2">
                        {timeline.segments.map((seg, i) => (
                            <li
                                key={i}
                                className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
                            >
                                <span className="text-gray-600">
                                    {formatMinutes(seg.start)} – {formatMinutes(seg.end)}
                                </span>
                                <span className={`font-semibold ${SEGMENT_STYLES[seg.type].text}`}>
                                    {SEGMENT_STYLES[seg.type].label}
                                </span>
                            </li>
                        ))}
                    </ul>

                    {/* Start times */}
                    <h4 className="mt-5 text-sm font-bold text-navy">Pick Your Hours</h4>
                    <p className="text-xs text-gray-500">Choose your preferred starting time.</p>

                    {times.length === 0 ? (
                        <p className="mt-3 text-sm text-gray-500">No start times fit on this day.</p>
                    ) : (
                        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                            {times.map((t) => {
                                const value = toTimeValue(t);
                                const active = selectedTime === value;
                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        onClick={() => onSelectTime(value)}
                                        className={`rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                                            active
                                                ? "border-emerald-600 bg-emerald-600 text-white"
                                                : "border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50"
                                        }`}
                                    >
                                        {formatMinutes(t)}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={onBook}
                        disabled={!selectedTime}
                        className="mt-5 w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {selectedTime ? "Book This Day" : "Select a start time to book"}
                    </button>
                </>
            )}
        </div>
    );
}

export default function JobseekerProfile() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [jobseeker, setJobseeker] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [showVerifyModal, setShowVerifyModal] = useState(false);
    const [showAllReviews, setShowAllReviews] = useState(false);

    // Calendar state
    const today = new Date();
    const [viewYear, setViewYear] = useState(today.getFullYear());
    const [viewMonth, setViewMonth] = useState(today.getMonth());
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedTime, setSelectedTime] = useState("");

    const isVerified =
        user?.is_verified === true || user?.verification_status === "approved";
    const isPending = user?.verification_status === "pending";

    useEffect(() => {
        let ignore = false;
        (async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await api.get(`/public/jobseekers/${id}`);
                if (!ignore) setJobseeker(response.data);
            } catch (err) {
                if (!ignore) setError(err.message || "Failed to load jobseeker profile.");
            } finally {
                if (!ignore) setLoading(false);
            }
        })();
        return () => { ignore = true; };
    }, [id]);

    // date (YYYY-MM-DD) -> { status, hours, start_time, end_time, blocks? }
    const availabilityByDate = useMemo(() => {
        const map = {};
        (jobseeker?.availability ?? []).forEach((a) => {
            if (a?.date) map[a.date.slice(0, 10)] = a;
        });
        return map;
    }, [jobseeker]);

    // Goes to the request flow, carrying the chosen service / date / time
    const hire = (serviceId, { withSchedule = false } = {}) => {
        if (!isVerified) {
            setShowVerifyModal(true);
            return;
        }

        const params = new URLSearchParams({ jobseeker: String(id) });
        if (serviceId) params.set("service", String(serviceId));
        if (withSchedule && selectedDate) {
            params.set("date", selectedDate);
            if (selectedTime) params.set("time", selectedTime);
        }

        navigate(`/client/requests/new?${params.toString()}`);
    };

    const shiftMonth = (delta) => {
        const d = new Date(viewYear, viewMonth + delta, 1);
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
    };

    const pickDate = (iso) => {
        setSelectedDate(iso);
        setSelectedTime("");
    };

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <p className="text-sm font-medium text-gray-500">Loading jobseeker's profile...</p>
            </div>
        );
    }

    if (error || !jobseeker) {
        return (
            <div className="flex h-[50vh] flex-col items-center justify-center space-y-4">
                <p className="text-lg font-bold text-red-500">{error || "Jobseeker not found."}</p>
                <button onClick={() => navigate(-1)} className="text-sm font-semibold text-primary hover:underline">
                    Go back
                </button>
            </div>
        );
    }

    const status = STATUS[jobseeker.availability_status] ?? STATUS.unavailable;
    const firstName = jobseeker.name?.replace(/^(mang|aling|kuya|ate)\s+/i, "").split(/\s+/)[0] ?? "this worker";
    const barangay = jobseeker.barangay ?? "Sta. Maria";

    const services = Array.isArray(jobseeker.services) ? jobseeker.services : [];
    const skills =
        Array.isArray(jobseeker.skills) && jobseeker.skills.length > 0
            ? jobseeker.skills.map((s) => (typeof s === "string" ? s : s.name))
            : [...new Set(services.map((s) => s.name).filter(Boolean))];
    const coverage =
        Array.isArray(jobseeker.coverage) && jobseeker.coverage.length > 0
            ? jobseeker.coverage
            : [barangay];

    const reviews = Array.isArray(jobseeker.reviews) ? jobseeker.reviews : [];
    const shownReviews = showAllReviews ? reviews : reviews.slice(0, 3);

    const completionRate =
        jobseeker.completion_rate != null ? `${Math.round(jobseeker.completion_rate)}%` : "—";

    // Calendar cells
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
    });
    const todayISO = toISO(today.getFullYear(), today.getMonth(), today.getDate());

    // Upcoming working days for the right-hand schedule card
    const upcoming = Object.values(availabilityByDate)
        .filter((a) => a.date.slice(0, 10) >= todayISO && ["available", "limited"].includes(a.status))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4);

    return (
        <div className="space-y-6 px-4 pb-20 lg:px-0">
            <button
                onClick={() => navigate("/client/search")}
                className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
                <ArrowLeftIcon className="h-4 w-4" /> Back to Jobseekers List
            </button>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* ============ Left / main column ============ */}
                <div className="space-y-6 lg:col-span-2">
                    {/* Header card */}
                    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                            <Avatar src={jobseeker.photo_url} name={jobseeker.name} />
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-xl font-bold text-navy sm:text-2xl">{jobseeker.name}</h1>
                                    {jobseeker.is_verified && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-primary">
                                            <CheckBadgeIcon className="h-4 w-4" />
                                            Verified
                                        </span>
                                    )}
                                </div>
                                <p className="mt-0.5 text-sm text-gray-500">
                                    {barangay}, Sta. Maria, Bulacan
                                </p>
                                <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.cls}`}>
                                    <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                                    {status.label}
                                </span>
                            </div>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <StatBox
                                value={Number(jobseeker.rating ?? 0).toFixed(1)}
                                suffix={<StarIcon className="ml-1 inline h-4 w-4 -translate-y-px text-amber-400" />}
                                label={`${jobseeker.reviews_count ?? reviews.length ?? 0} reviews`}
                            />
                            <StatBox value={jobseeker.completed_jobs ?? 0} label="Completed jobs" />
                            <StatBox value={jobseeker.experience ?? "—"} label="Experience" />
                            <StatBox value={completionRate} label="Completion rate" />
                        </div>
                    </section>

                    {/* Services */}
                    <Section
                        title="Services Offered"
                        subtitle="Choose a service to view details and request a booking."
                        aside={
                            <span className="shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-navy">
                                {services.length} Service{services.length === 1 ? "" : "s"}
                            </span>
                        }
                    >
                        {services.length === 0 ? (
                            <p className="text-sm text-gray-500">No services listed yet.</p>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                {services.map((s, i) => (
                                    <article
                                        key={s.id ?? i}
                                        className="flex flex-col rounded-xl border border-gray-200 p-4"
                                    >
                                        <span className="w-fit rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                                            {s.category ?? s.name}
                                        </span>

                                        <div className="mt-3 flex items-start justify-between gap-2">
                                            <h3 className="font-bold text-navy">{s.title ?? s.name}</h3>
                                            {s.rate != null && (
                                                <span className="shrink-0 font-bold text-primary">{money(s.rate)}</span>
                                            )}
                                        </div>

                                        {s.description && (
                                            <p className="mt-2 text-xs leading-relaxed text-gray-500">{s.description}</p>
                                        )}

                                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                                            {s.rate_unit && (
                                                <span className="rounded-md border border-gray-200 px-2 py-0.5">
                                                    per {s.rate_unit}
                                                </span>
                                            )}
                                            {s.duration && (
                                                <span className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2 py-0.5">
                                                    <ClockIcon className="h-3 w-3" />
                                                    {s.duration}
                                                </span>
                                            )}
                                        </div>

                                        {s.includes && (
                                            <p className="mt-3 text-xs text-gray-600">
                                                <span className="font-semibold text-navy">Includes:</span> {s.includes}
                                            </p>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => hire(s.id)}
                                            className="mt-4 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
                                        >
                                            View Details &amp; Book →
                                        </button>
                                    </article>
                                ))}
                            </div>
                        )}
                    </Section>

                    {/* Availability calendar */}
                    <Section
                        title="Availability Calendar"
                        subtitle="Select a day to view open hours and available time slots."
                    >
                        <div className="mb-4 flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => shiftMonth(-1)}
                                aria-label="Previous month"
                                className="rounded-md border border-gray-200 p-1.5 text-gray-500 hover:text-navy"
                            >
                                <ChevronLeftIcon className="h-4 w-4" />
                            </button>
                            <span className="font-semibold text-navy">{monthLabel}</span>
                            <button
                                type="button"
                                onClick={() => shiftMonth(1)}
                                aria-label="Next month"
                                className="rounded-md border border-gray-200 p-1.5 text-gray-500 hover:text-navy"
                            >
                                <ChevronRightIcon className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mb-2 grid grid-cols-7 gap-1 text-center sm:gap-2">
                            {WEEKDAYS.map((d) => (
                                <div key={d} className="text-[10px] font-semibold text-gray-400 sm:text-xs">{d}</div>
                            ))}
                        </div>

                        <div className="grid grid-cols-7 gap-1 sm:gap-2">
                            {Array.from({ length: firstWeekday }).map((_, i) => (
                                <div key={`blank-${i}`} />
                            ))}
                            {Array.from({ length: daysInMonth }).map((_, i) => {
                                const day = i + 1;
                                const iso = toISO(viewYear, viewMonth, day);
                                const entry = availabilityByDate[iso];
                                const isPast = iso < todayISO;
                                const selected = selectedDate === iso;
                                const cls = selected
                                    ? "border-navy bg-navy text-white"
                                    : entry
                                        ? DAY_STYLES[entry.status] ?? DAY_STYLES.off
                                        : "border-gray-100 bg-gray-50 text-gray-500";
                                const sub =
                                    entry?.status === "booked"
                                        ? "Booked"
                                        : entry?.status === "off"
                                            ? "Off"
                                            : entry?.hours
                                                ? `${entry.hours} hrs`
                                                : "";
                                return (
                                    <button
                                        key={iso}
                                        type="button"
                                        disabled={isPast}
                                        onClick={() => pickDate(iso)}
                                        className={`flex min-h-12 flex-col items-center justify-center rounded-lg border p-1 text-xs transition sm:text-sm ${cls} ${
                                            isPast ? "cursor-not-allowed opacity-40" : "hover:shadow-sm"
                                        }`}
                                    >
                                        <span className="font-semibold">{day}</span>
                                        <span className="text-[9px] leading-tight">{sub}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-gray-500">
                            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm border border-green-200 bg-green-50" /> Available</span>
                            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm border border-amber-200 bg-amber-50" /> Partly booked</span>
                            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm border border-red-200 bg-red-50" /> Fully booked</span>
                            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm border border-gray-200 bg-gray-100" /> Day off</span>
                        </div>

                        {/* Schedule for the selected day */}
                        {selectedDate && (
                            <DaySchedule
                                iso={selectedDate}
                                entry={availabilityByDate[selectedDate]}
                                selectedTime={selectedTime}
                                onSelectTime={setSelectedTime}
                                onBook={() => hire(undefined, { withSchedule: true })}
                            />
                        )}
                    </Section>
                </div>

                {/* ============ Right column ============ */}
                <aside className="space-y-6">
                    <Section title={`About ${firstName}`}>
                        <p className="text-sm leading-relaxed text-gray-600">
                            {jobseeker.about ?? "No description provided."}
                        </p>

                        <h3 className="mb-2 mt-5 text-sm font-bold text-navy">Skills &amp; Expertise</h3>
                        <div className="flex flex-wrap gap-2">
                            {skills.length > 0 ? (
                                skills.map((s) => (
                                    <span key={s} className="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-600">
                                        {s}
                                    </span>
                                ))
                            ) : (
                                <span className="text-xs text-gray-500">No skills listed.</span>
                            )}
                        </div>

                        <h3 className="mb-2 mt-5 text-sm font-bold text-navy">Service Coverage</h3>
                        <div className="flex flex-wrap gap-2">
                            {coverage.map((c) => (
                                <span key={c} className="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-600">
                                    {c}
                                </span>
                            ))}
                        </div>
                    </Section>

                    <Section title="Recent Client Reviews">
                        {reviews.length === 0 ? (
                            <p className="text-sm text-gray-500">No reviews yet.</p>
                        ) : (
                            <ul className="space-y-3">
                                {shownReviews.map((r, i) => (
                                    <li key={r.id ?? i} className="rounded-xl border border-gray-100 p-3">
                                        <div className="flex items-center gap-2">
                                            <span className="flex">
                                                {Array.from({ length: 5 }).map((_, n) => (
                                                    <StarIcon
                                                        key={n}
                                                        className={`h-3.5 w-3.5 ${n < Math.round(r.rating ?? 0) ? "text-amber-400" : "text-gray-200"}`}
                                                    />
                                                ))}
                                            </span>
                                            <span className="text-xs font-semibold text-navy">
                                                {r.reviewer_name ?? r.client_name ?? "Client"}
                                            </span>
                                        </div>
                                        {r.comment && <p className="mt-1.5 text-xs text-gray-600">{r.comment}</p>}
                                    </li>
                                ))}
                            </ul>
                        )}
                        {reviews.length > 3 && (
                            <button
                                type="button"
                                onClick={() => setShowAllReviews((v) => !v)}
                                className="mt-3 text-xs font-semibold text-primary hover:underline"
                            >
                                {showAllReviews ? "Show fewer reviews" : "See more reviews"}
                            </button>
                        )}
                    </Section>

                    <Section title="Available Schedule" subtitle="Upcoming working days">
                        {upcoming.length === 0 ? (
                            <p className="text-sm text-gray-500">No upcoming working days posted.</p>
                        ) : (
                            <ul className="space-y-2">
                                {upcoming.map((a) => {
                                    const [y, m, d] = a.date.slice(0, 10).split("-").map(Number);
                                    const label = new Date(y, m - 1, d).toLocaleDateString("en-US", {
                                        weekday: "short",
                                        month: "short",
                                        day: "numeric",
                                    });
                                    return (
                                        <li
                                            key={a.date}
                                            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${DAY_STYLES[a.status]}`}
                                        >
                                            <span className="font-semibold">{label}</span>
                                            <span>
                                                {formatTime(a.start_time)}
                                                {a.end_time ? ` – ${formatTime(a.end_time)}` : ""}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Section>
                </aside>
            </div>

            <VerifyRequiredModal
                open={showVerifyModal}
                onClose={() => setShowVerifyModal(false)}
                pending={isPending}
            />
        </div>
    );
}