import { useCallback, useEffect, useRef, useState } from "react";
import {
  WrenchScrewdriverIcon,
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { useVerificationStatus } from "../../hooks/useVerificationStatus";
import LockedState from "../../components/ui/dashboard/LockedState";
import ModalShell from "../../components/ui/jobseeker/ModalShell";
import myServices from "../../api/myServices";

/* Same categories as the tags on Find Jobseekers, so client filters match.
   The API sends the official list; this is only a fallback. */
const FALLBACK_CATEGORIES = [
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

const RATE_UNITS = [
  { value: "job", label: "per job" },
  { value: "call", label: "per call" },
  { value: "hour", label: "per hour" },
  { value: "day", label: "per day" },
];

const MAX_DESC = 300;

const EMPTY_FORM = {
  title: "",
  category: "",
  description: "",
  rate: "",
  rateUnit: "job",
  duration: "",
  includes: "",
  active: true,
};

const peso = (n) => `₱${Number(n).toLocaleString("en-PH")}`;
const unitLabel = (u) => RATE_UNITS.find((r) => r.value === u)?.label ?? `per ${u}`;

/* API <-> form shape */
const fromApi = (s) => ({
  id: s.id,
  title: s.title ?? "",
  category: s.category ?? "",
  description: s.description ?? "",
  rate: s.rate,
  rateUnit: s.rate_unit ?? "job",
  duration: s.duration ?? "",
  includes: s.includes ?? "",
  active: s.is_active !== false,
  requests: s.requests_count ?? 0,
  completed: s.completed_count ?? 0,
});

const toApi = (f) => ({
  title: f.title.trim(),
  category: f.category,
  description: f.description.trim() || null,
  rate: Number(f.rate),
  rate_unit: f.rateUnit,
  duration: f.duration.trim() || null,
  includes: f.includes.trim() || null,
  is_active: f.active,
});

/* Laravel validation errors -> { field: "message" } in the form's field names */
const API_TO_FORM = { rate_unit: "rateUnit", is_active: "active" };
const mapErrors = (errors = {}) =>
  Object.fromEntries(
    Object.entries(errors).map(([key, msgs]) => [API_TO_FORM[key] ?? key, Array.isArray(msgs) ? msgs[0] : msgs])
  );

/* ---------------------------- service card --------------------------- */
function ServiceCard({ service: s, onEdit, onView }) {
  return (
    <article className={`rounded-2xl border bg-white p-5 shadow-sm ${s.active ? "border-gray-200" : "border-dashed border-gray-300"}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-lg font-bold text-navy">{s.title}</h3>
          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">{s.category}</span>
          {!s.active && (
            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold text-gray-500">Hidden from clients</span>
          )}
        </div>
        <p className={`mt-1 line-clamp-2 text-sm ${s.description ? "text-gray-600" : "italic text-muted"}`}>
          {s.description || "No description yet. Add one so clients know what to expect."}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-gray-100 pt-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <p className="text-xl font-extrabold text-navy">
            {peso(s.rate)} <span className="text-sm font-medium text-muted">{unitLabel(s.rateUnit)}</span>
          </p>
          {s.duration && (
            <p className="inline-flex items-center gap-1 text-sm text-gray-600">
              <ClockIcon className="h-4 w-4 text-muted" /> {s.duration}
            </p>
          )}
          <dl className="flex gap-5 text-sm">
            <div>
              <dt className="text-xs text-muted">Requests</dt>
              <dd className="font-bold text-navy">{s.requests}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Completed</dt>
              <dd className="font-bold text-navy">{s.completed}</dd>
            </div>
          </dl>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onView(s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-navy transition hover:bg-gray-50"
          >
            <EyeIcon className="h-4 w-4" /> Preview
          </button>
          <button
            type="button"
            onClick={() => onEdit(s)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-2 text-sm font-semibold text-white transition hover:bg-navy-2"
          >
            <PencilSquareIcon className="h-4 w-4" /> Edit
          </button>
        </div>
      </div>
    </article>
  );
}

/* ----------------------------- preview ------------------------------- */
function PreviewModal({ service: s, onClose }) {
  return (
    <ModalShell
      onClose={onClose}
      title="How clients see this service"
      subtitle="This is shown on your profile and when clients request you."
      footer={
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className="rounded-xl bg-primary px-8 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover">
            Close
          </button>
        </div>
      }
    >
      <div className="mt-2 rounded-xl border border-gray-200 p-4">
        <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">{s.category}</span>
        <div className="mt-3 flex items-start justify-between gap-2">
          <h3 className="font-bold text-navy">{s.title}</h3>
          <span className="shrink-0 font-bold text-primary">{peso(s.rate)}</span>
        </div>
        {s.description && <p className="mt-2 text-xs leading-relaxed text-gray-500">{s.description}</p>}
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-500">
          <span className="rounded-md border border-gray-200 px-2 py-0.5">{unitLabel(s.rateUnit)}</span>
          {s.duration && (
            <span className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2 py-0.5">
              <ClockIcon className="h-3 w-3" /> {s.duration}
            </span>
          )}
        </div>
        {s.includes && (
          <p className="mt-3 text-xs text-gray-600">
            <span className="font-semibold text-navy">Includes:</span> {s.includes}
          </p>
        )}
      </div>
      {!s.active && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
          This service is hidden, so clients can't see it right now.
        </p>
      )}
    </ModalShell>
  );
}

/* ---------------------------- add / edit ----------------------------- */
function ServiceModal({ service, categories, onClose, onSave, onDelete }) {
  const editing = Boolean(service);
  const [form, setForm] = useState(() => (service ? { ...service, rate: String(service.rate) } : EMPTY_FORM));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 3) e.title = "Give your service a title (at least 3 characters).";
    if (!form.category) e.category = "Choose the category that fits best.";
    if (!(Number(form.rate) > 0)) e.rate = "Enter a rate greater than ₱0.";
    if (form.description.length > MAX_DESC) e.description = `Keep it under ${MAX_DESC} characters.`;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Runs a save/delete call and shows the server's messages if it fails
  const run = async (action) => {
    try {
      setSaving(true);
      setFormError(null);
      await action();
    } catch (err) {
      const fieldErrors = mapErrors(err?.errors);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        setFormError(err?.message || "Something went wrong. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const submit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    run(() => onSave(form));
  };

  const field =
    "w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-gray-800 focus-visible:outline-2 focus-visible:outline-primary";
  const border = (name) => (errors[name] ? "border-red-400" : "border-gray-300");
  const label = "mb-1 block text-sm font-semibold text-navy";
  const err = (name) =>
    errors[name] ? <p className="mt-1 text-xs font-semibold text-red-600">{errors[name]}</p> : null;

  return (
    <ModalShell
      onClose={onClose}
      maxWidth="max-w-xl"
      title={editing ? "Edit service" : "Add a service"}
      subtitle="This is what clients see when they find you."
      footer={
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="service-form"
            disabled={saving}
            className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? "Saving..." : editing ? "Save changes" : "Add service"}
          </button>
        </div>
      }
    >
      <form id="service-form" onSubmit={submit} noValidate className="mt-2">
        <div>
          <label htmlFor="svc-title" className={label}>Service title</label>
          <input
            id="svc-title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Aircon cleaning and repair"
            maxLength={60}
            aria-invalid={Boolean(errors.title)}
            className={`${field} ${border("title")}`}
          />
          {err("title")}
        </div>

        <div className="mt-4">
          <label htmlFor="svc-category" className={label}>Category</label>
          <select
            id="svc-category"
            value={form.category}
            onChange={(e) => set("category", e.target.value)}
            aria-invalid={Boolean(errors.category)}
            className={`${field} ${border("category")}`}
          >
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {err("category")}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="svc-rate" className={label}>Rate (₱)</label>
            <input
              id="svc-rate"
              type="number"
              inputMode="numeric"
              min="1"
              value={form.rate}
              onChange={(e) => set("rate", e.target.value)}
              placeholder="800"
              aria-invalid={Boolean(errors.rate)}
              className={`${field} ${border("rate")}`}
            />
            {err("rate")}
          </div>
          <div>
            <label htmlFor="svc-unit" className={label}>Charged</label>
            <select
              id="svc-unit"
              value={form.rateUnit}
              onChange={(e) => set("rateUnit", e.target.value)}
              className={`${field} border-gray-300`}
            >
              {RATE_UNITS.map((u) => (
                <option key={u.value} value={u.value}>{u.label}</option>
              ))}
            </select>
            {err("rateUnit")}
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="svc-duration" className={label}>
            Estimated duration <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="svc-duration"
            value={form.duration}
            onChange={(e) => set("duration", e.target.value)}
            placeholder="e.g. 1–2 hrs"
            maxLength={30}
            className={`${field} ${border("duration")}`}
          />
          <p className="mt-1 text-[11px] text-muted">Clients use this to pick a time slot that fits.</p>
          {err("duration")}
        </div>

        <div className="mt-4">
          <div className="flex items-baseline justify-between">
            <label htmlFor="svc-desc" className={label}>Description <span className="font-normal text-muted">(optional)</span></label>
            <span className={`text-xs ${form.description.length > MAX_DESC ? "font-bold text-red-600" : "text-muted"}`}>
              {form.description.length}/{MAX_DESC}
            </span>
          </div>
          <textarea
            id="svc-desc"
            rows={3}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="What you do, what tools you bring, areas you cover."
            aria-invalid={Boolean(errors.description)}
            className={`${field} ${border("description")}`}
          />
          {err("description")}
        </div>

        <div className="mt-4">
          <label htmlFor="svc-includes" className={label}>
            What's included <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="svc-includes"
            value={form.includes}
            onChange={(e) => set("includes", e.target.value)}
            placeholder="e.g. Initial assessment and minor labor within agreed scope"
            maxLength={300}
            className={`${field} ${border("includes")}`}
          />
          {err("includes")}
        </div>

        {/* Visibility */}
        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-gray-50 p-3">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => set("active", e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#ff4d00]"
          />
          <span className="text-sm">
            <span className="font-semibold text-navy">Show this service to clients</span>
            <span className="block text-xs text-muted">Turn off to hide it without deleting it.</span>
          </span>
        </label>

        {/* Preview */}
        <div className="mt-4">
          <p className="mb-1 text-xs font-semibold text-muted">How clients see it</p>
          <div className="rounded-xl bg-gray-50 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-navy">{form.title.trim() || "Your service title"}</span>
              {form.category && (
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary">{form.category}</span>
              )}
            </div>
            <p className="mt-0.5 text-sm font-semibold text-navy">
              {Number(form.rate) > 0 ? peso(form.rate) : "₱0"}{" "}
              <span className="font-medium text-muted">{unitLabel(form.rateUnit)}</span>
            </p>
          </div>
        </div>

        {formError && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{formError}</p>}

        {/* Delete */}
        {editing && (
          <div className="mt-5 border-t border-gray-100 pt-4">
            {confirmDelete ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 p-3">
                <p className="text-sm font-semibold text-red-700">Delete this service? Clients won’t be able to find it.</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setConfirmDelete(false)} disabled={saving} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700">
                    Keep
                  </button>
                  <button
                    type="button"
                    onClick={() => run(() => onDelete(service))}
                    disabled={saving}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {saving ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600 hover:text-red-700"
              >
                <TrashIcon className="h-4 w-4" /> Delete service
              </button>
            )}
          </div>
        )}
      </form>
    </ModalShell>
  );
}

/* -------------------------------- page ------------------------------- */
export default function MyJobPost() {
  const { isVerified } = useVerificationStatus();

  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [modal, setModal] = useState(null); // null | "new" | service object
  const [previewing, setPreviewing] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await myServices.list();
      setServices((res?.data ?? []).map(fromApi));
      if (res?.categories?.length) setCategories(res.categories);
    } catch (e) {
      setLoadError(e.message || "Couldn't load your services.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isVerified) load();
  }, [isVerified, load]);

  if (!isVerified) {
    return (
      <LockedState
        icon={WrenchScrewdriverIcon}
        title="Services are locked"
        text="Verify your identity to create service posts and appear in client searches."
      />
    );
  }

  const notify = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3500);
  };

  // These throw on failure so the modal can show the server's error messages
  const save = async (form) => {
    const payload = toApi(form);
    const res = form.id ? await myServices.update(form.id, payload) : await myServices.create(payload);
    const saved = fromApi(res.data);

    setServices((list) => (form.id ? list.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...list]));
    setModal(null);
    notify(form.id ? "Service updated." : "Service added.");
  };

  const remove = async (s) => {
    const res = await myServices.remove(s.id);

    if (res?.deactivated) {
      setServices((list) => list.map((x) => (x.id === s.id ? { ...x, active: false } : x)));
    } else {
      setServices((list) => list.filter((x) => x.id !== s.id));
    }
    setModal(null);
    notify(res?.message || "Service deleted.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">My Services</h1>
          <p className="mt-1 text-sm text-muted">
            {loading
              ? "Loading your services…"
              : services.length === 0
                ? "Add the services you offer so clients can find you."
                : `${services.length} service${services.length === 1 ? "" : "s"} posted`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal("new")}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover"
        >
          <PlusIcon className="h-5 w-5" /> Add service
        </button>
      </div>

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{loadError}</span>
          <button type="button" onClick={load} className="font-semibold underline">Try again</button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-muted">Loading…</div>
      ) : services.length === 0 && !loadError ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <WrenchScrewdriverIcon className="mx-auto h-12 w-12 text-gray-300" />
          <p className="mt-3 font-bold text-navy">No services yet</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted">
            Post what you do and your rate. Verified clients nearby will be able to find and book you.
          </p>
          <button
            type="button"
            onClick={() => setModal("new")}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover"
          >
            <PlusIcon className="h-5 w-5" /> Add your first service
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {services.map((s) => (
            <ServiceCard key={s.id} service={s} onEdit={setModal} onView={setPreviewing} />
          ))}
        </div>
      )}

      {modal && (
        <ServiceModal
          service={modal === "new" ? null : modal}
          categories={categories}
          onClose={() => setModal(null)}
          onSave={save}
          onDelete={remove}
        />
      )}

      {previewing && <PreviewModal service={previewing} onClose={() => setPreviewing(null)} />}

      <div
        role="status"
        className={`pointer-events-none fixed bottom-6 left-1/2 z-90 max-w-[92vw] -translate-x-1/2 rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-opacity ${
          toast ? "opacity-100" : "opacity-0"
        }`}
      >
        {toast}
      </div>
    </div>
  );
}