import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import type { GalleryItem } from '../types';
import { usePublicData } from '../contexts/PublicDataContext';
import { LightboxModal } from '../components/LightboxModal';
import { PageBanner } from '../components/PageBanner';
import { buildGalleryTabCollections } from '../utils/galleryFilter';
import { usePageSeo } from '../utils/seo';

interface GalleryPageProps {
  onNavigate: (path: string) => void;
  onEnquireKit: (kitName: string) => void;
}

function getTargetSectionId(): 'moments' | 'certificates' | null {
  const params = new URLSearchParams(window.location.search);
  const tabParam = (params.get('tab') || '').trim().toLowerCase();
  const hashParam = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  const target = tabParam || hashParam;
  if (target === 'moments' || target === 'certificates') {
    return target;
  }
  return null;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReduced(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return reduced;
}

interface MomentTileProps {
  item: GalleryItem;
  reducedMotion: boolean;
  onOpen: () => void;
}

function MomentTile({ item, reducedMotion, onOpen }: MomentTileProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [visible, setVisible] = useState(
    () => reducedMotion || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const altText = item.alt || item.caption || item.title;

  return (
    <button
      ref={ref}
      type="button"
      onClick={onOpen}
      aria-label={`View ${altText}`}
      className={`group relative mb-6 lg:mb-7 block w-full break-inside-avoid overflow-hidden rounded-2xl bg-tint shadow-soft transition-all duration-500 ease-out hover:shadow-soft-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer motion-reduce:transition-none ${
        visible ? 'opacity-100 motion-safe:translate-y-0' : 'opacity-0 motion-safe:translate-y-2'
      }`}
    >
      <img
        src={item.src}
        alt={altText}
        loading="lazy"
        decoding="async"
        className="block w-full h-auto transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.03] motion-reduce:transition-none"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-[#0B1220]/60 via-[#0B1220]/15 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-soft">
          <Eye className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          View
        </span>
      </span>
    </button>
  );
}

export function GalleryPage({ onNavigate, onEnquireKit }: GalleryPageProps) {
  usePageSeo({
    title: 'Student Certificates & Moments | Topper Shiksha',
    description:
      'Browse Topper Shiksha student certificates and moments from our classes and student projects.',
  });

  const { gallery, loading, error } = usePublicData();
  const [lightboxState, setLightboxState] = useState<{
    items: GalleryItem[];
    index: number;
  } | null>(null);
  const scrolledTargetRef = useRef<string | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const collections = useMemo(() => buildGalleryTabCollections(gallery), [gallery]);
  const momentsItems = collections.moments.visible;
  const certificateItems = collections.certificates.visible;

  useEffect(() => {
    const scrollToTarget = (force = false) => {
      const targetId = getTargetSectionId();
      if (!targetId) {
        scrolledTargetRef.current = null;
        return;
      }
      if (!force && scrolledTargetRef.current === targetId) return;
      const el = document.getElementById(targetId);
      if (!el) return;
      scrolledTargetRef.current = targetId;
      window.requestAnimationFrame(() => {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      });
    };

    scrollToTarget();

    const handleLocationChange = () => {
      scrollToTarget(true);
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, [loading, momentsItems.length, certificateItems.length, reducedMotion]);

  const hasAnyItems = momentsItems.length > 0 || certificateItems.length > 0;

  return (
    <div className="bg-background text-ink overflow-x-clip">
      <PageBanner title="Gallery" breadcrumbLabel="Gallery" onNavigate={onNavigate} />

      {loading && !hasAnyItems ? (
        <section className="py-14 sm:py-16 bg-background">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7" aria-hidden="true">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="aspect-[4/3] rounded-2xl bg-tint border border-rule animate-pulse"
                />
              ))}
            </div>
          </div>
        </section>
      ) : !hasAnyItems && error ? (
        <section className="py-14 sm:py-16 bg-background">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error font-semibold">
              {error}
            </div>
          </div>
        </section>
      ) : (
        <>
          {momentsItems.length > 0 && (
            <section id="moments" className="scroll-mt-24 py-14 sm:py-16 bg-background">
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                <div className="mb-8 lg:mb-10">
                  <h2 className="text-2xl sm:text-3xl font-bold text-primary">
                    Moments
                  </h2>
                  <p className="mt-2 text-base text-ink-muted">
                    Moments from our classes and student projects.
                  </p>
                </div>
                <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 lg:gap-7">
                  {momentsItems.map((item, idx) => (
                    <MomentTile
                      key={item.id}
                      item={item}
                      reducedMotion={reducedMotion}
                      onOpen={() => setLightboxState({ items: momentsItems, index: idx })}
                    />
                  ))}
                </div>
                {certificateItems.length === 0 && (
                  <div className="mt-10 text-center">
                    <a
                      href="/enroll?course=robotics-kit"
                      onClick={(e) => {
                        e.preventDefault();
                        onEnquireKit('Robotics Kit');
                      }}
                      className="text-sm font-semibold text-primary hover:text-primary-hover underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-sm cursor-pointer"
                    >
                      Explore our kits
                    </a>
                  </div>
                )}
              </div>
            </section>
          )}

          {certificateItems.length > 0 && (
            <section
              id="certificates"
              className="scroll-mt-24 py-14 sm:py-16 bg-tint border-t border-rule"
            >
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                <div className="mb-8 lg:mb-10">
                  <h2 className="text-2xl sm:text-3xl font-bold text-primary">
                    Certificates
                  </h2>
                  <p className="mt-2 text-base text-ink-muted">
                    Recognised achievements of our students.
                  </p>
                </div>

                <div className="flex flex-wrap justify-center gap-5 sm:gap-6">
                  {certificateItems.map((item, idx) => {
                    const altText = item.alt || item.caption || item.title;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setLightboxState({ items: certificateItems, index: idx })}
                        aria-label={`View ${altText}`}
                        className="group w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)] flex flex-col rounded-2xl bg-surface border border-rule p-3 sm:p-4 text-left shadow-soft transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-primary/40 hover:shadow-soft-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer motion-reduce:transition-none"
                      >
                        <div className="aspect-square w-full overflow-hidden rounded-xl bg-tint/60 flex items-center justify-center p-2">
                          <img
                            src={item.src}
                            alt={altText}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-contain transition-transform duration-300 motion-safe:group-hover:scale-[1.02] motion-reduce:transition-none"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-10 text-center">
                  <a
                    href="/enroll?course=robotics-kit"
                    onClick={(e) => {
                      e.preventDefault();
                      onEnquireKit('Robotics Kit');
                    }}
                    className="text-sm font-semibold text-primary hover:text-primary-hover underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-sm cursor-pointer"
                  >
                    Explore our kits
                  </a>
                </div>
              </div>
            </section>
          )}
        </>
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
