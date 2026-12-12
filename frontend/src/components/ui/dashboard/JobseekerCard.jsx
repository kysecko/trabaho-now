import { useState } from "react";
<<<<<<< HEAD
import { MapPinIcon, StarIcon, CheckBadgeIcon } from "@heroicons/react/24/solid";

const STATUS = {
    available: { label: "Available now", text: "text-green-600", dot: "bg-green-500" },
    busy: { label: "Busy", text: "text-amber-600", dot: "bg-amber-500" },
    unavailable: { label: "Unavailable", text: "text-gray-500", dot: "bg-gray-400" },
};

const MAX_SERVICES_SHOWN = 2;

const getInitials = (name) =>
    name?.trim().split(/\s+/).filter(Boolean).slice(0, 2)
        .map((p) => p[0]).join("").toUpperCase() || "?";

const formatRate = (rate) =>
    Number.isFinite(Number(rate)) ? Number(rate).toLocaleString("en-PH") : "0";

/**
 * Normalises the API payload into a list of { name, rate, unit }.
 * Falls back to the single legacy `service` + `rate` fields if the API
 * has not been updated to return a `services` array yet.
 */
function getServices(person) {
    if (Array.isArray(person.services) && person.services.length > 0) {
        return person.services.map((s) => ({
            name: s.name ?? s.title ?? "Service",
            rate: s.rate ?? s.price,
            unit: s.rate_unit ?? s.unit ?? "job",
        }));
    }
    if (person.service) {
        return [{ name: person.service, rate: person.rate, unit: person.rate_unit ?? "job" }];
    }
    return [];
}

