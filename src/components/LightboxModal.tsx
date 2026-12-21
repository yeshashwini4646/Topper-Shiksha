import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GalleryItem } from '../types';
import { AssetSlot } from './AssetSlot';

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
  useEffect(() => {
    if (activeIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % items.length);
      if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + items.length) % items.length);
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="fixed inset-0 z-50 bg-ink-deep/90 flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-background rounded-2xl overflow-hidden shadow-soft-hover"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-rule">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink-muted">{item.category}</p>
            <h3 className="text-xl font-bold text-ink truncate">{item.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery viewer"
            className="inline-flex items-center justify-center h-11 w-11 rounded-lg text-ink hover:bg-tint active:scale-[0.96] transition-all shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative bg-ink">
          <AssetSlot
            src={item.src}
            alt={item.alt}
            label={item.title}
            aspectClassName="aspect-[16/10]"
            fit="contain"
            loading="eager"
            darkSurface
          />

          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
            aria-label="Previous image"
            className="absolute left-4 top-1/2 -translate-y-1/2 inline-flex items-center justify-center h-11 w-11 rounded-lg bg-background/95 text-ink hover:bg-surface active:scale-[0.96] transition-all"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
            aria-label="Next image"
            className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex items-center justify-center h-11 w-11 rounded-lg bg-background/95 text-ink hover:bg-surface active:scale-[0.96] transition-all"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>

        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <p className="text-base text-ink-muted">{item.caption}</p>
          <p className="text-sm font-semibold text-ink tabular-nums shrink-0">
            {activeIndex + 1} / {items.length}
          </p>
        </div>
      </div>
    </div>
  );
}
