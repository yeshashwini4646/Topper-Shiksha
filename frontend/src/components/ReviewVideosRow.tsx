import { useEffect, useState } from 'react';
import { Play, X } from 'lucide-react';
import type { ManagedReviewVideo } from '../types';
import { parseYouTubeUrl } from '../utils/youtube';

interface ReviewVideosRowProps {
  items: ManagedReviewVideo[];
}

function getReviewVideoBadgeClass(label: ManagedReviewVideo['label']): string {
  switch (label) {
    case 'Parent':
      return 'bg-highlight text-on-accent';
    case 'Principal':
      return 'bg-primary text-white';
    case 'Student':
    default:
      return 'bg-accent text-on-accent';
  }
}

function getPreviewThumbnail(item: ManagedReviewVideo): string | null {
  if (item.thumbnailUrl && item.thumbnailUrl.trim()) {
    return item.thumbnailUrl.trim();
  }
  const yt = parseYouTubeUrl(item.videoUrl);
  if (yt) {
    return yt.thumbnailUrl;
  }
  return null;
}

export function ReviewVideosRow({ items }: ReviewVideosRowProps) {
  const [activeItem, setActiveItem] = useState<ManagedReviewVideo | null>(null);

  useEffect(() => {
    if (!activeItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveItem(null);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [activeItem]);

  // Hide the video row completely until the admin adds visible video reviews
  if (!items || items.length === 0) {
    return null;
  }

  const activeYouTube = activeItem ? parseYouTubeUrl(activeItem.videoUrl) : null;

  return (
    <div className="mb-10">
      <div
        className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 lg:overflow-visible lg:pb-0 lg:grid lg:grid-cols-4 lg:gap-5"
        aria-label="Parent and student video stories"
      >
        {items.map((item) => {
          const thumb = getPreviewThumbnail(item);
          const isYouTube = Boolean(parseYouTubeUrl(item.videoUrl));
          const isUploadedVideo = !isYouTube && item.videoUrl.startsWith('https://');

          return (
            <article
              key={item.id}
              className="snap-start shrink-0 w-[78vw] max-w-[270px] sm:w-[260px] lg:w-auto lg:max-w-none rounded-2xl bg-surface border border-rule shadow-soft hover:shadow-soft-hover overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
            >
              <button
                type="button"
                onClick={() => setActiveItem(item)}
                aria-label={`Play video review from ${item.name}`}
                className="group relative w-full aspect-[4/5] bg-tint overflow-hidden cursor-pointer focus-visible:outline-primary"
              >
                {thumb ? (
                  <img
                    src={thumb}
                    alt={`${item.name} video review thumbnail`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                  />
                ) : isUploadedVideo ? (
                  <video
                    src={item.videoUrl}
                    preload="metadata"
                    playsInline
                    muted
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-primary-tint via-tint to-accent-tint flex items-center justify-center">
                    <span className="sr-only">Video testimonial</span>
                  </div>
                )}

                {/* Soft bottom scrim for contrast */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1F2A44]/55 via-transparent to-[#1F2A44]/10"
                />

                {/* Top-left reviewer type label */}
                <span
                  className={`absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${getReviewVideoBadgeClass(
                    item.label
                  )}`}
                >
                  {item.label}
                </span>

                {/* Centered Play button — plays only when tapped */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-primary shadow-soft transition-transform duration-200 group-hover:scale-110 motion-reduce:group-hover:scale-100">
                    <Play className="h-6 w-6 fill-current ml-0.5" />
                  </span>
                </span>
              </button>

              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-[var(--font-heading)] text-base font-bold text-primary leading-snug truncate">
                    {item.name}
                  </h3>
                </div>
                {item.classLabel && (
                  <p className="mt-0.5 text-xs font-bold text-ink-muted">
                    {item.classLabel}
                  </p>
                )}
                {item.quote && (
                  <p className="mt-2.5 text-sm text-ink leading-relaxed line-clamp-3">
                    “{item.quote}”
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Light-theme modal player — mounts iframe/video only after tap */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1F2A44]/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Video review from ${activeItem.name}`}
          onClick={() => setActiveItem(null)}
        >
          <div
            className="relative w-full max-w-[720px] rounded-2xl bg-surface border border-rule shadow-soft overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-rule bg-tint">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${getReviewVideoBadgeClass(
                      activeItem.label
                    )}`}
                  >
                    {activeItem.label}
                  </span>
                  <h3 className="font-[var(--font-heading)] text-base font-bold text-primary truncate">
                    {activeItem.name}
                  </h3>
                </div>
                {activeItem.classLabel && (
                  <p className="text-xs font-semibold text-ink-muted mt-0.5">
                    {activeItem.classLabel}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close video player"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rule bg-surface text-ink hover:bg-primary-tint hover:text-primary shrink-0 cursor-pointer focus-visible:outline-primary"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-tint">
              {activeYouTube ? (
                <div
                  className={
                    activeYouTube.isShort
                      ? 'mx-auto max-w-[360px] aspect-[9/16]'
                      : 'w-full aspect-video'
                  }
                >
                  <iframe
                    src={activeYouTube.embedUrl}
                    title={`Video review from ${activeItem.name}`}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              ) : activeItem.videoUrl.startsWith('https://') ? (
                <video
                  src={activeItem.videoUrl}
                  poster={activeItem.thumbnailUrl || undefined}
                  controls
                  preload="metadata"
                  playsInline
                  className="w-full max-h-[70vh] object-contain"
                >
                  Your browser does not support video playback.
                </video>
              ) : (
                <p className="p-8 text-center text-sm text-ink-muted">
                  This video link is unavailable.
                </p>
              )}
            </div>

            {activeItem.quote && (
              <p className="px-5 py-4 text-sm sm:text-base text-ink border-t border-rule leading-relaxed">
                “{activeItem.quote}”
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
