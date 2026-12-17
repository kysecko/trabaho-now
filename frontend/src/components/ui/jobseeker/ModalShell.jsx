import { useEffect, useRef } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

/**
 * Shared dialog frame: backdrop, header (eyebrow / title / subtitle / close),
 * scrollable body and an optional footer. Locks page scroll while open.
 *
 * Pass the z-index as a literal class ("z-50", "z-[60]") so Tailwind can see it.
 */
export default function ModalShell({
  onClose,
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  maxWidth = "max-w-md",
  z = "z-50",
  closeOnEscape = true,
}) {
  const panelRef = useRef(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (!closeOnEscape) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeOnEscape, onClose]);

  return (
    <div className={`fixed inset-0 ${z} flex items-end justify-center sm:items-center sm:p-4`}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative flex max-h-[92vh] w-full ${maxWidth} flex-col rounded-t-2xl bg-white shadow-2xl outline-none sm:rounded-2xl`}
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6">
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">{eyebrow}</p>
            )}
            <h2 className="text-xl font-bold text-navy">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-full bg-gray-100 p-1.5 text-gray-500 transition hover:bg-gray-200 hover:text-gray-700"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-4">{children}</div>

        {footer && <footer className="border-t border-gray-100 px-6 py-4">{footer}</footer>}
      </div>
    </div>
  );
}