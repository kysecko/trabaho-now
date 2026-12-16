import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import api from "../../api/client";
import VerifyRequiredModal from "../../components/ui/VerifyRequiredModal";
import {
    buildTimeline,
    startTimes,
    formatMinutes,
    toMinutes,
    toTimeValue,
    toISODate,
    parseDurationHours,
} from "../../lib/schedule";
import { ChevronLeftIcon } from "@heroicons/react/24/solid";

const STEPS = ["Job details", "Schedule & address", "Review request"];
const MAX_PHOTOS = 5;
const REDIRECT_SECONDS = 4; // success modal countdown before going to Hiring Requests
const PAYMENT_METHODS = ["Cash after service", "GCash", "Maya"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Fallback subcategory chips. If your API returns `subcategories` on a
// service, those are used instead. "aircon" is listed first so
// "Aircon Cleaning" doesn't match the generic "cleaning" entry.
const SUBCATEGORIES = {
    aircon: ["Aircon Cleaning", "Freon Refill", "Installation", "Repair / Troubleshooting", "Relocation"],
    plumbing: [
        "Drain Unclogging", "Faucet Repair", "Showerhead Replacement", "Sink Repair",
        "Toilet Repair", "Minor Leak Reporting", "Basic Plumbing Maintenance",
    ],
    electrical: [
        "Outlet / Switch Repair", "Light Fixture Installation", "Breaker Troubleshooting",
        "Wiring Repair", "Appliance Hook-up",
    ],
    cleaning: ["Living Areas", "Kitchen", "Bathrooms", "Bedrooms", "Windows", "Move-in / Move-out"],
    welding: ["Gate / Grille Repair", "Metal Frame", "Custom Fabrication", "Roof / Truss Repair"],
    laundry: ["Wash & Fold", "Ironing", "Heavy Items"],
};

const getSubcategories = (service) => {
    if (Array.isArray(service?.subcategories) && service.subcategories.length > 0) {
        return service.subcategories;
    }
    const name = (service?.name ?? "").toLowerCase();
    const key = Object.keys(SUBCATEGORIES).find((k) => name.includes(k));
    return key ? SUBCATEGORIES[key] : [];
};

const peso = (n) => `₱${Number(n ?? 0).toLocaleString("en-PH")}`;

const prettyDate = (iso, opts = { weekday: "short", month: "short", day: "numeric", year: "numeric" }) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", opts);
};

const INITIAL_FORM = {
    serviceId: "",
    subcategories: [],
    quantity: 1,
    urgent: false,
    details: "",
    photos: [],
    barangay: "",
    address: "",
    contact: "",
    instructions: "",
    date: "",
    time: "",
    altDate: "",
    altTime: "",
    payment: PAYMENT_METHODS[0],
    paymentNote: "",
    agree: false,
};

/* Small presentational pieces                                         */

function Stepper({ step }) {
    return (
        <ol className="mt-4 grid grid-cols-3 gap-2">
            {STEPS.map((label, i) => {
                const n = i + 1;
                const bar =
                    n < step
                        ? "bg-emerald-500"
                        : n === step
                            ? "bg-primary"
                            : "bg-gray-200";

                const text =
                    n < step
                        ? "text-emerald-600"
                        : n === step
                            ? "text-primary"
                            : "text-gray-400";

                return (
                    <li key={label}>
                        <p className={`mb-1 text-[11px] font-medium ${text}`}>
                            {n}. {label}
                        </p>
                        <div className={`h-0.5 rounded-full ${bar}`} />
                    </li>
                );
            })}
        </ol>
    );
}
function FieldLabel({ children, required }) {
    return (
        <label className="mb-1 block text-xs font-semibold text-navy">
            {children}
            {required && <span className="text-primary"> *</span>}
        </label>
    );
}

function FieldError({ message }) {
    return message ? <p className="mt-1 text-xs text-red-500">{message}</p> : null;
}

const inputCls =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-navy placeholder:text-gray-400 focus:border-primary focus:outline-none";

