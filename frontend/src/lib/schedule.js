// Shared helpers for working with a day's availability.
// A day entry from the API looks like:
// { date, status, hours, start_time, end_time, blocks?: [{ start, end, type }] }
// `blocks` is optional: busy ranges inside the working window,
// type = "booked" | "buffer".

export const toMinutes = (t) => {
    if (!t) return null;
    const [h, m] = String(t).split(":").map(Number);
    return Number.isNaN(h) ? null : h * 60 + (m || 0);
};

/** 600 -> "10:00 AM" */
export const formatMinutes = (min) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    const suffix = h >= 12 ? "PM" : "AM";
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
};

/** 600 -> "10:00" (for <input type="time"> and URLs) */
export const toTimeValue = (min) =>
    `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** 510 minutes -> "8.5", 480 -> "8" */
export const formatHours = (min) => {
    const h = Math.round((min / 60) * 10) / 10;
    return Number.isInteger(h) ? String(h) : h.toFixed(1);
};

/** "1–2 hrs" -> 2, "4–6 hrs" -> 6, missing -> 1 */
export const parseDurationHours = (text) => {
    const nums = String(text ?? "").match(/\d+(\.\d+)?/g);
    return nums ? Math.max(...nums.map(Number)) : 1;
};

export const toISODate = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/**
 * Splits a working day into free / booked / buffer segments.
 * Returns null when the day cannot be booked (off, fully booked, no data).
 */
export function buildTimeline(entry) {
    if (!entry || !["available", "limited"].includes(entry.status)) return null;

    const start = toMinutes(entry.start_time) ?? 8 * 60;
    const end = toMinutes(entry.end_time) ?? start + (entry.hours ?? 8) * 60;

    const blocks = (entry.blocks ?? [])
        .map((b) => ({
            start: toMinutes(b.start),
            end: toMinutes(b.end),
            type: b.type === "buffer" ? "buffer" : "booked",
        }))
        .filter((b) => b.start != null && b.end != null && b.end > b.start)
        .sort((a, b) => a.start - b.start);

    const segments = [];
    let cursor = start;

    for (const b of blocks) {
        const bs = Math.max(b.start, start);
        const be = Math.min(b.end, end);
        if (be <= bs) continue;
        if (bs > cursor) segments.push({ type: "free", start: cursor, end: bs });
        segments.push({ type: b.type, start: bs, end: be });
        cursor = Math.max(cursor, be);
    }
    if (cursor < end) segments.push({ type: "free", start: cursor, end });

    const free = segments.filter((s) => s.type === "free");
    return {
        start,
        end,
        segments,
        free,
        openMinutes: free.reduce((sum, s) => sum + (s.end - s.start), 0),
    };
}

/** Possible start times (in minutes) that fit `durationMin` inside a free range. */
export function startTimes(timeline, durationMin = 60, step = 30) {
    if (!timeline) return [];
    const times = [];
    for (const seg of timeline.free) {
        for (let t = seg.start; t + durationMin <= seg.end; t += step) {
            times.push(t);
        }
    }
    return times;
}