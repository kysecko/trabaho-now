import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MagnifyingGlassIcon, AdjustmentsHorizontalIcon, MapPinIcon } from "@heroicons/react/24/outline";

import { useAuth } from "../../context/AuthContext";
import api from "../../api/client";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import VerifyRequiredModal from "../../components/ui/VerifyRequiredModal";
import JobseekerCard from "../../components/ui/dashboard/JobseekerCard"; // adjust path to where you put the card

const TAGS = [
    "All Jobs",
    "Laundry & Cleaning",
    "Cooking & Food",
    "Plumbing",
    "Electrical",
    "Aircon & Appliance",
    "Welding & Metal",
    "Carpentry",
    "Construction",
    "Gardening",
    "Moving & Labor",
    "Computer & IT",
    "Events & Party",
];

const RATE_OPTIONS = [500, 800, 1000, 1500, 2000];

const SUBCATEGORY_OPTIONS = [
    "Cleaning",
    "Laundry",
    "Cooking",
    "Plumbing",
    "Electrical Repair",
    "Aircon Repair",
    "Appliance Repair",
    "Welding",
    "Carpentry",
    "Painting",
    "Gardening",
];

const SKILL_OPTIONS = [
    "Cleaning",
    "Cooking",
    "Electrical Installation",
    "Plumbing Repair",
    "Carpentry",
    "Welding",
    "Driving",
    "Computer Repair",
];

const INITIAL_FILTERS = {
    service: "",
    barangay: "",
    subcategory: "",
    maxRate: "",
    date: "",
    skills: "",
    rating: "",
    experience: "",
};

const PER_PAGE = 9;

