import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  MapPinIcon,
  CalendarDaysIcon,
  PlusIcon,
  XMarkIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";

const MOCK_EVENTS = [
  { id: 1, offset: -2, title: "Repaint gate", client: "Rosa Dizon", time: "9:00 AM", type: "scheduled", location: "Brgy. Muzon" },
  { id: 2, offset: 0, title: "Install ceiling fan", client: "Pedro Reyes", time: "1:00 PM", type: "scheduled", location: "Brgy. Citrus" },
  { id: 3, offset: 1, title: "Fix leaking roof", client: "Maria Santos", time: "8:00 AM", type: "emergency", location: "Brgy. Muzon" },
  { id: 4, offset: 3, title: "Roof warranty check", client: "Maria Santos", time: "9:00 AM", type: "backjob", location: "Brgy. Muzon" },
  { id: 5, offset: 3, title: "Aircon cleaning", client: "Ana Lim", time: "2:00 PM", type: "scheduled", location: "Brgy. Graceville" },
  { id: 6, offset: 4, title: "Replace faucet", client: "Jun Pascual", time: "10:00 AM", type: "scheduled", location: "Brgy. Kaypian" },
  { id: 7, offset: 12, title: "Wiring inspection", client: "Carla Mendoza", time: "11:00 AM", type: "scheduled", location: "Brgy. Minuyan" },
];

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* Availability / day status */
const STATUS = {
  available: {
    label: "AVAILABLE",
    short: "Available",
    cell: "bg-emerald-50",
    pill: "bg-emerald-100 text-emerald-700",
    bar: "bg-emerald-500",
    text: "text-emerald-700",
    active: "border-emerald-500 bg-emerald-50 text-emerald-700",
  },
  booked: {
    label: "BOOKED",
    short: "Booked",
    cell: "bg-slate-800/5",
    pill: "bg-slate-800 text-white",
    bar: "bg-slate-800",
    text: "text-slate-800",
    active: "border-slate-800 bg-slate-100 text-slate-800",
  },
  unavailable: {
    label: "UNAVAILABLE",
    short: "Unavailable",
    cell: "bg-slate-100",
    pill: "bg-slate-200 text-slate-600",
    bar: "bg-slate-400",
    text: "text-slate-600",
    active: "border-slate-400 bg-slate-100 text-slate-700",
  },
  completed: {
    label: "COMPLETED",
    short: "Completed",
    cell: "bg-orange-50",
    pill: "bg-orange-100 text-orange-700",
    bar: "bg-orange-500",
    text: "text-orange-700",
    active: "border-orange-500 bg-orange-50 text-orange-700",
  },
};
const STATUS_KEYS = ["available", "booked", "unavailable", "completed"];

const TYPES = {
  scheduled: { label: "Scheduled", border: "border-blue-500", dot: "bg-blue-500", badge: null },
  emergency: { label: "Emergency", border: "border-red-500", dot: "bg-red-500", badge: "bg-red-100 text-red-700" },
  backjob: { label: "Back-job", border: "border-amber-500", dot: "bg-amber-500", badge: "bg-amber-100 text-amber-700" },
};

const DEFAULT_START = "08:00";
const DEFAULT_END = "17:00";

