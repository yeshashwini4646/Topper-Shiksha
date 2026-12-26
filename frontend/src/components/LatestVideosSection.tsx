import { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { SITE_INFO } from '../data/siteData';
import type { ManagedVideo } from '../types';

interface LatestVideosSectionProps {
  videos: ManagedVideo[];
  loading: boolean;
  error: string | null;
}

const YOUTUBE_CHANNEL_URL =
  SITE_INFO.socialLinks.find((s) => s.platform === 'youtube')?.href ||
  'https://www.youtube.com/@TOPPERSHIKSHA';

export function LatestVideosSection({
  videos,
  loading,
  error,
}: LatestVideosSectionProps) {
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  return (
    <section
      id="videos"
      className="py-16 lg:py-24 bg-background scroll-mt-20"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-bold text-accent-text uppercase tracking-wide">Videos</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
                Latest Videos
              </h2>
            </div>

            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary min-h-[48px] shrink-0 self-start sm:self-end"
            >
              <span>View our YouTube channel</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <p className="mt-6 section-intro">
            Tap any thumbnail to watch highlights from our sessions.
          </p>
        </div>

        {error ? (
          <div className="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error font-semibold">
            {error}
          </div>
        ) : loading ? (
          <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
            Loading videos...
          </div>
        ) : videos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map((video) => {
              const isPlaying = activeVideoId === video.id;
              const thumbUrl = `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`;
              const embedUrl = `https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`;

              return (
                <article
                  key={video.id}
                  className="flex flex-col rounded-2xl overflow-hidden bg-surface border border-rule shadow-soft"
                >
                  <div className="relative aspect-video bg-tint overflow-hidden">
                    {isPlaying ? (
                      <iframe
                        src={embedUrl}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="absolute inset-0 w-full h-full border-0"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveVideoId(video.id)}
                        aria-label={`Play video: ${video.title}`}
                        className="group relative w-full h-full block focus-visible:outline-primary"
                      >
                        <img
                          src={thumbUrl}
                          alt={video.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 bg-white/15 group-hover:bg-white/5 transition-colors"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex h-16 w-16 items-center justify-center rounded-full bg-button text-on-accent shadow-[0_8px_22px_rgba(255,138,61,0.45)] transition-transform duration-150 group-hover:scale-105"
                        >
                          <Play className="h-7 w-7 fill-current ml-0.5" />
                        </span>
                        {video.isShort && (
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-highlight text-ink text-xs font-bold shadow-soft">
                            Shorts
                          </span>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <h3 className="text-lg font-bold text-primary leading-snug line-clamp-2">
                      {video.title}
                    </h3>
                    <a
                      href={video.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-primary hover:underline underline-offset-4 inline-flex items-center gap-1 self-start"
                    >
                      <span>Open on YouTube</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
            Videos coming soon
          </div>
        )}
      </div>
    </section>
  );
}
