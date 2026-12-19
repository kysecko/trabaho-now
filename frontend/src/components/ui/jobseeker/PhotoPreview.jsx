import { useEffect, useState } from "react";
import { MagnifyingGlassPlusIcon } from "@heroicons/react/24/outline";

/**
 * Large preview of the photos a client attached, with a thumbnail strip to
 * switch between them. Clicking the big image opens the full-screen viewer.
 */
export default function PhotoPreview({ photos = [], onOpen }) {
  const [active, setActive] = useState(0);
  const [broken, setBroken] = useState({});

  // Start from the first photo whenever a different request is shown
  useEffect(() => {
    setActive(0);
    setBroken({});
  }, [photos.join("|")]);

  if (photos.length === 0) return null;

  const index = Math.min(active, photos.length - 1);
  const markBroken = (i) => setBroken((b) => ({ ...b, [i]: true }));

  return (
    <div>
      {/* Main preview */}
      <button
        type="button"
        onClick={() => onOpen?.(index)}
        aria-label="Open photo full screen"
        className="group relative block aspect-video w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-100"
      >
        {broken[index] ? (
          <span className="flex h-full w-full items-center justify-center text-sm text-gray-400">
            Photo unavailable
          </span>
        ) : (
          <img
            src={photos[index]}
            alt={`Client photo ${index + 1} of ${photos.length}`}
            onError={() => markBroken(index)}
            className="h-full w-full object-contain"
          />
        )}

        <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
          <MagnifyingGlassPlusIcon className="h-3.5 w-3.5" /> View full size
        </span>
        <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white">
          {index + 1} / {photos.length}
        </span>
      </button>

      {/* Thumbnails */}
      {photos.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {photos.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 bg-gray-100 transition ${
                i === index ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              {broken[i] ? null : (
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  onError={() => markBroken(i)}
                  className="h-full w-full object-cover"
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}