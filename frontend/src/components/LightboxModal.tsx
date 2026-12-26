import { useEffect, useRef, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GalleryItem } from '../types';

interface LightboxModalProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function LightboxModal({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
}: LightboxModalProps) {
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (items.length > 1) {
        if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % items.length);
        if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [activeIndex, items.length, onClose, onChangeIndex]);

  if (activeIndex === null) return null;
  const item = items[activeIndex];
  if (!item) return null;

  const hasMultiple = items.length > 1;

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || !touchStartRef.current || e.changedTouches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        onChangeIndex((activeIndex + 1) % items.length);
      } else {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="fixed inset-0 z-50 bg-[#0B1220]/90 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[96vw] xl:max-w-6xl max-h-[95vh] flex flex-col bg-surface border border-rule rounded-2xl overflow-hidden shadow-soft-hover"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 border-b border-rule shrink-0">
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-accent-text">{item.category}</p>
            <h3 className="text-base sm:text-xl font-bold text-primary truncate">{item.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery viewer"
            className="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-rule sm:border-transparent text-ink hover:bg-tint hover:border-rule active:scale-[0.96] transition-all shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className="relative flex-1 min-h-0 flex items-center justify-center bg-[#0B1220] p-2 sm:p-4"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={item.src}
            alt={item.alt || item.caption || item.title}
            className="max-h-[72vh] sm:max-h-[78vh] w-auto max-w-full object-contain rounded-lg select-none"
          />

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
                aria-label="Previous image"
                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 inline-flex items-center justify-center h-11 w-11 rounded-lg bg-surface/95 border border-rule text-ink hover:border-primary/60 hover:text-primary active:scale-[0.96] transition-all shadow-soft cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
                aria-label="Next image"
                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 inline-flex items-center justify-center h-11 w-11 rounded-lg bg-surface/95 border border-rule text-ink hover:border-primary/60 hover:text-primary active:scale-[0.96] transition-all shadow-soft cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
        </div>

        <div className="px-4 py-3 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4 border-t border-rule shrink-0">
          <p className="text-sm sm:text-base text-ink-muted line-clamp-2">{item.caption}</p>
          <p className="text-xs sm:text-sm font-semibold text-ink tabular-nums shrink-0">
            {activeIndex + 1} / {items.length}
          </p>
        </div>
      </div>
    </div>
  );
}