function Summary({ jobseeker, service, quantity, durationText, estimate }) {
    return (
        <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:sticky lg:top-4">
            <h2 className="text-sm font-bold text-navy">Request summary</h2>

            <div className="mt-3 border-b border-gray-100 pb-3">
                <p className="text-sm font-bold text-navy">{service?.title ?? service?.name ?? "Select a service"}</p>
                <p className="mt-0.5 text-xs text-gray-500">
                    {jobseeker?.name}
                    {jobseeker?.is_verified && " · Verified"}
                </p>
            </div>

            <dl className="space-y-2.5 border-b border-gray-100 py-3 text-xs">
                <div className="flex justify-between">
                    <dt className="text-gray-500">Provider rate</dt>
                    <dd className="font-semibold text-navy">
                        {service?.rate != null ? `${peso(service.rate)} / ${service.rate_unit ?? "job"}` : "—"}
                    </dd>
                </div>
                <div className="flex justify-between">
                    <dt className="text-gray-500">Quantity</dt>
                    <dd className="font-semibold text-navy">{quantity}</dd>
                </div>
                <div className="flex justify-between">
                    <dt className="text-gray-500">Estimated duration</dt>
                    <dd className="font-semibold text-navy">{durationText}</dd>
                </div>
                <div className="flex justify-between">
                    <dt className="text-gray-500">Service estimate</dt>
                    <dd className="font-semibold text-navy">{peso(estimate)}</dd>
                </div>
                <div className="flex justify-between">
                    <dt className="text-gray-500">Additional costs</dt>
                    <dd className="font-semibold text-navy">Not included</dd>
                </div>
            </dl>

            <div className="flex items-center justify-between py-4">
                <span className="text-sm text-gray-500">Estimated total</span>
                <span className="text-2xl font-bold text-primary">{peso(estimate)}</span>
            </div>

            <p className="rounded-lg bg-slate-50 p-3 text-[11px] leading-relaxed text-gray-500">
                Illustrative estimate based on the service and quantity. Additional costs require your approval.
            </p>
        </aside>
    );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function RequestService() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [params] = useSearchParams();

    const jobseekerId = params.get("jobseeker");
    const presetService = params.get("service");
    const presetDate = params.get("date");
    const presetTime = params.get("time");

    const [jobseeker, setJobseeker] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);

    const [step, setStep] = useState(1);
    const [form, setForm] = useState(INITIAL_FORM);
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState(null);
    const [showVerifyModal, setShowVerifyModal] = useState(false);
    const [sent, setSent] = useState(false);
    const [countdown, setCountdown] = useState(REDIRECT_SECONDS);

    const isVerified =
        user?.is_verified === true || user?.verification_status === "approved";
    const isPending = user?.verification_status === "pending";

    const set = (key, value) => {
        setForm((f) => ({ ...f, [key]: value }));
        setErrors((e) => ({ ...e, [key]: undefined }));
    };

    /* ---------- load the provider ---------- */
    useEffect(() => {
        if (!jobseekerId) {
            setLoadError("No jobseeker selected.");
            setLoading(false);
            return;
        }
        let ignore = false;
        (async () => {
            try {
                setLoading(true);
                const response = await api.get(`/public/jobseekers/${jobseekerId}`);
                if (ignore) return;
                const data = response.data;
                setJobseeker(data);

                const services = data?.services ?? [];
                const initial =
                    services.find((s) => String(s.id) === String(presetService)) ?? services[0];

                setForm((f) => ({
                    ...f,
                    serviceId: initial ? String(initial.id) : "",
                    contact: f.contact || user?.phone || "",
                    barangay: data?.barangay ?? "",
                    date: presetDate ?? "",
                    time: presetTime ?? "",
                }));
            } catch (err) {
                if (!ignore) setLoadError(err.message || "Unable to load this provider.");
            } finally {
                if (!ignore) setLoading(false);
            }
        })();
        return () => { ignore = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [jobseekerId]);

    /* ---------- derived data ---------- */
    const services = jobseeker?.services ?? [];
    const service = services.find((s) => String(s.id) === String(form.serviceId));
    const subcategoryOptions = getSubcategories(service);

    const quantity = Math.max(1, Number(form.quantity) || 1);
    const estimate = Number(service?.rate ?? 0) * quantity;
    const durationHours = parseDurationHours(service?.duration);
    const durationMin = Math.round(durationHours * 60);
    const durationText = service?.duration ?? "—";

    const coverage = useMemo(() => {
        const list = [...(jobseeker?.coverage ?? []), jobseeker?.barangay].filter(Boolean);
        return [...new Set(list)];
    }, [jobseeker]);

    const availabilityByDate = useMemo(() => {
        const map = {};
        (jobseeker?.availability ?? []).forEach((a) => {
            if (a?.date) map[a.date.slice(0, 10)] = a;
        });
        return map;
    }, [jobseeker]);

    // Next 14 days, laid out in weeks (Sun–Sat)
    const dateCells = useMemo(() => {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const cells = Array.from({ length: start.getDay() }, () => null);
        for (let i = 0; i < 14; i++) {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            cells.push({ date: d, iso: toISODate(d), isToday: i === 0 });
        }
        return cells;
    }, []);

    const timesFor = (iso) =>
        startTimes(buildTimeline(availabilityByDate[iso]), durationMin);

    const slotOptions = form.date ? timesFor(form.date) : [];
    const slotLabel = (t) => `${formatMinutes(t)} – ${formatMinutes(t + durationMin)}`;
    const selectedSlotLabel =
        form.date && form.time && toMinutes(form.time) != null
            ? `${prettyDate(form.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })} · ${slotLabel(toMinutes(form.time))}`
            : "—";

    // Drop a preset time that doesn't fit the chosen service/date
    useEffect(() => {
        if (!form.date || !form.time) return;
        const valid = timesFor(form.date).map(toTimeValue);
        if (!valid.includes(form.time)) setForm((f) => ({ ...f, time: "" }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.date, form.serviceId, jobseeker]);

    /* ---------- validation ---------- */
    const validateStep = (n) => {
        const e = {};
        if (n === 1) {
            if (!form.serviceId) e.serviceId = "Please choose a service.";
            if (subcategoryOptions.length > 0 && form.subcategories.length === 0) {
                e.subcategories = "Choose at least one subcategory.";
            }
            if (!(Number(form.quantity) >= 1)) e.quantity = "Enter a quantity of 1 or more.";
            if (form.details.trim().length < 10) e.details = "Describe the job in at least 10 characters.";
        }
        if (n === 2) {
            if (!form.barangay) e.barangay = "Choose a barangay.";
            if (!form.address.trim()) e.address = "Enter your house / street / landmark.";
            if (!/^(09|\+639)\d{9}$/.test(form.contact.replace(/\s|-/g, ""))) {
                e.contact = "Enter a valid mobile number, e.g. 0917 000 0000.";
            }
            if (!form.date) e.date = "Pick an available date.";
            else if (!form.time) e.time = "Choose a time slot.";
        }
        if (n === 3 && !form.agree) e.agree = "Please confirm before submitting.";
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const next = () => {
        if (validateStep(step)) {
            setStep((s) => s + 1);
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    };

    const back = () => {
        setErrors({});
        setStep((s) => s - 1);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const toggleSubcategory = (name) =>
        set(
            "subcategories",
            form.subcategories.includes(name)
                ? form.subcategories.filter((s) => s !== name)
                : [...form.subcategories, name]
        );

    /* ---------- success modal: count down, then open Hiring Requests ---------- */
    useEffect(() => {
        if (!sent) return;

        if (countdown <= 0) {
            navigate("/client/bookings", { replace: true, state: { submitted: true } });
            return;
        }

        const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
        return () => clearTimeout(timer);
    }, [sent, countdown, navigate]);

    /* ---------- submit ---------- */
    const submit = async () => {
        if (!validateStep(3)) return;
        if (!isVerified) {
            setShowVerifyModal(true);
            return;
        }

        const fields = {
            jobseeker_id: Number(jobseekerId),
            service_id: Number(form.serviceId),
            // Your existing endpoint requires a title; build one from the service + subcategories
            title: [service?.title ?? service?.name, form.subcategories.join(", ")]
                .filter(Boolean)
                .join(" – ")
                .slice(0, 150),
            description: form.details.trim(),
            subcategories: form.subcategories,
            quantity,
            is_urgent: form.urgent,
            details: form.details.trim(),
            barangay: form.barangay,
            address: form.address.trim(),
            contact_number: form.contact.replace(/\s|-/g, ""),
            instructions: form.instructions.trim() || null,
            scheduled_date: form.date,
            scheduled_time: form.time,
            scheduled_at: `${form.date} ${form.time}:00`,
            alt_date: form.altDate || null,
            alt_time: form.altTime || null,
            payment_method: form.payment,
            payment_note: form.paymentNote.trim() || null,
            estimated_total: estimate,
        };

        // JSON normally; multipart only when photos are attached
        let body = fields;
        if (form.photos.length > 0) {
            body = new FormData();
            Object.entries(fields).forEach(([key, value]) => {
                if (value == null) return;
                if (Array.isArray(value)) value.forEach((v) => body.append(`${key}[]`, v));
                else body.append(key, typeof value === "boolean" ? (value ? "1" : "0") : value);
            });
            form.photos.forEach((file) => body.append("photos[]", file));
        }

        try {
            setSubmitting(true);
            setSubmitError(null);
            await api.post("/requests", body);
            setCountdown(REDIRECT_SECONDS);
            setSent(true);
        } catch (err) {
            // Show every field the server complained about, not just the first message
            const fieldMessages = err?.errors ? Object.values(err.errors).flat().join(" ") : "";
            setSubmitError(
                fieldMessages || err.message || "We couldn't send your request. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    /* ---------- states ---------- */
    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <p className="text-sm font-medium text-gray-500">Loading request form...</p>
            </div>
        );
    }

    if (loadError || !jobseeker) {
        return (
            <div className="flex h-[50vh] flex-col items-center justify-center gap-4">
                <p className="text-lg font-bold text-red-500">{loadError || "Provider not found."}</p>
                <Link to="/client/search" className="text-sm font-semibold text-primary hover:underline">
                    Back to Jobseekers
                </Link>
            </div>
        );
    }

    /* ---------- steps ---------- */
    const stepOne = (
        <div className="space-y-5">
            <h2 className="text-base font-bold text-navy">Selected service</h2>

            <div>
                <FieldLabel required>Service</FieldLabel>
                <select
                    value={form.serviceId}
                    onChange={(e) => {
                        set("serviceId", e.target.value);
                        set("subcategories", []);
                    }}
                    className={inputCls}
                >
                    {services.length === 0 && <option value="">No services available</option>}
                    {services.map((s) => (
                        <option key={s.id} value={s.id}>
                            {s.title ?? s.name}
                        </option>
                    ))}
                </select>
                <p className="mt-1 text-[11px] text-gray-400">Each service has its own price and requirements.</p>
                <FieldError message={errors.serviceId} />
            </div>

            {subcategoryOptions.length > 0 && (
                <div>
                    <FieldLabel required>Subcategory (choose all that apply)</FieldLabel>
                    <div className="flex flex-wrap gap-2">
                        {subcategoryOptions.map((name) => {
                            const active = form.subcategories.includes(name);
                            return (
                                <button
                                    key={name}
                                    type="button"
                                    onClick={() => toggleSubcategory(name)}
                                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${active
                                        ? "border-primary bg-orange-50 text-primary"
                                        : "border-gray-300 bg-white text-navy hover:border-primary"
                                        }`}
                                >
                                    {name}
                                </button>
                            );
                        })}
                    </div>
                    <FieldError message={errors.subcategories} />
                </div>
            )}

            <div>
                <FieldLabel required>Quantity / number of units</FieldLabel>
                <input
                    type="number"
                    min="1"
                    value={form.quantity}
                    onChange={(e) => set("quantity", e.target.value)}
                    className={`${inputCls} max-w-40`}
                />
                <FieldError message={errors.quantity} />
            </div>

            <div>
                <FieldLabel required>Job details</FieldLabel>
                <textarea
                    rows={4}
                    value={form.details}
                    onChange={(e) => set("details", e.target.value)}
                    placeholder="Describe what needs to be done, e.g. Please clean two split-type ACs, one in the bedroom and one in the living room."
                    className={inputCls}
                />
                <FieldError message={errors.details} />
            </div>

            <div>
                <FieldLabel>Additional job details</FieldLabel>
                <button
                    type="button"
                    onClick={() => set("urgent", !form.urgent)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${form.urgent
                        ? "border-primary bg-orange-50 text-primary"
                        : "border-gray-300 bg-white text-navy hover:border-primary"
                        }`}
                >
                    Urgent request
                </button>
            </div>

            {/* Photos Upload */}
            <div>
                <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-sm font-medium text-gray-700">
                        Photos <span className="text-gray-400">(optional, up to 5)</span>
                    </label>
                    {form.photos.length > 0 && (
                        <span className="text-xs text-gray-500">{form.photos.length}/5</span>
                    )}
                </div>

                {/* Dropzone / Upload area */}
                <label
                    className={`
      flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed
      px-2 py-8 text-center transition
      ${form.photos.length >= 5
                            ? "cursor-not-allowed border-gray-200 bg-gray-50 opacity-60"
                            : "border-gray-300 bg-gray-50 hover:border-primary hover:bg-orange-50"
                        }
    `}
                >
                    <svg
                        className="mb-2 h-8 w-8 text-gray-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                    </svg>
                    <p className="text-sm font-medium text-gray-600">
                        {form.photos.length >= 5 ? "Maximum 5 photos reached" : "Click to upload photos"}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                        PNG, JPG up to 5MB each
                    </p>

                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={form.photos.length >= 5}
                        className="hidden"
                        onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            const remaining = 5 - form.photos.length;
                            const newFiles = files.slice(0, remaining);
                            set("photos", [...form.photos, ...newFiles]);
                            e.target.value = ""; // allow re-selecting same file
                        }}
                    />
                </label>

                {/* Selected photos preview */}
                {form.photos.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                        {form.photos.map((file, i) => {
                            const previewUrl = URL.createObjectURL(file);

                            return (
                                <div
                                    key={`${file.name}-${i}`}
                                    className="group relative aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-100"
                                >
                                    <img
                                        src={previewUrl}
                                        alt={file.name}
                                        className="h-full w-full object-cover"
                                        onLoad={() => URL.revokeObjectURL(previewUrl)} // clean up memory
                                    />

                                    {/* Overlay + remove button */}
                                    <div className="absolute inset-0 flex items-start justify-end bg-black/0 p-1.5 transition group-hover:bg-black/20">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                set(
                                                    "photos",
                                                    form.photos.filter((_, n) => n !== i)
                                                )
                                            }
                                            className="flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition hover:bg-red-500 group-hover:opacity-100"
                                            aria-label={`Remove ${file.name}`}
                                        >
                                            ✕
                                        </button>
                                    </div>

                                    {/* File name (optional) */}
                                    <div className="absolute bottom-0 left-0 right-0 truncate bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
                                        {file.name}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );

    const stepTwo = (
        <div className="space-y-6">
            <div>
                <h2 className="mb-3 text-base font-bold text-navy">Service address</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <FieldLabel required>Barangay</FieldLabel>
                        <select
                            value={form.barangay}
                            onChange={(e) => set("barangay", e.target.value)}
                            className={inputCls}
                        >
                            <option value="">Select barangay</option>
                            {coverage.map((b) => (
                                <option key={b} value={b}>{b}</option>
                            ))}
                        </select>
                        <p className="mt-1 text-[11px] text-gray-400">Only barangays this provider serves.</p>
                        <FieldError message={errors.barangay} />
                    </div>
                    <div>
                        <FieldLabel required>House / street / landmark</FieldLabel>
                        <input
                            value={form.address}
                            onChange={(e) => set("address", e.target.value)}
                            placeholder="Blk 5 Lot 12, near the elementary school"
                            className={inputCls}
                        />
                        <FieldError message={errors.address} />
                    </div>
                    <div>
                        <FieldLabel required>Contact number</FieldLabel>
                        <input
                            type="tel"
                            value={form.contact}
                            onChange={(e) => set("contact", e.target.value)}
                            placeholder="0917 000 0000"
                            className={inputCls}
                        />
                        <FieldError message={errors.contact} />
                    </div>
                </div>

                <div className="mt-4">
                    <FieldLabel>Access / special instructions (optional)</FieldLabel>
                    <textarea
                        rows={3}
                        value={form.instructions}
                        onChange={(e) => set("instructions", e.target.value)}
                        placeholder="Blue gate. Please call upon arrival."
                        className={inputCls}
                    />
                </div>
            </div>

            <div>
                <h2 className="mb-3 text-base font-bold text-navy">Preferred schedule</h2>
                <FieldLabel>Available dates</FieldLabel>

                <div className="grid grid-cols-7 gap-1.5 text-center">
                    {WEEKDAYS.map((d) => (
                        <div key={d} className="rounded bg-slate-100 py-1 text-[10px] font-semibold text-gray-400">{d}</div>
                    ))}
                    {dateCells.map((cell, i) => {
                        if (!cell) return <div key={`b-${i}`} />;
                        const times = cell.isToday ? [] : timesFor(cell.iso);
                        const selectable = times.length > 0;
                        const selected = form.date === cell.iso;
                        return (
                            <button
                                key={cell.iso}
                                type="button"
                                disabled={!selectable}
                                onClick={() => {
                                    set("date", cell.iso);
                                    set("time", "");
                                }}
                                className={`rounded-md border px-1 py-2 text-xs transition ${selected
                                    ? "border-primary bg-orange-50 text-primary"
                                    : selectable
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-400"
                                        : "cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300"
                                    }`}
                            >
                                <span className="block font-semibold">{cell.date.getDate()}</span>
                                <span className="block text-[9px]">
                                    {cell.date.toLocaleDateString("en-US", { month: "short" })}
                                </span>
                            </button>
                        );
                    })}
                </div>
                <p className="mt-2 text-[11px] text-gray-400">Next 14 days · provider confirmation required.</p>
                <FieldError message={errors.date} />

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <FieldLabel required>Available time slot</FieldLabel>
                        <select
                            value={form.time}
                            disabled={!form.date}
                            onChange={(e) => set("time", e.target.value)}
                            className={`${inputCls} disabled:bg-gray-50 disabled:text-gray-400`}
                        >
                            <option value="">{form.date ? "Select a time slot" : "Pick a date first"}</option>
                            {slotOptions.map((t) => (
                                <option key={t} value={toTimeValue(t)}>{slotLabel(t)}</option>
                            ))}
                        </select>
                        <FieldError message={errors.time} />
                    </div>

                    <div>
                        <FieldLabel>Alternative schedule (optional)</FieldLabel>
                        <div className="flex gap-2">
                            <input
                                type="date"
                                value={form.altDate}
                                min={toISODate(new Date())}
                                onChange={(e) => set("altDate", e.target.value)}
                                className={inputCls}
                            />
                            <input
                                type="time"
                                value={form.altTime}
                                onChange={(e) => set("altTime", e.target.value)}
                                className={`${inputCls} max-w-32.5`}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div>
                <h2 className="mb-3 text-base font-bold text-navy">Payment</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <FieldLabel>Payment method</FieldLabel>
                        <select
                            value={form.payment}
                            onChange={(e) => set("payment", e.target.value)}
                            className={inputCls}
                        >
                            {PAYMENT_METHODS.map((p) => (
                                <option key={p} value={p}>{p}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <FieldLabel>Payment note (optional)</FieldLabel>
                        <input
                            value={form.paymentNote}
                            onChange={(e) => set("paymentNote", e.target.value)}
                            placeholder="e.g. GCash number to send to"
                            className={inputCls}
                        />
                    </div>
                </div>
            </div>
        </div>
    );

    const reviewRows = [
        ["Provider", jobseeker.name],
        ["Service", service?.title ?? service?.name ?? "—"],
        ["Job details", form.details.trim()],
        [
            "Quantity",
            `${quantity}${form.subcategories.length ? ` · ${form.subcategories.join(", ")}` : ""}${form.urgent ? " · Urgent" : ""}`,
        ],
        ["Address", `${form.address.trim()}, ${form.barangay}, Santa Maria, Bulacan`],
        ["Contact", form.contact],
        ["Special instructions", form.instructions.trim() || "—"],
        ["Preferred schedule", selectedSlotLabel],
        ...(form.altDate
            ? [["Alternative schedule", `${prettyDate(form.altDate)}${form.altTime ? ` · ${formatMinutes(toMinutes(form.altTime))}` : ""}`]]
            : []),
        ["Payment", form.payment],
        ["Payment note", form.paymentNote.trim() || "—"],
        ["Estimate", peso(estimate)],
    ];

    const stepThree = (
        <div>
            <h2 className="mb-3 text-base font-bold text-navy">Review before sending</h2>

            <dl className="space-y-2 text-sm">
                {reviewRows.map(([label, value]) => (
                    <div key={label} className="grid grid-cols-3 gap-3">
                        <dt className="text-gray-500">{label}</dt>
                        <dd className="col-span-2 wrap-break-word font-semibold text-navy">{value}</dd>
                    </div>
                ))}
                {form.photos.length > 0 && (
                    <div className="grid grid-cols-3 gap-3">
                        <dt className="text-gray-500">Photos</dt>
                        <dd className="col-span-2 font-semibold text-navy">{form.photos.length} attached</dd>
                    </div>
                )}
            </dl>

            <label className="mt-5 flex cursor-pointer items-start gap-2 border-t border-gray-100 pt-4 text-xs text-gray-600">
                <input
                    type="checkbox"
                    checked={form.agree}
                    onChange={(e) => set("agree", e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#ff4d00]"
                />
                <span>
                    I understand this is a service request. The provider must confirm availability and the final
                    quotation before the booking is confirmed.
                </span>
            </label>
            <FieldError message={errors.agree} />
            {submitError && <p className="mt-3 text-sm text-red-500">{submitError}</p>}
        </div>
    );

    return (
        <div className="flex flex-col space-y-4 px-4 pb-20 lg:px-0">
            <Link
                to={`/client/jobseekers/${jobseekerId}`}
                className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
                <ChevronLeftIcon className="h-4 w-4" />
                Back to jobseeker profile
            </Link>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
                <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                    <h1 className="text-2xl font-bold text-navy">Request a service</h1>
                    <p className="mt-1 text-xs text-gray-500">
                        Your request is not confirmed until the schedule and quotation are approved.
                    </p>

                    <Stepper step={step} />

                    <div className="mt-6">
                        {step === 1 && stepOne}
                        {step === 2 && stepTwo}
                        {step === 3 && stepThree}
                    </div>

                    <div className="mt-8 flex items-center justify-between border-t border-gray-100 pt-5">
                        {step === 1 ? (
                            <button
                                type="button"
                                onClick={() => navigate(`/client/jobseekers/${jobseekerId}`)}
                                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-gray-50"
                            >
                                <ChevronLeftIcon className="h-4 w-4" />
                                Back to profile
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={back}
                                disabled={submitting}
                                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-gray-50 disabled:opacity-50"
                            >
                                <ChevronLeftIcon className="h-4 w-4" />
                                Previous step
                            </button>
                        )}

                        {step < 3 ? (
                            <button
                                type="button"
                                onClick={next}
                                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
                            >
                                Continue →
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={submit}
                                disabled={submitting}
                                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
                            >
                                {submitting ? "Sending..." : "Submit service request →"}
                            </button>
                        )}
                    </div>
                </section>

                <Summary
                    jobseeker={jobseeker}
                    service={service}
                    quantity={quantity}
                    durationText={durationText}
                    estimate={estimate}
                />
            </div>

            {/* Success modal */}
            {sent && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="request-sent-title"
                        className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-white p-6 text-center shadow-2xl"
                    >
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
                            <svg
                                className="h-9 w-9 text-emerald-600"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2.5}
                                aria-hidden="true"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                        </div>

                        <h3 id="request-sent-title" className="mt-4 text-lg font-bold text-navy">
                            Request sent!
                        </h3>
                        <p className="mt-2 text-sm text-gray-500">
                            Your hiring request was sent to{" "}
                            <span className="font-semibold text-navy">{jobseeker.name}</span>. They will confirm
                            availability and the final quotation before the booking is confirmed.
                        </p>

                        <p className="mt-4 text-xs text-gray-400">
                            Taking you to your hiring requests in {countdown}s...
                        </p>
                        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-gray-100">
                            <div
                                className="h-full rounded-full bg-emerald-500 transition-all duration-1000 ease-linear"
                                style={{ width: `${((REDIRECT_SECONDS - countdown) / REDIRECT_SECONDS) * 100}%` }}
                            />
                        </div>

                        <button
                            type="button"
                            onClick={() => navigate("/client/bookings", { replace: true, state: { submitted: true } })}
                            className="mt-5 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
                        >
                            View my hiring requests
                        </button>
                    </div>
                </div>
            )}

            <VerifyRequiredModal
                open={showVerifyModal}
                onClose={() => setShowVerifyModal(false)}
                pending={isPending}
            />
        </div>
    );
}