/* helpers */
const pad = (n) => String(n).padStart(2, "0");
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => {
  const x = startOfDay(d);
  x.setDate(x.getDate() + n);
  return x;
};
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toMinutes = (t = "") => {
  const m = t.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) {
    const [h, min] = t.split(":").map(Number);
    return (h || 0) * 60 + (min || 0);
  }
  return ((+m[1] % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + +m[2];
};
const fmtTime = (t) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${pad(m || 0)} ${h >= 12 ? "PM" : "AM"}`;
};
const dayLabel = (d, today) => {
  const diff = Math.round((startOfDay(d) - today) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return d.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
};

/* ---------- page ---------- */
export default function JobseekerCalendar({ events = null, onViewDetails, onScheduleChange }) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const todayKey = toKey(today);

  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(today);
  const [view, setView] = useState("month"); // month | week | day
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const noticeTimer = useRef(null);
  const panelRef = useRef(null);

  // schedule slots: { "2026-11-05": [ { id, start, end, note, buffer } ] }
  const [slots, setSlots] = useState(() => ({
    [toKey(addDays(today, 2))]: [
      { id: "s1", start: "08:00", end: "12:00", note: "Standard (Buffer 30m)" },
      { id: "s2", start: "13:00", end: "17:00", note: "Standard (Buffer 15m)" },
    ],
    [toKey(addDays(today, 5))]: [
      { id: "s3", start: "08:00", end: "12:00", note: "Morning only" },
    ],
  }));

  // day-level status override (booked / unavailable / completed) when no jobs
  const [dayStatus, setDayStatusMap] = useState({});

  useEffect(() => () => clearTimeout(noticeTimer.current), []);
  const notify = (msg) => {
    setNotice(msg);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 2600);
  };

  const eventsByDay = useMemo(() => {
    const source =
      events ??
      MOCK_EVENTS.map((e) => ({ ...e, date: toKey(addDays(today, e.offset)) }));
    const map = {};
    source.forEach((e) => (map[e.date] ||= []).push(e));
    Object.values(map).forEach((list) =>
      list.sort((a, b) => toMinutes(a.time) - toMinutes(b.time))
    );
    return map;
  }, [events, today]);

  const effectiveStatus = (key) => {
    if (eventsByDay[key]?.length) return "booked";
    if (dayStatus[key]) return dayStatus[key];
    if (slots[key]?.length) return "available";
    return null;
  };

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const lead = first.getDay();
    const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const total = Math.ceil((lead + length) / 7) * 7;
    return Array.from({ length: total }, (_, i) => addDays(first, i - lead));
  }, [month]);

  const upcoming = useMemo(
    () =>
      Object.entries(eventsByDay)
        .filter(([k]) => k >= todayKey)
        .sort(([a], [b]) => a.localeCompare(b))
        .flatMap(([k, list]) => list.map((e) => ({ ...e, key: k })))
        .slice(0, 5),
    [eventsByDay, todayKey]
  );

  const selKey = toKey(selected);
  const selEvents = eventsByDay[selKey] ?? [];
  const selSlots = slots[selKey] ?? [];
  const selStatus = effectiveStatus(selKey);
  const selPast = selected < today;

  const selectDay = (d) => {
    setSelected(d);
    if (d.getMonth() !== month.getMonth() || d.getFullYear() !== month.getFullYear()) {
      setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    }
  };

  const shiftMonth = (n) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  const goToday = () => {
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(today);
  };

  const deleteSlot = (slotId) => {
    setSlots((prev) => {
      const next = { ...prev };
      next[selKey] = (next[selKey] || []).filter((s) => s.id !== slotId);
      if (next[selKey].length === 0) delete next[selKey];
      onScheduleChange?.(next);
      return next;
    });
    notify("Availability slot removed.");
  };

  const monthLabel = month.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">
            My Calendar — {monthLabel}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Select a date to add availability or mark time off. Accepted jobs
            block their time; pending requests do not.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover"
        >
          <PlusIcon className="h-4 w-4" />
          Add Availability
        </button>
      </div>

      {/* Nav + view switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold text-navy hover:bg-gray-50"
          >
            <ChevronLeftIcon className="inline h-4 w-4" /> Prev
          </button>
          <button
            type="button"
            onClick={goToday}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold text-navy hover:bg-gray-50"
          >
            Today (
            {today.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
            )
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold text-navy hover:bg-gray-50"
          >
            Next <ChevronRightIcon className="inline h-4 w-4" />
          </button>
          <span className="ml-2 text-sm font-bold text-navy">{monthLabel}</span>
        </div>

        <div className="flex rounded-lg border border-gray-200 bg-white p-0.5">
          {["month", "week", "day"].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-md px-3 py-1.5 text-xs font-bold capitalize transition ${
                view === v
                  ? "bg-navy text-white"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {STATUS_KEYS.map((k) => (
          <span
            key={k}
            className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${STATUS[k].pill}`}
          >
            {STATUS[k].label}
          </span>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        {/* Calendar grid */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50">
            {WEEKDAYS.map((d) => (
              <div
                key={d}
                className="py-2.5 text-center text-xs font-semibold text-muted"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {cells.map((d) => {
              const key = toKey(d);
              const inMonth = d.getMonth() === month.getMonth();
              const evs = inMonth ? eventsByDay[key] ?? [] : [];
              const daySlots = inMonth ? slots[key] ?? [] : [];
              const status = inMonth ? effectiveStatus(key) : null;
              const st = status ? STATUS[status] : null;
              const isToday = key === todayKey;
              const isSel = key === selKey;
              const past = d < today;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => selectDay(d)}
                  className={`relative flex min-h-18 flex-col gap-1 border-b border-r border-gray-100 p-1.5 text-left transition md:min-h-24 md:p-2 ${
                    !inMonth
                      ? "bg-gray-50"
                      : st
                      ? st.cell
                      : "bg-white"
                  } ${
                    isSel
                      ? "z-10 ring-2 ring-inset ring-primary"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                      isToday
                        ? "bg-primary text-white"
                        : !inMonth
                        ? "text-gray-300"
                        : past
                        ? "text-gray-400"
                        : "text-navy"
                    }`}
                  >
                    {d.getDate()}
                  </span>

                  <div className="hidden min-w-0 flex-1 flex-col gap-0.5 md:flex">
                    {status === "completed" && (
                      <span className={`truncate rounded px-1.5 py-0.5 text-[10px] font-bold ${STATUS.completed.pill}`}>
                        COMPLETED
                      </span>
                    )}
                    {status === "booked" && evs.length > 0 && (
                      <span className={`truncate rounded px-1.5 py-0.5 text-[10px] font-bold ${STATUS.booked.pill}`}>
                        BOOKED
                      </span>
                    )}
                    {status === "unavailable" && (
                      <span className={`truncate rounded px-1.5 py-0.5 text-[10px] font-bold ${STATUS.unavailable.pill}`}>
                        DAY OFF
                      </span>
                    )}
                    {status === "available" &&
                      daySlots.slice(0, 2).map((s) => (
                        <span
                          key={s.id}
                          className={`truncate rounded px-1.5 py-0.5 text-[10px] font-bold ${STATUS.available.pill}`}
                        >
                          AVAILABLE
                        </span>
                      ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right column */}
        <div className="space-y-4">
          {/* Selected date */}
          <section
            ref={panelRef}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
              Selected date
            </p>
            <h3 className="mt-0.5 text-lg font-bold text-navy">{selKey}</h3>

            {/* Availability slots */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-sm font-bold text-navy">
                  Availability ({selSlots.length})
                </h4>
              </div>

              {selSlots.length === 0 ? (
                <p className="text-sm text-muted">
                  No availability set for this day.
                </p>
              ) : (
                <ul className="space-y-2">
                  {selSlots.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                          Available · {fmtTime(s.start)} – {fmtTime(s.end)}
                        </p>
                        {s.note && (
                          <p className="mt-0.5 text-xs text-muted">{s.note}</p>
                        )}
                      </div>
                      {!selPast && (
                        <button
                          type="button"
                          onClick={() => deleteSlot(s.id)}
                          className="shrink-0 text-xs font-bold text-red-500 hover:text-red-600"
                        >
                          Delete
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Upcoming accepted jobs */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-navy">
              Upcoming accepted jobs
            </h3>

            {upcoming.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                No upcoming jobs. Accepted jobs will show here.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {upcoming.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => selectDay(fromKey(e.key))}
                      className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3 text-left transition hover:bg-gray-100"
                    >
                      <p className="text-sm font-bold text-navy">{e.title}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {e.client} ·{" "}
                        {fromKey(e.key).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                        , {e.time}
                      </p>
                      <span className="mt-2 inline-flex rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        Booked
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Toast */}
      <div
        role="status"
        className={`pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-opacity ${
          notice ? "opacity-100" : "opacity-0"
        }`}
      >
        {notice}
      </div>
    </div>
  );
}