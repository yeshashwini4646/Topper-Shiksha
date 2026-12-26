import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Quote,
  Star,
} from 'lucide-react';
import { usePublicData } from '../contexts/PublicDataContext';
import { GoogleRatingSection } from '../components/GoogleRatingSection';
import { ReviewVideosRow } from '../components/ReviewVideosRow';
import { buildReviewSlides } from '../utils/reviews';
import { isAwardGalleryItem, isShownOnHome } from '../utils/galleryFilter';
import type { GalleryItem } from '../types';
import { usePageSeo } from '../utils/seo';

interface TestimonialsPageProps {
  onNavigate: (path: string) => void;
  onBookTrial: () => void;
}

export function TestimonialsPage({ onNavigate, onBookTrial }: TestimonialsPageProps) {
  usePageSeo({
    title: 'Testimonials & Awards – Topper Shiksha',
    description:
      'Read student and parent feedback, watch review videos, and see Topper Shiksha certificate presentations.',
  });

  const { gallery, testimonials, reviewVideos, loading, error } = usePublicData();
  const [reviewIndex, setReviewIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  const reviewSlides = useMemo(() => buildReviewSlides(testimonials), [testimonials]);
  const safeReviewIndex = reviewSlides.length > 0 ? reviewIndex % reviewSlides.length : 0;
  const activeReview = reviewSlides[safeReviewIndex] || null;

  const awardItems = useMemo<GalleryItem[]>(() => {
    const defaultAwards: GalleryItem[] = [1, 2, 3, 4].map((num) => ({
      id: `award-certificate-${num}`,
      title: `Student Certificate Presentation ${num}`,
      caption: 'Student receiving a Topper Shiksha course completion certificate.',
      category: 'Awards',
      type: 'photo',
      src: `/images/student%20feedback%20${num}.png`,
      alt: `Student receiving Topper Shiksha completion certificate ${num}`,
    }));

    const normalizeSrc = (src: string) => {
      const lower = (src || '').trim().toLowerCase();
      try {
        return decodeURIComponent(lower);
      } catch {
        return lower;
      }
    };

    const seen = new Set<string>(defaultAwards.map((item) => normalizeSrc(item.src)));
    const adminAwards = gallery.filter((item) => {
      if (!isAwardGalleryItem(item) || !isShownOnHome(item)) return false;
      const key = normalizeSrc(item.src);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return [...defaultAwards, ...adminAwards];
  }, [gallery]);

  const handlePrevReview = () => {
    if (reviewSlides.length === 0) return;
    setReviewIndex((prev) => (prev - 1 + reviewSlides.length) % reviewSlides.length);
  };

  const handleNextReview = () => {
    if (reviewSlides.length === 0) return;
    setReviewIndex((prev) => (prev + 1) % reviewSlides.length);
  };

  const handleReviewTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleReviewTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || reviewSlides.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(diff) < 40) return;
    if (diff > 0) handleNextReview();
    else handlePrevReview();
  };

  return (
    <div className="bg-background text-ink">
      <section className="py-14 lg:py-20 bg-background">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 text-sm font-bold text-accent-text uppercase tracking-wide">
                  <Award className="h-4 w-4" aria-hidden="true" />
                  <span>Awards</span>
                </p>
                <h1 className="mt-2 text-3xl sm:text-5xl font-bold text-primary leading-tight">
                  Certificates &amp; Awards
                </h1>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/gallery')}
                className="btn-secondary min-h-[44px] shrink-0 self-start sm:self-end"
              >
                <span>View Gallery</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-6 section-intro">
              Celebrating our students receiving their course completion certificates.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {awardItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl overflow-hidden bg-surface border border-rule shadow-soft"
              >
                <div className="aspect-[4/5] bg-[#E7ECEA] overflow-hidden p-1">
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    className="w-full h-full object-contain object-bottom"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="reviews" className="py-16 lg:py-24 bg-[#0B0B0D] text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="flex items-center gap-3">
                <Quote
                  className="h-9 w-9 text-[#E53935] fill-[#E53935] shrink-0"
                  aria-hidden="true"
                />
                <p className="text-sm sm:text-base font-bold text-[#EF5350] uppercase tracking-wider">
                  Students Feedback
                </p>
              </div>
              <h2 className="mt-4 text-3xl sm:text-4xl lg:text-[2.6rem] font-bold text-white leading-[1.14]">
                Hear From Our Students
              </h2>
              <p className="mt-4 text-base text-white/80 leading-relaxed">
                Discover what our young learners have to say about their exciting journey with Topper Shiksha — real experiences, real growth, and real fun in every class!
              </p>
              <div className="mt-8 pt-6 border-t border-white/15 inline-flex items-baseline gap-4">
                <p className="font-[var(--font-heading)] text-5xl sm:text-6xl font-bold text-[#FFC93C] leading-none">
                  99%
                </p>
                <p className="text-sm sm:text-base font-semibold text-white/85 max-w-[190px] leading-snug">
                  Student&apos;s Complete Course Successfully
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              {loading && reviewSlides.length === 0 ? (
                <div
                  aria-hidden="true"
                  className="rounded-2xl bg-[#16161A] border border-white/15 p-5 sm:p-7 animate-pulse"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                    <div className="sm:col-span-5 max-w-[260px] mx-auto sm:mx-0 w-full aspect-[4/5] rounded-2xl bg-white/10" />
                    <div className="sm:col-span-7 space-y-3">
                      <div className="h-5 w-full rounded bg-white/10" />
                      <div className="h-5 w-5/6 rounded bg-white/10" />
                      <div className="h-4 w-32 rounded bg-white/10 mt-6" />
                    </div>
                  </div>
                </div>
              ) : activeReview ? (
                <div
                  className="rounded-2xl bg-[#16161A] border border-white/15 p-5 sm:p-7 shadow-soft select-none"
                  aria-live="polite"
                  onTouchStart={handleReviewTouchStart}
                  onTouchEnd={handleReviewTouchEnd}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                    {activeReview.image && (
                      <div className="sm:col-span-5 max-w-[260px] mx-auto sm:mx-0 w-full">
                        <div className="rounded-2xl overflow-hidden bg-[#E7ECEA] border border-white/15 aspect-[4/5]">
                          <img
                            src={activeReview.image}
                            alt={activeReview.imageAlt || activeReview.author}
                            className="h-full w-full object-contain object-bottom"
                            loading="lazy"
                          />
                        </div>
                      </div>
                    )}

                    <div
                      className={
                        activeReview.image
                          ? 'sm:col-span-7 flex flex-col justify-between'
                          : 'sm:col-span-12 flex flex-col justify-between'
                      }
                    >
                      <blockquote className="flex flex-col justify-between">
                        <p className="font-[var(--font-heading)] text-lg sm:text-xl font-semibold text-white leading-relaxed">
                          “{activeReview.quote}”
                        </p>

                        {typeof activeReview.rating === 'number' &&
                          activeReview.rating >= 1 &&
                          activeReview.rating <= 5 && (
                            <div
                              className="mt-4 inline-flex items-center gap-1"
                              role="img"
                              aria-label={`Rated ${activeReview.rating} out of 5 stars`}
                            >
                              {[1, 2, 3, 4, 5].map((starIdx) => (
                                <Star
                                  key={starIdx}
                                  className={`h-5 w-5 ${
                                    starIdx <= activeReview.rating!
                                      ? 'text-[#FFC93C] fill-[#FFC93C]'
                                      : 'text-white/25'
                                  }`}
                                  aria-hidden="true"
                                />
                              ))}
                            </div>
                          )}

                        <footer className="mt-5 pt-4 border-t border-white/15">
                          <p className="text-base font-bold text-white">{activeReview.author}</p>
                          <p className="text-sm font-semibold text-[#FF8A3D] mt-0.5">
                            {activeReview.course}
                          </p>
                        </footer>
                      </blockquote>
                    </div>
                  </div>

                  {reviewSlides.length > 1 && (
                    <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2" role="tablist" aria-label="Select review">
                        {reviewSlides.map((review, idx) => {
                          const isCurrent = idx === safeReviewIndex;
                          return (
                            <button
                              key={review.id}
                              type="button"
                              role="tab"
                              aria-selected={isCurrent}
                              aria-label={`Show review ${idx + 1} of ${reviewSlides.length}`}
                              onClick={() => setReviewIndex(idx)}
                              className={`h-2.5 rounded-full transition-all duration-150 cursor-pointer ${
                                isCurrent ? 'w-7 bg-[#E53935]' : 'w-2.5 bg-white/30 hover:bg-white/60'
                              }`}
                            />
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handlePrevReview}
                          aria-label="Previous review"
                          className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-white/20 bg-white/5 text-white hover:bg-[#E53935] hover:border-[#E53935] transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextReview}
                          aria-label="Next review"
                          className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-white/20 bg-white/5 text-white hover:bg-[#E53935] hover:border-[#E53935] transition-colors cursor-pointer"
                        >
                          <ChevronRight className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : error ? (
                <div className="rounded-2xl bg-[#16161A] border border-red-500/40 p-8 text-center text-red-400 font-semibold">
                  {error}
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-10">
            <GoogleRatingSection />
            <ReviewVideosRow items={reviewVideos} />
          </div>

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={onBookTrial}
              className="btn-primary w-full sm:w-auto min-h-[50px] px-8 text-sm"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Book a Demo</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
