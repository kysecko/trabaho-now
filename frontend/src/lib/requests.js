import { parseDurationHours } from "./schedule";

// Turns a service request from the API into the flat shape the Booking
// Requests screens render. The raw API fields are spread FIRST so the
// cleaned values below always win (client/service come back as objects
// like { id, name }, which React cannot render as text).

const localKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// 510 -> { text: "8:30", suffix: "AM" }  (minutes hidden when :00 unless `full`)
const clock = (totalMin, full = false) => {
  const mins = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const h12 = h % 12 || 12;
  return {
    text: m === 0 && !full ? String(h12) : `${h12}:${String(m).padStart(2, "0")}`,
    suffix: h >= 12 ? "PM" : "AM",
  };
};

// "8–10 AM", "11 AM – 1 PM", or with full minutes "8:00–10:00 AM"
export function formatRange(startDate, hours, full = false) {
  const start = startDate.getHours() * 60 + startDate.getMinutes();
  const end = start + Math.round(hours * 60);
  const a = clock(start, full);
  const b = clock(end, full);
  return a.suffix === b.suffix
    ? `${a.text}–${b.text} ${b.suffix}`
    : `${a.text} ${a.suffix} – ${b.text} ${b.suffix}`;
}

export function normalizeRequest(r) {
  // The API sends ISO timestamps in UTC; build date/time in the viewer's local time
  const when = r.scheduled_at ? new Date(r.scheduled_at) : null;
  const created = r.created_at ? new Date(r.created_at) : null;
  const hours = parseDurationHours(r.service?.duration);

  return {
    ...r,
    status: r.status ?? "pending",
    reason: typeof r.decline_reason === "string" ? r.decline_reason : "",
    client: typeof r.client === "string" ? r.client : (r.client?.name ?? "Client"),
    clientId: r.client_id ?? r.client?.id ?? null,
    job: r.title ?? r.service?.name ?? "Service",
    serviceName: r.service?.name ?? r.title ?? "Service",
    date: localKey(when ?? new Date()),
    time: when ? formatRange(when, hours) : "TBD",
    timeLong: when ? `${formatRange(when, hours, true)} (${hours} hr${hours === 1 ? "" : "s"})` : "TBD",
    location: r.barangay ? `Brgy. ${r.barangay}` : (r.address ?? ""),
    address: r.address ?? "",
    budget: Number(r.agreed_rate ?? 0),
    message: r.description ?? "",
    severity: r.is_urgent ? "emergency" : "scheduled",
    quantity: r.quantity ?? 1,
    subcategories: Array.isArray(r.subcategory_list) ? r.subcategory_list : [],
    instructions: r.instructions ?? "",
    paymentMethod: r.payment_method ?? "",
    contactNumber: r.contact_number ?? "",
    photos: Array.isArray(r.photo_urls) ? r.photo_urls : [],
    receivedMinsAgo: created ? Math.max(0, Math.floor((Date.now() - created.getTime()) / 60000)) : 0,
    conflict: null,
  };
}