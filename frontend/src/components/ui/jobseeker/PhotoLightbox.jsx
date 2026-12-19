import { useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, XMarkIcon } from "@heroicons/react/24/outline";

/** Full-screen viewer for the photos a client attached to a request. */
export default function PhotoLightbox({ photos = [], startIndex = 0, onClose }) {
  const [index, setIndex] = useState(startIndex);
  const count = photos.length;

  const prev = () => setIndex((i) => (i - 1 + count) % count);
  const next = () => setIndex((i) => (i + 1) % count);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, onClose]);

  if (count === 0) return null;

  return (
    <div className="fixed inset-0 z-80 flex items-center justify-center bg-black/90 p-4" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close photo" onClick={onClose} className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20">
        <XMarkIcon className="h-6 w-6" />
      </button>

      {count > 1 && (
        <button type="button" aria-label="Previous photo" onClick={prev} className="absolute left-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 sm:left-6">
          <ChevronLeftIcon className="h-6 w-6" />
        </button>
      )}

      <img
        src={photos[index]}
        alt={`Client photo ${index + 1} of ${count}`}
        className="max-h-[85vh] max-w-full rounded-lg object-contain"
      />

      {count > 1 && (
        <button type="button" aria-label="Next photo" onClick={next} className="absolute right-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 sm:right-6">
          <ChevronRightIcon className="h-6 w-6" />
        </button>
      )}

      <p className="absolute bottom-4 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
        {index + 1} / {count}
      </p>
    </div>
  );
}