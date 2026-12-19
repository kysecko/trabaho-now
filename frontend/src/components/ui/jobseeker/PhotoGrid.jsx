/** Thumbnails of the photos a client attached. Click one to open it. */
export default function PhotoGrid({ photos = [], max = 4, size = "h-16 w-16", onOpen }) {
  if (photos.length === 0) return null;

  const shown = photos.slice(0, max);
  const extra = photos.length - shown.length;

  return (
    <div className="flex flex-wrap gap-2">
      {shown.map((src, i) => (
        <button
          key={`${src}-${i}`}
          type="button"
          onClick={() => onOpen?.(i)}
          aria-label={`View client photo ${i + 1}`}
          className={`relative overflow-hidden rounded-lg border border-gray-200 bg-gray-100 transition hover:opacity-90 ${size}`}
        >
          <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
          {extra > 0 && i === shown.length - 1 && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-bold text-white">
              +{extra}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}