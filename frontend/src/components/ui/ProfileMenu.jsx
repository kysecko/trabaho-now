import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRightOnRectangleIcon,
  BriefcaseIcon,
  CheckIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  UserCircleIcon,
  UserIcon,
} from "@heroicons/react/24/outline";

import { useAuth } from "../../context/AuthContext";

const ROLES = [
  { value: "client", label: "Client Role", icon: UserIcon, home: "/client/dashboard" },
  { value: "jobseeker", label: "Jobseeker Role", icon: BriefcaseIcon, home: "/jobseeker/dashboard" },
];

// Where a first-time jobseeker lands to add their services (the "My Job Post" page).
const JOBSEEKER_SETUP_PATH = "/jobseeker/services";

const normalizeRole = (role) =>
  String(role ?? "").toLowerCase().trim().replace(/[\s_-]+/g, "");

export default function ProfileMenu({ user, onLogout, items = [] }) {
  const navigate = useNavigate();
  const { switchRole } = useAuth();
  // Provider verification is separate from client verification:
  // "none" | "pending" | "approved" | "rejected"
  const providerStatus = user?.provider_verification_status ?? "none";
  const providerApproved = providerStatus === "approved";
  const providerPending = providerStatus === "pending";
  const baseVerified = user?.is_verified === true; // client-level ID already approved

  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState(null);
  const [gate, setGate] = useState(null); // null | "verify" | "pending"

  const rootRef = useRef(null);

  const activeRole = normalizeRole(user?.role);
  const canSwitch = ROLES.some((r) => r.value === activeRole); // admins can't switch
  const initial = user?.name?.charAt(0)?.toUpperCase() || "U";

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleSelect = async (role) => {
    if (switching) return;

    if (role.value === activeRole) {
      setOpen(false);
      return;
    }

    // First-time providers must verify their ID first
    if (role.value === "jobseeker" && !providerApproved) {
      setOpen(false);
      setGate(providerPending ? "pending" : "verify");
      return;
    }

    try {
      setSwitching(true);
      setError(null);

      const result = await switchRole(role.value); // -> { user, needs_setup }

      setOpen(false);
      const needsSetup = role.value === "jobseeker" && result?.needs_setup;
      navigate(needsSetup ? JOBSEEKER_SETUP_PATH : role.home, { replace: true });
    } catch (err) {
      setError(err?.message || "Couldn't switch roles. Please try again.");
    } finally {
      setSwitching(false);
    }
  };

  const roleTag = (role) => {
    if (role.value !== "jobseeker" || providerApproved) return null;
    return (
      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
        {providerPending ? "Under review" : "Verify"}
      </span>
    );
  };

  return (
    <div ref={rootRef} className="relative">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-3 rounded-full border border-gray-200 bg-white py-1.5 pl-1.5 pr-3 transition hover:bg-gray-50"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff4d00] text-sm font-bold text-white">
          {initial}
        </span>
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-[140px] truncate text-sm font-semibold text-navy">
            {user?.name || "User"}
          </span>
          <span className="block text-xs capitalize text-gray-500">{activeRole || "Member"}</span>
        </span>
        <ChevronDownIcon className={`h-4 w-4 text-gray-400 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-gray-200 bg-white p-3 shadow-xl"
        >
          {canSwitch && (
            <>
              <p className="px-2 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                Switch active role (same account)
              </p>

              <div className="space-y-1">
                {ROLES.map((role) => {
                  const active = role.value === activeRole;
                  const Icon = role.icon;
                  return (
                    <button
                      key={role.value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      disabled={switching}
                      onClick={() => handleSelect(role)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition disabled:opacity-60 ${
                        active ? "bg-[#ff4d00] text-white" : "text-navy hover:bg-gray-50"
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span className="flex-1 text-left">
                        {switching && !active && role.value !== activeRole ? "Switching..." : role.label}
                      </span>
                      {active ? <CheckIcon className="h-5 w-5" /> : roleTag(role)}
                    </button>
                  );
                })}
              </div>

              {error && <p className="mt-2 px-2 text-xs text-red-500">{error}</p>}
            </>
          )}

          {items.length > 0 && (
            <div className={`space-y-1 ${canSwitch ? "mt-2" : ""}`}>
              {items.map((item) => {
                const Icon = /setting/i.test(item.label) ? Cog6ToothIcon : UserCircleIcon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-navy transition hover:bg-gray-50"
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          )}

          <div className="my-3 border-t border-gray-200" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onLogout?.();
            }}
            className="flex w-full items-center gap-3 rounded-lg bg-[#ff4d00] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
            Log Out
          </button>
        </div>
      )}

      {/* Verification gate for first-time providers */}
      {gate && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close"
            onClick={() => setGate(null)}
            className="absolute inset-0 h-full w-full cursor-default bg-black/60 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100">
              <BriefcaseIcon className="h-7 w-7 text-[#ff4d00]" />
            </div>

            <h3 className="mt-4 text-lg font-bold text-gray-900">
              {gate === "pending" ? "Your application is under review" : "Verify to offer services"}
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              {gate === "pending"
                ? "Once an admin approves your provider verification, you can switch to the Jobseeker role and start offering services."
                : baseVerified
                  ? "Your ID is already approved. To offer services, we just need your NBI clearance and a few details about your skills."
                  : "To keep the community safe, you need to verify your identity (ID, selfie, residency and NBI clearance) before you can offer services."}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => setGate(null)}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 sm:w-auto"
              >
                {gate === "pending" ? "Got it" : "Not now"}
              </button>
              {gate === "verify" && (
                <button
                  type="button"
                  onClick={() => {
                    setGate(null);
                    navigate("/verify?role=jobseeker");
                  }}
                  className="w-full rounded-xl bg-[#ff4d00] px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover sm:w-auto"
                >
                  Verify now
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}