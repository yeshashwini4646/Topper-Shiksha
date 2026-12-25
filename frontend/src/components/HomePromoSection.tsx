import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Building2, CalendarCheck, Check, Compass } from 'lucide-react';
import type { CourseItem } from '../types';
import {
  getBadgeClassName,
  getCourseBadges,
  getCourseGradeGroup,
  GRADE_GROUPS,
  type GradeGroupId,
  isSchoolPartnershipCourse,
} from '../utils/courseMeta';

interface HomePromoSectionProps {
  courses: CourseItem[];
  onNavigate: (path: string) => void;
  onBookTrialWithSelection: (courseSlug?: string, childClass?: string) => void;
}

const SKILL_TAGS = [
  'Robotics',
  'STEM',
  'Drones',
  'Languages',
  'Python',
  'Design & Animation',
] as const;

// Intentionally empty until confirmed by the site owner (no placeholders shown).
const PROMO_TICKS: string[] = [];
const PROMO_INFO_CARDS: Array<{ label: string; value: string }> = [];

export function HomePromoSection({
  courses,
  onNavigate,
  onBookTrialWithSelection,
}: HomePromoSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [selectedBandId, setSelectedBandId] = useState<GradeGroupId>('grade-1-2');
  const [selectedCourseSlug, setSelectedCourseSlug] = useState<string>('');

  // Light scroll-in reveal that respects prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') {
      setIsVisible(true);
      return;
    }
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const node = sectionRef.current;
    if (!node) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const activeBand =
    GRADE_GROUPS.find((b) => b.id === selectedBandId) || GRADE_GROUPS[0];

  const matchingCourses = useMemo(() => {
    return courses.filter(
      (course) =>
        !isSchoolPartnershipCourse(course) &&
        getCourseGradeGroup(course) === activeBand.id
    );
  }, [courses, activeBand]);

  // Keep selected course valid when switching class bands or when courses load
  useEffect(() => {
    if (matchingCourses.length === 0) {
      setSelectedCourseSlug('');
      return;
    }
    const stillMatches = matchingCourses.some(
      (c) => c.slug === selectedCourseSlug
    );
    if (!stillMatches) {
      setSelectedCourseSlug(matchingCourses[0].slug);
    }
  }, [matchingCourses, selectedCourseSlug]);

  const activeCourse =
    matchingCourses.find((c) => c.slug === selectedCourseSlug) ||
    matchingCourses[0] ||
    null;

  const handleBookTrial = () => {
    onBookTrialWithSelection(activeCourse?.slug, activeBand.defaultClass);
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="home-promo-heading"
      className="py-12 sm:py-16 lg:py-20 bg-tint text-ink border-t border-rule"
    >
      <div
        className={`max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-500 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
          isVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 motion-reduce:opacity-100'
        }`}
      >
        <div className="rounded-3xl bg-surface border border-rule shadow-soft p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left side: Tags, heading, subline, optional ticks, and CTA buttons */}
            <div className="lg:col-span-7 flex flex-col">
              <div
                className="flex flex-wrap items-center gap-2"
                aria-label="Featured future skills"
              >
                {SKILL_TAGS.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center px-3 py-1 rounded-full bg-tint border border-rule text-xs font-bold text-primary"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <h2
                id="home-promo-heading"
                className="mt-4 text-3xl sm:text-4xl lg:text-[2.6rem] font-bold text-primary leading-[1.12] tracking-tight"
              >
                One Academy. Many Future Skills.
              </h2>

              <p className="mt-3 text-base sm:text-lg text-ink-muted leading-relaxed max-w-[54ch]">
                Hands-on learning for school students. Build, code and create.
              </p>

              {PROMO_TICKS.length > 0 && (
                <ul className="mt-5 space-y-2.5">
                  {PROMO_TICKS.map((tick) => (
                    <li
                      key={tick}
                      className="flex items-start gap-2.5 text-sm sm:text-base font-semibold text-ink"
                    >
                      <span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent-tint border border-accent-border text-accent-text shrink-0">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{tick}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* CTA buttons: kept in ONE line across phones, tablet, and desktop with equal height and spacing */}
              <div className="mt-7 flex flex-nowrap items-stretch gap-1.5 min-[375px]:gap-2 sm:gap-2.5 lg:gap-2 xl:gap-2.5">
                <button
                  type="button"
                  onClick={handleBookTrial}
                  className="btn-primary flex-1 min-w-0 min-h-[44px] sm:min-h-[50px] px-1.5 min-[375px]:px-2 sm:px-3 lg:px-2 xl:px-3 gap-1 sm:gap-1.5 text-[9.5px] min-[375px]:text-[10.5px] sm:text-[11px] lg:text-[9.5px] xl:text-[11.5px] tracking-normal sm:tracking-[0.02em] lg:tracking-normal xl:tracking-[0.02em] whitespace-nowrap"
                >
                  <CalendarCheck className="hidden sm:block lg:hidden xl:block h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">Demo</span>
                  <span className="hidden sm:inline">Book a Demo</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/courses')}
                  className="btn-secondary flex-1 min-w-0 min-h-[44px] sm:min-h-[50px] px-1.5 min-[375px]:px-2 sm:px-3 lg:px-2 xl:px-3 gap-1 sm:gap-1.5 text-[9.5px] min-[375px]:text-[10.5px] sm:text-[11px] lg:text-[9.5px] xl:text-[11.5px] tracking-normal sm:tracking-[0.02em] lg:tracking-normal xl:tracking-[0.02em] whitespace-nowrap"
                >
                  <Compass className="hidden sm:block lg:hidden xl:block h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">Courses</span>
                  <span className="hidden sm:inline">Explore Courses</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/school-registration')}
                  className="btn-secondary flex-1 min-w-0 min-h-[44px] sm:min-h-[50px] px-1.5 min-[375px]:px-2 sm:px-3 lg:px-2 xl:px-3 gap-1 sm:gap-1.5 text-[9.5px] min-[375px]:text-[10.5px] sm:text-[11px] lg:text-[9.5px] xl:text-[11.5px] tracking-normal sm:tracking-[0.02em] lg:tracking-normal xl:tracking-[0.02em] whitespace-nowrap"
                >
                  <Building2 className="hidden sm:block lg:hidden xl:block h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">For Schools</span>
                  <span className="hidden sm:inline">Register Your School</span>
                </button>
              </div>
            </div>

            {/* Right side: optional 4 info cards + interactive class picker */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              {PROMO_INFO_CARDS.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {PROMO_INFO_CARDS.map((card) => (
                    <div
                      key={card.label}
                      className="rounded-2xl bg-tint border border-rule p-4"
                    >
                      <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                        {card.label}
                      </p>
                      <p className="mt-1 text-base sm:text-lg font-bold text-primary leading-snug">
                        {card.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-2xl bg-tint border border-rule p-5">
                <p className="text-sm font-bold text-ink">
                  Pick your child’s grade
                </p>

                <div
                  role="group"
                  aria-label="Pick your child's grade"
                  className="mt-3 grid grid-cols-3 gap-2"
                >
                  {GRADE_GROUPS.map((band) => {
                    const isActive = band.id === selectedBandId;
                    return (
                      <button
                        key={band.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setSelectedBandId(band.id)}
                        className={`min-h-[44px] px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-bold border transition-all duration-150 cursor-pointer focus-visible:outline-primary ${
                          isActive
                            ? 'bg-primary text-white border-primary shadow-soft'
                            : 'bg-surface text-ink border-rule hover:border-primary hover:text-primary'
                        }`}
                      >
                        {band.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4" aria-live="polite">
                  <p className="text-xs font-bold uppercase tracking-wide text-accent-text mb-2.5">
                    Courses for {activeBand.label} ({matchingCourses.length})
                  </p>

                  {matchingCourses.length > 0 ? (
                    <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {matchingCourses.map((course) => {
                        const isSelected = activeCourse?.slug === course.slug;
                        const badges = getCourseBadges(course);
                        return (
                          <li key={course.slug}>
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedCourseSlug(course.slug)}
                              className={`w-full text-left flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border transition-all duration-150 cursor-pointer focus-visible:outline-primary ${
                                isSelected
                                  ? 'bg-surface border-primary shadow-soft ring-1 ring-primary/20'
                                  : 'bg-surface/80 border-rule hover:border-primary/60 hover:bg-surface'
                              }`}
                            >
                              <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="text-sm font-bold text-ink leading-snug">
                                  {course.title}
                                </span>
                                {badges.map((badge) => (
                                  <span
                                    key={badge}
                                    className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wide whitespace-nowrap shrink-0 ${getBadgeClassName(badge)}`}
                                  >
                                    {badge}
                                  </span>
                                ))}
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                                  isSelected ? 'text-primary' : 'text-ink-muted'
                                }`}
                              >
                                {isSelected ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Selected</span>
                                  </>
                                ) : (
                                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-ink-muted bg-surface border border-rule rounded-xl px-3.5 py-3">
                      Courses for this grade group will appear here soon.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
