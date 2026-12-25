import { useMemo, useState } from 'react';
import { Award, Images, Plus } from 'lucide-react';
import type { GalleryItem } from '../types';
import { usePublicData } from '../contexts/PublicDataContext';
import { LightboxModal } from '../components/LightboxModal';
import { RoboticsKitsSection } from '../components/RoboticsKitsSection';
import { buildGalleryTabCollections } from '../utils/galleryFilter';
import { usePageSeo } from '../utils/seo';

type GalleryTab = 'certificates' | 'moments';

const INITIAL_VISIBLE_COUNT = 8;
const LOAD_MORE_STEP = 8;

interface GalleryPageProps {
  onNavigate: (path: string) => void;
  onEnquireKit: (kitName: string) => void;
}

export function GalleryPage({ onEnquireKit }: GalleryPageProps) {
  usePageSeo({
    title: 'Student Certificates & Moments | Topper Shiksha',
    description:
      'Browse Topper Shiksha student certificates and classroom moments. Tap any photo to view it larger.',
  });

  const { gallery, kits, loading, error } = usePublicData();
  const [activeTab, setActiveTab] = useState<GalleryTab>('certificates');
  const [visibleCounts, setVisibleCounts] = useState<Record<GalleryTab, number>>({
    certificates: INITIAL_VISIBLE_COUNT,
    moments: INITIAL_VISIBLE_COUNT,
  });
  const [lightboxState, setLightboxState] = useState<{
    items: GalleryItem[];
    index: number;
  } | null>(null);

  const collections = useMemo(() => buildGalleryTabCollections(gallery), [gallery]);
  const certificateItems = collections.certificates.visible;
  const momentsItems = collections.moments.visible;

  const displayedCertificates = certificateItems.slice(0, visibleCounts.certificates);
  const displayedMoments = momentsItems.slice(0, visibleCounts.moments);

  const handleLoadMore = (tab: GalleryTab) => {
    setVisibleCounts((prev) => ({
      ...prev,
      [tab]: prev[tab] + LOAD_MORE_STEP,
    }));
  };

  return (
    <div className="bg-background text-ink">
      <section className="bg-tint border-b border-rule py-14 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-bold text-accent-text uppercase tracking-wide">Gallery</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-bold text-primary leading-tight">
            Student Certificates &amp; Moments
          </h1>
          <p className="mt-6 section-intro">
            Tap any photo to view it larger.
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-background border-b border-rule">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div
            role="tablist"
            aria-label="Gallery sections"
            className="flex flex-wrap justify-center gap-3 mb-10"
          >
            <button
              id="tab-certificates"
              type="button"
              role="tab"
              aria-selected={activeTab === 'certificates'}
              aria-controls="panel-certificates"
              onClick={() => setActiveTab('certificates')}
              className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-5 sm:px-6 py-2.5 rounded-xl text-sm sm:text-base font-bold transition-all cursor-pointer border ${
                activeTab === 'certificates'
                  ? 'bg-primary text-white border-primary shadow-soft'
                  : 'bg-surface text-ink border-rule hover:border-primary/50 hover:text-primary'
              }`}
            >
              <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Certificates</span>
              <span
                className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-md ${
                  activeTab === 'certificates'
                    ? 'bg-white/20 text-white'
                    : 'bg-tint text-ink-muted'
                }`}
              >
                {certificateItems.length}
              </span>
            </button>

            <button
              id="tab-moments"
              type="button"
              role="tab"
              aria-selected={activeTab === 'moments'}
              aria-controls="panel-moments"
              onClick={() => setActiveTab('moments')}
              className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-5 sm:px-6 py-2.5 rounded-xl text-sm sm:text-base font-bold transition-all cursor-pointer border ${
                activeTab === 'moments'
                  ? 'bg-primary text-white border-primary shadow-soft'
                  : 'bg-surface text-ink border-rule hover:border-primary/50 hover:text-primary'
              }`}
            >
              <Images className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Moments</span>
              <span
                className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-md ${
                  activeTab === 'moments'
                    ? 'bg-white/20 text-white'
                    : 'bg-tint text-ink-muted'
                }`}
              >
                {momentsItems.length}
              </span>
            </button>
          </div>

          {activeTab === 'certificates' ? (
            <div
              id="panel-certificates"
              role="tabpanel"
              aria-labelledby="tab-certificates"
            >
              {certificateItems.length > 0 ? (
                <>
                  {/* 4 per row on desktop, 2 on tablet/mobile; centered when last row has 2 */}
                  <div className="flex flex-wrap justify-center gap-4 sm:gap-5">
                    {displayedCertificates.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setLightboxState({ items: certificateItems, index: idx })}
                        aria-label={`View ${item.title}`}
                        className="group w-[calc((100%-1rem)/2)] sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)] flex flex-col rounded-2xl overflow-hidden bg-surface border border-rule text-left shadow-soft transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-primary/50 hover:shadow-soft-hover cursor-pointer"
                      >
                        <div className="aspect-square w-full bg-tint overflow-hidden p-2">
                          <img
                            src={item.src}
                            alt={item.alt || item.title}
                            loading="lazy"
                            className="w-full h-full object-contain transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
                          />
                        </div>
                      </button>
                    ))}
                  </div>

                  {certificateItems.length > displayedCertificates.length && (
                    <div className="mt-10 flex flex-col items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleLoadMore('certificates')}
                        className="btn-secondary min-h-[48px] px-7"
                      >
                        <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Load more</span>
                      </button>
                      <p className="text-sm text-ink-muted tabular-nums">
                        Showing {displayedCertificates.length} of {certificateItems.length} certificates
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
                  No certificate photos to display yet.
                </div>
              )}
            </div>
          ) : (
            <div
              id="panel-moments"
              role="tabpanel"
              aria-labelledby="tab-moments"
            >
              {loading ? (
                <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
                  Loading gallery...
                </div>
              ) : momentsItems.length > 0 ? (
                <>
                  {/* Identical tile shape/size and 4/2/2 centered layout as Certificates */}
                  <div className="flex flex-wrap justify-center gap-4 sm:gap-5">
                    {displayedMoments.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setLightboxState({ items: momentsItems, index: idx })}
                        aria-label={`View ${item.title}`}
                        className="group w-[calc((100%-1rem)/2)] sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)] flex flex-col rounded-2xl overflow-hidden bg-surface border border-rule text-left shadow-soft transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-primary/50 hover:shadow-soft-hover cursor-pointer"
                      >
                        <div className="aspect-square w-full bg-tint overflow-hidden p-2">
                          <img
                            src={item.src}
                            alt={item.alt || item.title}
                            loading="lazy"
                            className="w-full h-full object-contain transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
                          />
                        </div>
                      </button>
                    ))}
                  </div>

                  {momentsItems.length > displayedMoments.length && (
                    <div className="mt-10 flex flex-col items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleLoadMore('moments')}
                        className="btn-secondary min-h-[48px] px-7"
                      >
                        <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Load more</span>
                      </button>
                      <p className="text-sm text-ink-muted tabular-nums">
                        Showing {displayedMoments.length} of {momentsItems.length} moments
                      </p>
                    </div>
                  )}
                </>
              ) : error ? (
                <div className="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error font-semibold">
                  {error}
                </div>
              ) : (
                <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
                  No moment photos added yet.
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {kits.length > 0 && (
        <RoboticsKitsSection kits={kits} loading={loading} error={error} onEnquireKit={onEnquireKit} />
      )}

      <LightboxModal
        items={lightboxState?.items || []}
        activeIndex={lightboxState ? lightboxState.index : null}
        onClose={() => setLightboxState(null)}
        onChangeIndex={(next) =>
          setLightboxState((prev) => (prev ? { ...prev, index: next } : null))
        }
      />
    </div>
  );
}