export default function JobseekerCard({ person = {}, onViewProfile, onHire }) {
    const [imageError, setImageError] = useState(false);

    const status = STATUS[person.availability_status] ?? STATUS.unavailable;
    const services = getServices(person);
    const visible = services.slice(0, MAX_SERVICES_SHOWN);
    const hidden = services.length - visible.length;

    // Skill pills: explicit `skills` from the API, otherwise the service names
    const skills =
        Array.isArray(person.skills) && person.skills.length > 0
            ? person.skills.map((s) => (typeof s === "string" ? s : s.name))
            : [...new Set(services.map((s) => s.name))];

    return (
        <div className="flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
            {/* Profile */}
            <div className="flex items-center gap-4">
                {!imageError && person.photo_url ? (
                    <img
                        src={person.photo_url}
                        alt={person.name || "Jobseeker"}
                        onError={() => setImageError(true)}
                        className="h-[72px] w-[72px] shrink-0 rounded-full border-2 border-white object-cover shadow-md ring-1 ring-gray-200"
                    />
                ) : (
                    <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-orange-100 text-lg font-bold text-primary shadow-md">
                        {getInitials(person.name)}
                    </div>
                )}

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-lg font-bold text-navy">{person.name}</h3>
                        {person.is_verified && (
                            <CheckBadgeIcon className="h-5 w-5 shrink-0 text-primary" aria-label="Verified" />
                        )}
                    </div>

                    <p className={`mt-1 flex items-center gap-1.5 text-sm font-medium ${status.text}`}>
                        <span className={`h-2 w-2 rounded-full ${status.dot}`} />
                        {status.label}
                    </p>

                    {skills.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {skills.slice(0, 3).map((skill) => (
                                <span
                                    key={skill}
                                    className="rounded-full bg-orange-50 px-3 py-1 text-xs font-medium text-primary"
                                >
                                    {skill}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Location and rating */}
            <div className="mt-5 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                    <MapPinIcon className="h-4 w-4 shrink-0 text-navy" />
                    <span className="truncate text-sm text-muted">{person.barangay ?? "Sta. Maria"}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                    <StarIcon className="h-4 w-4 text-amber-400" />
                    <span className="text-sm font-semibold text-navy">
                        {Number(person.rating ?? 0).toFixed(1)}
                    </span>
                </div>
            </div>

            <div className="my-4 border-t border-gray-100" />

            {/* Services */}
            <div className="flex items-center gap-2">
                <p className="text-sm text-muted">Services offered</p>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-navy">
                    {services.length}
                </span>
            </div>

            {services.length === 0 ? (
                <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm text-gray-400">
                    No services listed yet.
                </p>
            ) : (
                <ul className="mt-3 flex flex-col gap-2.5">
                    {visible.map((s, i) => (
                        <li
                            key={`${s.name}-${i}`}
                            className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-slate-50 px-4 py-3"
                        >
                            <span className="truncate text-sm font-semibold text-navy">{s.name}</span>
                            <span className="shrink-0 text-sm font-bold text-primary">
                                {s.rate != null ? `₱${formatRate(s.rate)}/${s.unit}` : "Rate not set"}
                            </span>
                        </li>
                    ))}
                    {hidden > 0 && (
                        <li className="text-center text-xs font-medium text-gray-500">
                            +{hidden} more service{hidden === 1 ? "" : "s"}
                        </li>
                    )}
                </ul>
            )}

            {/* Actions */}
            <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                    type="button"
                    onClick={() => onViewProfile?.(person.id)}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-navy transition hover:bg-gray-50"
                >
                    View Full Profile
                </button>
                <button
                    type="button"
                    onClick={() => onHire?.(person.id)}
                    className="rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
                >
                    Quick hire
                </button>
            </div>
        </div>
    );
=======
import {
  MapPinIcon,
  StarIcon,
  CheckBadgeIcon,
} from "@heroicons/react/24/solid";
import { PaperAirplaneIcon } from "@heroicons/react/24/outline";
import Button from "../Button";

const getAvatarColor = (name) => {
  const colors = [
    "bg-orange-100"
  ];
  const charCode = name?.charCodeAt(0) || 0;
  return colors[charCode % colors.length];
};

export default function JobseekerCard({
  jobseeker = {},
  onHire,
}) {
  // Prevent errors when jobseeker is null or undefined
  const {
    id,
    name = "Unknown Jobseeker",
    avatar,
    profession = "Professional Service",
    location = "Location unavailable",
    rating = 0,
    rate = 0,
    rateUnit = "unit",
    verified = false,
  } = jobseeker || {};

  const [imageError, setImageError] = useState(false);

  const formattedRate = Number.isFinite(Number(rate))
    ? Number(rate).toLocaleString("en-PH")
    : "0";

  return (
    <div className="
      flex flex-col justify-between
      rounded-xl border border-gray-100
      bg-white p-4
      shadow-sm transition-all duration-200
      hover:-translate-y-1 hover:shadow-md
    ">

      {/* Profile */}
      <div className="relative flex items-center gap-3 pr-16">

        {(!imageError && avatar) ? (
          <img
            src={avatar}
            alt={name}
            onError={() => setImageError(true)}
            className="h-11 w-11 shrink-0 rounded-xl object-cover"
          />
        ) : (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm uppercase font-bold text-primary ${getAvatarColor(name)}`}>
            {name
              ?.trim()
              .split(/\s+/)
              .filter(Boolean)
              .map((part) => part[0])
              .slice(0, 2)
              .join("")
              .toUpperCase() || "?"}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-navy">
            {name}
          </h3>

          <p className="truncate text-xs font-medium text-primary">
            {profession}
          </p>
        </div>

        {verified && (
          <div className="absolute right-0 top-0 flex items-center gap-1 rounded-full bg-primary-soft px-2 py-1">
            <CheckBadgeIcon className="h-3.5 w-3.5 text-primary" />

            <span className="text-[9px] font-bold text-primary">
              VERIFIED
            </span>
          </div>
        )}
      </div>


      {/* Location and Rating */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <MapPinIcon className="h-4 w-4 shrink-0 text-navy" />
          <span className="truncate text-xs text-muted">
            {location}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="text-sm font-semibold text-navy">
            {rating}
          </span>
          <StarIcon className="h-4 w-4 text-amber-400" />
        </div>
      </div>

      <div className="my-4 border-t border-gray-100" />

      {/* Rate and Hire */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-muted">
            Standard Rate
          </p>
          <p className="truncate text-sm font-bold text-navy">
            ₱{formattedRate} / {rateUnit}
          </p>
        </div>

        <Button
          size="sm"
          leftIcon={PaperAirplaneIcon}
          onClick={() => onHire?.(id)}
          disabled={!id}
          className="shrink-0 whitespace-nowrap px-3 py-2 text-xs"
        >
          Hire Now
        </Button>
      </div>

    </div>
  );
>>>>>>> origin/main
}