function useDebounced(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

export default function FindJobseekers() {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounced(search);
    const [filters, setFilters] = useState(INITIAL_FILTERS);
    const [page, setPage] = useState(1);

    const [items, setItems] = useState([]);
    const [total, setTotal] = useState(0);
    const [lastPage, setLastPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [barangays, setBarangays] = useState([]);
    const [availableCount, setAvailableCount] = useState(null);

    const [location, setLocation] = useState(null);
    const [locating, setLocating] = useState(false);
    const [locationError, setLocationError] = useState("");

    const [showVerifyModal, setShowVerifyModal] = useState(false);

    const isVerified =
        user?.is_verified === true || user?.verification_status === "approved";
    const isPending = user?.verification_status === "pending";

    useEffect(() => {
        let ignore = false;
        (async () => {
            try {
                const [b, a] = await Promise.all([
                    api.get("/public/barangays"),
                    api.get("/public/jobseekers?available=1&per_page=1"),
                ]);
                if (ignore) return;
                setBarangays(b?.data ?? []);
                setAvailableCount(a?.meta?.total ?? 0);
            } catch {
                // Non-critical
            }
        })();
        return () => { ignore = true; };
    }, []);

    useEffect(() => {
        let ignore = false;
        (async () => {
            try {
                setLoading(true);
                setError(null);
                const params = new URLSearchParams({
                    per_page: String(PER_PAGE),
                    page: String(page),
                    sort: "top_rated",
                });
                if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());
                if (filters.service) params.set("service", filters.service);
                if (filters.barangay) params.set("barangay", filters.barangay);
                if (filters.subcategory) params.set("subcategory", filters.subcategory);
                if (filters.date) params.set("date", filters.date);
                if (filters.maxRate) params.set("max_rate", filters.maxRate);
                if (filters.skills) params.set("skills", filters.skills);
                if (filters.rating) params.set("rating", filters.rating);
                if (filters.experience) params.set("experience", filters.experience);
                if (location) {
                    params.set("latitude", String(location.latitude));
                    params.set("longitude", String(location.longitude));
                    params.set("radius_km", "10");
                }
                const result = await api.get(`/public/jobseekers?${params}`);
                if (ignore) return;
                setItems(result?.data ?? []);
                setTotal(result?.meta?.total ?? 0);
                setLastPage(result?.meta?.last_page ?? 1);
            } catch (err) {
                if (!ignore) setError(err.message || "Unable to load jobseekers.");
            } finally {
                if (!ignore) setLoading(false);
            }
        })();
        return () => { ignore = true; };
    }, [debouncedSearch, filters, page, location]);

    const updateFilter = (key, value) => {
        setFilters((f) => ({ ...f, [key]: value }));
        setPage(1);
    };

    const resetAll = () => {
        setSearch("");
        setFilters(INITIAL_FILTERS);
        setLocation(null);
        setLocationError("");
        setPage(1);
    };

    const handleViewProfile = (id) => navigate(`/client/jobseekers/${id}`);

    const handleQuickHire = (id) => {
        if (!isVerified) {
            setShowVerifyModal(true);
            return;
        }
        navigate(`/client/requests/new?jobseeker=${id}`);
    };

    // Handle "Near Me" button click
    const handleNearMe = () => {
        if (!navigator.geolocation) {
            setLocationError("Geolocation is not supported by your browser.");
            return;
        }

        setLocating(true);
        setLocationError("");

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocation({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                });

                setPage(1);
                setLocating(false);
            },
            (error) => {
                setLocating(false);

                if (error.code === error.PERMISSION_DENIED) {
                    setLocationError("Please allow location access to find nearby workers.");
                } else {
                    setLocationError("Unable to get your location. Please try again.");
                }
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000,
            }
        );
    };

    return (
        <main className="w-full space-y-6 pb-20">
            <section className="max-w-3xl space-y-4">
                <div className="flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-navy">
                            Find trusted local jobseekers
                        </h1>
                        <p className="mt-1 text-sm text-muted">
                            Find the right person by skill, date, location, and rate—then send a request.
                        </p>
                    </div>
                    {availableCount !== null && (
                        <div className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-4 py-2 text-sm font-semibold text-green-700">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
                            {availableCount} Available workers today
                        </div>
                    )}
                </div>
            </section>

            <form
                onSubmit={(e) => e.preventDefault()}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-orange-500 bg-slate-50 p-2 pl-4 sm:flex-nowrap"
            >
                <MagnifyingGlassIcon className="h-5 w-5 shrink-0 text-gray-500" />

                <input
                    name="search"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    placeholder="Search by service or skill, e.g. plumbing"
                    autoComplete="off"
                    className="min-w-0 flex-1 bg-transparent text-sm text-navy placeholder:text-gray-400 focus:outline-none"
                />

                <button
                    type="submit"
                    className="h-9 shrink-0 rounded-md bg-primary px-6 text-xs font-semibold text-white transition hover:bg-primary-hover"
                >
                    Search
                </button>

                <button
                    type="button"
                    onClick={handleNearMe}
                    disabled={locating}
                    className="flex h-9 shrink-0 items-center justify-center gap-2 rounded-md bg-[#071d32] px-6 text-xs font-semibold text-white transition hover:bg-[#102d49] disabled:opacity-60"
                >
                    <MapPinIcon className="h-4 w-4" />
                    {locating ? "Locating..." : location ? "Near Me " : "Near Me"}
                </button>
            </form>

            <section className="flex flex-wrap gap-2">
                {TAGS.map((tag, index) => {
                    const value = index === 0 ? "" : tag;
                    const active = filters.service === value;

                    return (
                        <button
                            key={tag}
                            type="button"
                            onClick={() => updateFilter("service", value)}
                            className={`rounded-full border px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all ${active
                                ? "border-[#ff4d00] bg-[#ff4d00] text-white shadow-sm"
                                : "border-gray-200 bg-white text-gray-700 hover:border-[#ff4d00] hover:text-[#ff4d00]"
                                }`}
                        >
                            {tag}
                        </button>
                    );
                })}
            </section>

            <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                {/* Filter heading */}
                <div className="mb-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-navy">
                        <AdjustmentsHorizontalIcon className="h-4 w-4 text-primary" />
                        Filter workers by
                    </div>

                    <button
                        type="button"
                        onClick={resetAll}
                        className="flex items-center gap-1 text-xs font-medium text-gray-500 transition hover:text-primary"
                    >
                        <span>↻</span>
                        Reset all filters
                    </button>
                </div>

                {/* Filter controls */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">

                    {/* Barangay */}
                    <div className="min-w-0">
                        <label className="mb-2 flex items-center gap-1 text-xs font-semibold text-gray-600">
                            <span className="text-primary">◎</span>
                            Barangay
                        </label>

                        <select
                            value={filters.barangay}
                            onChange={(e) => updateFilter("barangay", e.target.value)}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-xs text-gray-700 outline-none focus:border-primary"
                        >
                            <option value="">All barangays</option>
                            {barangays.map((b) => (
                                <option key={b} value={b}>{b}</option>
                            ))}
                        </select>
                    </div>

                    {/* Subcategory */}
                    <div className="min-w-0">
                        <label className="mb-2 flex items-center gap-1 text-xs font-semibold text-gray-600">
                            <span className="text-primary">✂</span>
                            Subcategory
                        </label>

                        <select
                            value={filters.subcategory}
                            onChange={(e) => updateFilter("subcategory", e.target.value)}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-xs text-gray-700 outline-none focus:border-primary"
                        >
                            <option value="">All categories</option>
                            {SUBCATEGORY_OPTIONS.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>

                    {/* Budget */}
                    <div className="min-w-0">
                        <label className="mb-2 flex items-center gap-1 text-xs font-semibold text-gray-600">
                            <span className="text-primary">₱</span>
                            Budget / Rate
                        </label>

                        <select
                            value={filters.maxRate}
                            onChange={(e) => updateFilter("maxRate", e.target.value)}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-xs text-gray-700 outline-none focus:border-primary"
                        >
                            <option value="">Any amount</option>
                            {RATE_OPTIONS.map((rate) => (
                                <option key={rate} value={rate}>
                                    Up to ₱{rate.toLocaleString("en-PH")}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Availability */}
                    <div className="min-w-0">
                        <label className="mb-2 flex items-center gap-1 text-xs font-semibold text-gray-600">
                            <span className="text-primary">◷</span>
                            Availability
                        </label>

                        <input
                            type="date"
                            value={filters.date}
                            min={new Date().toISOString().slice(0, 10)}
                            onChange={(e) => updateFilter("date", e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-2 py-2.5 text-xs text-gray-700 outline-none focus:border-primary"
                        />
                    </div>

                    {/* Skills */}
                    <div className="min-w-0">
                        <label className="mb-2 flex items-center gap-1 text-xs font-semibold text-gray-600">
                            <span className="text-primary">▤</span>
                            Skills
                        </label>

                        <select
                            value={filters.skills}
                            onChange={(e) => updateFilter("skills", e.target.value)}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-xs text-gray-700 outline-none focus:border-primary"
                        >
                            <option value="">All skills</option>
                            {SKILL_OPTIONS.map((skill) => (
                                <option key={skill} value={skill}>{skill}</option>
                            ))}
                        </select>
                    </div>

                    {/* Rating */}
                    <div className="min-w-0">
                        <label className="mb-2 flex items-center gap-1 text-xs font-semibold text-gray-600">
                            <span className="text-primary">☆</span>
                            Rating
                        </label>

                        <select
                            value={filters.rating}
                            onChange={(e) => updateFilter("rating", e.target.value)}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-xs text-gray-700 outline-none focus:border-primary"
                        >
                            <option value="">Any rating</option>
                            <option value="5">5 stars</option>
                            <option value="4">4+ stars</option>
                            <option value="3">3+ stars</option>
                        </select>
                    </div>

                    {/* Experience */}
                    <div className="min-w-0">
                        <label className="mb-2 flex items-center gap-1 text-xs font-semibold text-gray-600">
                            <span className="text-primary">◉</span>
                            Experience
                        </label>

                        <select
                            value={filters.experience}
                            onChange={(e) => updateFilter("experience", e.target.value)}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-xs text-gray-700 outline-none focus:border-primary"
                        >
                            <option value="">Any experience</option>
                            <option value="1">1+ year</option>
                            <option value="2">2+ years</option>
                            <option value="3">3+ years</option>
                            <option value="5">5+ years</option>
                        </select>
                    </div>

                </div>
            </section>

            <div className="text-lg font-bold text-navy-2">
                {loading ? "Finding jobseekers..." : `${total} jobseeker${total === 1 ? "" : "s"} found in`}{" "}
                {!loading && <span className="text-primary">Sta. Maria</span>}
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}
            {!loading && !error && items.length === 0 && (
                <p className="text-sm text-muted">No jobseekers match your search. Try removing a filter.</p>
            )}

            <section className={`grid grid-cols-1 gap-5 transition-opacity md:grid-cols-2 lg:grid-cols-3 ${loading ? "opacity-50" : ""}`}>
                {items.map((person) => (
                    <JobseekerCard
                        key={person.id}
                        person={person}
                        onViewProfile={handleViewProfile}
                        onHire={handleQuickHire}
                    />
                ))}
            </section>

            {lastPage > 1 && (
                <div className="flex items-center justify-center gap-3">
                    <button
                        type="button"
                        disabled={page <= 1 || loading}
                        onClick={() => setPage((p) => p - 1)}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-navy disabled:opacity-40"
                    >
                        Previous
                    </button>
                    <span className="text-sm text-gray-500">Page {page} of {lastPage}</span>
                    <button
                        type="button"
                        disabled={page >= lastPage || loading}
                        onClick={() => setPage((p) => p + 1)}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-navy disabled:opacity-40"
                    >
                        Next
                    </button>
                </div>
            )}

            <VerifyRequiredModal
                open={showVerifyModal}
                onClose={() => setShowVerifyModal(false)}
                pending={isPending}
            />
        </main>
    );
}