// Turns a service request from the API into the flat shape the
// Booking Requests cards render. The raw API fields are spread FIRST so
// the cleaned values below always win (client/service come back as
// objects like { id, name }, which React cannot render as text).

const localKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function normalizeRequest(r) {
  // The API sends ISO timestamps in UTC; build the date/time in the viewer's local time
  const when = r.scheduled_at ? new Date(r.scheduled_at) : null;
  const created = r.created_at ? new Date(r.created_at) : null;

  return {
    ...r,
    status: r.status ?? "pending",
    reason: typeof r.decline_reason === "string" ? r.decline_reason : "",
    client: typeof r.client === "string" ? r.client : (r.client?.name ?? "Client"),
    job: r.title ?? r.service?.name ?? "Service",
    date: localKey(when ?? new Date()),
    time: when
      ? when.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })
      : "TBD",
    location: [r.address, r.barangay].filter(Boolean).join(", "),
    budget: Number(r.agreed_rate ?? 0),
    message: r.description ?? "",
    severity: r.is_urgent ? "emergency" : "scheduled",
    receivedMinsAgo: created ? Math.max(0, Math.floor((Date.now() - created.getTime()) / 60000)) : 0,
    conflict: null,
  };
}