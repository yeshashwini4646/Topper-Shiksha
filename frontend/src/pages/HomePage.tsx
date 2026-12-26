import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  PackageCheck,
  Play,
  Quote,
  Star,
  Users,
  Wrench,
} from 'lucide-react';
import { CLASS_OPTIONS, TRUST_STATS, WHY_US_POINTS } from '../data/siteData';
import type { CourseItem } from '../types';
import { usePublicData } from '../contexts/PublicDataContext';
import { AnimatedStat } from '../components/AnimatedStat';
import { HeroVideo } from '../components/HeroVideo';
import { CourseVisual } from '../components/CourseVisual';
import { RoboticsKitsSection } from '../components/RoboticsKitsSection';
import { EnquiryForm } from '../components/EnquiryForm';
import { parseYouTubeUrl } from '../utils/youtube';
import {
  COURSE_MODE_DISPLAY,
  COURSE_SESSIONS_LABEL,
  getAgeGroupLabel,
  getCourseDescription,
  getCourseGradeGroup,
  GRADE_FORMAT_FILTER_OPTIONS,
  GRADE_GROUPS,
  hasTopperShikshaKit,
  KIT_PROVIDED_TEXT,
} from '../utils/courseMeta';
import { buildReviewSlides } from '../utils/reviews';
import { usePageSeo } from '../utils/seo';

interface HomePageProps {
  onNavigate: (path: string, hash?: string) => void;
  onEnrol: (courseSlug?: string, childClass?: string, type?: 'demo' | 'free-trial') => void;
  onBookTrial: (courseSlug?: string) => void;
  onBookDemo: (course: CourseItem, defaultGrade?: string) => void;
  onEnquireKit?: (kitName: string) => void;
}

const HOME_IMPACT_STATS = [
  ...TRUST_STATS,
  { value: '99%', label: 'Completion Rate' },
];

const WHY_ICONS = [Users, Wrench, Award];
const WHY_VISUALS = [
  {
    src: '/images/gallery%202.png',
    alt: 'Students learning hands-on with a Topper Shiksha teacher in class',
  },
  {
    src: '/images/gallery%201.png',
    alt: 'Students building circuits and coding during a hands-on session',
  },
  {
    src: '/images/cert.png',
    alt: 'Sample Topper Shiksha course completion certificate',
  },
];

export function HomePage({ onNavigate, onEnrol, onBookDemo, onEnquireKit }: HomePageProps) {
  usePageSeo({
    title: 'Topper Shiksha – Empowering Young Minds',
    description:
      'We are a leading skill training institute with interactive teaching methods and skill-focused approach that ensures every student excels in academics and beyond.',
  });

  const { courses, testimonials, reviewVideos, kits, loading, error } = usePublicData();
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedInterest, setSelectedInterest] = useState<string>('');
  const [activeClassGroupId, setActiveClassGroupId] = useState<string>('grade-1-2');
  const [reviewIndex, setReviewIndex] = useState(0);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [startedVideoId, setStartedVideoId] = useState<string | null>(null);
  const reviewTrackRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const youtubeRefs = useRef<Record<string, HTMLIFrameElement | null>>({});

  const hasPickerInput = Boolean(selectedClass || selectedInterest);

  const matchingCourses = useMemo(() => {
    if (!hasPickerInput) return [];
    const clsNum = selectedClass ? Number(selectedClass) : null;
    return courses.filter((course) => {
      const classOk = clsNum ? course.classes.includes(clsNum) : true;
      const gradeGroupOk =
        !selectedInterest || getCourseGradeGroup(course) === selectedInterest;
      return classOk && gradeGroupOk;
    });
  }, [courses, hasPickerInput, selectedClass, selectedInterest]);

  const activeGroup =
    GRADE_GROUPS.find((group) => group.id === activeClassGroupId) || GRADE_GROUPS[0];

  const groupCourses = useMemo(
    () => courses.filter((course) => getCourseGradeGroup(course) === activeGroup.id),
    [courses, activeGroup.id]
  );

  const previewCourses = useMemo(() => groupCourses.slice(0, 3), [groupCourses]);

  const reviewSlides = useMemo(() => buildReviewSlides(testimonials), [testimonials]);
  const safeReviewIndex = reviewSlides.length > 0 ? reviewIndex % reviewSlides.length : 0;

  const pauseAllOtherVideos = useCallback((activeId?: string) => {
    Object.entries(videoRefs.current).forEach(([id, el]) => {
      if (id !== activeId && el && !el.paused) {
        el.pause();
      }
    });
    Object.entries(youtubeRefs.current).forEach(([id, frame]) => {
      if (id !== activeId && frame?.contentWindow) {
        frame.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }),
          'https://www.youtube-nocookie.com'
        );
      }
    });
  }, []);

  const handlePlayUploadedVideo = useCallback(
    (id: string) => {
      pauseAllOtherVideos(id);
      setStartedVideoId(id);
      setPlayingVideoId(id);
      const target = videoRefs.current[id];
      if (target) {
        const playPromise = target.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            setPlayingVideoId(null);
          });
        }
      }
    },
    [pauseAllOtherVideos]
  );

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://www.youtube-nocookie.com') return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data?.event === 'onStateChange' && data?.info === 1) {
          const matchedEntry = Object.entries(youtubeRefs.current).find(
            ([, frame]) => frame?.contentWindow === event.source
          );
          if (matchedEntry) {
            pauseAllOtherVideos(matchedEntry[0]);
            setPlayingVideoId(matchedEntry[0]);
            setStartedVideoId(null);
          }
        }
      } catch {
        // Ignore unrelated postMessage payloads
      }
    };

    const handleWindowBlur = () => {
      const activeEl = document.activeElement;
      if (!(activeEl instanceof HTMLIFrameElement)) return;
      const matchedEntry = Object.entries(youtubeRefs.current).find(
        ([, frame]) => frame === activeEl
      );
      if (matchedEntry) {
        pauseAllOtherVideos(matchedEntry[0]);
        setPlayingVideoId(matchedEntry[0]);
        setStartedVideoId(null);
      }
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [pauseAllOtherVideos]);

  const scrollToReviewSlide = useCallback((nextIdx: number) => {
    const track = reviewTrackRef.current;
    setReviewIndex(nextIdx);
    if (!track) return;
    const card = track.children[nextIdx] as HTMLElement | undefined;
    if (!card) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const targetLeft =
      card.offsetLeft - track.offsetLeft - (track.clientWidth - card.clientWidth) / 2;
    track.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }, []);

  const handleReviewTrackScroll = useCallback(() => {
    const track = reviewTrackRef.current;
    if (!track || track.children.length === 0) return;
    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIdx = 0;
    let closestDist = Number.POSITIVE_INFINITY;
    Array.from(track.children).forEach((child, idx) => {
      const el = child as HTMLElement;
      const cardCenter = el.offsetLeft - track.offsetLeft + el.clientWidth / 2;
      const dist = Math.abs(cardCenter - trackCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    setReviewIndex(closestIdx);
  }, []);

  const hasTextReviews = reviewSlides.length > 0;
  const hasVideoReviews = reviewVideos.length > 0;
  const textReviewGridClass =
    reviewSlides.length === 1
      ? 'grid grid-cols-1 md:grid-cols-2 min-[1200px]:grid-cols-4 gap-5 items-stretch'
      : 'flex items-stretch overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 scroll-px-4 md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-2 min-[1200px]:grid-cols-4 md:gap-5 md:items-stretch';
  const videoGridClass = 'flex flex-wrap justify-center gap-5 items-stretch';

  const handleEnquireKitFallback = (kitName: string) => {
    if (onEnquireKit) {
      onEnquireKit(kitName);
    } else {
      onNavigate(`/enroll?course=robotics-kit&kit=${encodeURIComponent(kitName)}`);
    }
  };

  const singleMatchedCourseSlug =
    matchingCourses.length === 1 ? matchingCourses[0].slug : undefined;

  return (
    <>
      {/* 1. HERO VIDEO & 2. COURSE FINDER */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F3F8FF] via-[#F7FAFF] to-[#FFFFFF] text-ink">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 h-96 w-96 rounded-full bg-[#FFC93C]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 -left-24 h-80 w-80 rounded-full bg-[#2EC4B6]/16 blur-3xl"
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-14 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
            <div className="lg:col-span-6 flex flex-col">
              <h1 className="text-[clamp(2.5rem,6vw,4.25rem)] font-bold leading-[1.06] tracking-tight text-primary">
                Empowering Young{' '}
                <span className="relative inline-block text-primary">
                  <span className="relative z-10">Minds</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 220 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    preserveAspectRatio="none"
                    className="absolute left-0 -bottom-1.5 w-full h-3.5 sm:h-4 text-highlight pointer-events-none"
                  >
                    <path
                      d="M3 13C55 4 140 2 217 11"
                      stroke="currentColor"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="mt-5 body-copy max-w-[52ch]">
                Hands-on live classes that help school students build real projects and confidence.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <a
                  href="/#free-trial"
                  onClick={(e) => {
                    e.preventDefault();
                    const el = document.getElementById('free-trial');
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                      onNavigate('/', 'free-trial');
                    }
                  }}
                  className="btn-primary min-h-[48px] px-6 py-3 gap-2 text-sm no-underline"
                >
                  <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Book Free Trial</span>
                </a>
                <a
                  href="/school-registration"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/school-registration');
                  }}
                  className="btn-secondary min-h-[48px] px-6 py-3 gap-2 text-sm no-underline"
                >
                  <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Register Your School</span>
                </a>
              </div>

              <p className="mt-6 text-sm font-semibold text-ink-muted">
                Live online &amp; campus batches · Project-based certificate on completion
              </p>
            </div>

            <div className="lg:col-span-6 relative px-1 sm:px-4 lg:px-2 pt-4 pb-4 lg:py-4">
              <div className="relative z-10 w-full rounded-3xl p-2.5 sm:p-3 bg-white border border-rule shadow-[0_20px_48px_rgba(29,95,209,0.14),0_6px_18px_rgba(31,42,68,0.06)]">
                <HeroVideo />
              </div>

              <p className="mt-4 text-sm text-ink-muted text-center">
                Inside our live interactive student sessions
              </p>
            </div>
          </div>

          {/* 2. Course Finder */}
          <div id="course-finder" className="mt-10 rounded-2xl bg-white text-ink border border-rule p-5 sm:p-6 shadow-soft scroll-mt-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-end">
              <div className="lg:col-span-3">
                <h2 className="text-xl font-bold text-primary leading-tight">
                  Quick course finder
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Filter by grade and format
                </p>
              </div>

              <div className="lg:col-span-4">
                <label
                  htmlFor="hero-class-picker"
                  className="block text-sm font-semibold text-ink mb-1.5"
                >
                  Child’s grade
                </label>
                <select
                  id="hero-class-picker"
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium"
                >
                  <option value="">Any grade (1–9)</option>
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls.value} value={String(cls.value)}>
                      {cls.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-4">
                <label
                  htmlFor="hero-interest-picker"
                  className="block text-sm font-semibold text-ink mb-1.5"
                >
                  Grade / format
                </label>
                <select
                  id="hero-interest-picker"
                  value={selectedInterest}
                  onChange={(e) => setSelectedInterest(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium"
                >
                  {GRADE_FORMAT_FILTER_OPTIONS.map((option) => (
                    <option key={option.value || 'all'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-1 flex lg:justify-end">
                {hasPickerInput ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClass('');
                      setSelectedInterest('');
                    }}
                    className="min-h-[48px] px-3 text-sm font-semibold text-ink-muted hover:text-ink underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    Reset
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('/courses')}
                    className="min-h-[48px] px-3 text-sm font-semibold text-primary hover:text-primary-hover underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    All
                  </button>
                )}
              </div>
            </div>

            {hasPickerInput && (
              <div className="mt-5 pt-4 border-t border-rule" aria-live="polite">
                {matchingCourses.length > 0 ? (
                  <>
                    <p className="text-sm font-semibold text-success-dark mb-3 tabular-nums">
                      {matchingCourses.length} matching {matchingCourses.length === 1 ? 'course' : 'courses'} found
                    </p>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {matchingCourses.map((course) => {
                        const description = getCourseDescription(course);
                        const includesKit = hasTopperShikshaKit(course);
                        const detailsUrl = selectedClass
                          ? `/courses/${course.slug}?class=${encodeURIComponent(selectedClass)}`
                          : `/courses/${course.slug}`;
                        return (
                          <li
                            key={course.slug}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-tint border border-rule"
                          >
                            <div className="min-w-0">
                              <p className="text-base font-bold text-ink">{course.title}</p>
                              {description && (
                                <p className="mt-0.5 body-copy">{description}</p>
                              )}
                              <p className="mt-1 text-xs text-ink-muted tabular-nums">
                                {course.classRange}
                                {getAgeGroupLabel(course.classes, course.classRange)
                                  ? ` · ${getAgeGroupLabel(course.classes, course.classRange)}`
                                  : ''}
                                {` · ${COURSE_SESSIONS_LABEL} · ${COURSE_MODE_DISPLAY}`}
                              </p>
                              {includesKit && (
                                <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-accent-text">
                                  <PackageCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>{KIT_PROVIDED_TEXT}</span>
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => onNavigate(detailsUrl)}
                                className="min-h-[40px] px-2 text-sm font-semibold text-ink underline underline-offset-4 whitespace-nowrap cursor-pointer"
                              >
                                View Details
                              </button>
                              <button
                                type="button"
                                onClick={() => onEnrol(course.slug, selectedClass)}
                                className="btn-primary min-h-[40px] px-3.5 text-sm"
                              >
                                Enquire
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : (
                  <p className="text-base text-ink-muted">
                    No exact match.{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('/courses')}
                      className="font-semibold text-ink underline underline-offset-4 cursor-pointer"
                    >
                      Browse all courses
                    </button>
                    .
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* NUMBERS STRIP */}
      <section aria-label="Institute impact" className="bg-tint border-t border-rule py-10 sm:py-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-8 gap-x-4 lg:gap-0 text-center">
            {HOME_IMPACT_STATS.map((stat, idx) => (
              <div
                key={stat.label}
                className={idx > 0 ? 'lg:border-l lg:border-rule px-2 sm:px-4' : 'px-2 sm:px-4'}
              >
                <p className="font-[var(--font-heading)] text-4xl sm:text-5xl font-bold text-primary leading-none">
                  <AnimatedStat value={stat.value} />
                </p>
                <p className="mt-2 text-xs sm:text-sm font-semibold uppercase tracking-wide text-ink-muted">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. A FEW COURSES — Tabs for Grade 1–2, 3–5, 6–9 showing 3 featured courses */}
      <section
        id="classes"
        className="py-12 lg:py-16 bg-background text-ink border-t border-rule scroll-mt-20"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-3xl sm:text-4xl font-bold text-primary leading-tight">
                Classes
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Choose a grade group"
              className="flex flex-wrap items-center gap-2"
            >
              {GRADE_GROUPS.map((group) => {
                const isSelected = activeClassGroupId === group.id;
                const tabLabel =
                  group.id === 'grade-1-2'
                    ? 'Grade 1–2'
                    : group.id === 'grade-3-5'
                    ? 'Grade 3–5'
                    : 'Grade 6–9';
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    id={`students-tab-${group.id}`}
                    aria-selected={isSelected}
                    aria-controls={`students-panel-${group.id}`}
                    onClick={() => setActiveClassGroupId(group.id)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap border transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-white border-primary shadow-soft'
                        : 'bg-tint text-ink border-rule hover:border-primary hover:text-primary'
                    }`}
                  >
                    {tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-6 section-intro">
            Online and offline classes for school students
          </p>

          <div
            key={activeGroup.id}
            role="tabpanel"
            id={`students-panel-${activeGroup.id}`}
            aria-labelledby={`students-tab-${activeGroup.id}`}
            className="mt-8 menu-open-anim"
          >
            {loading && previewCourses.length === 0 ? (
              <div className="flex flex-wrap justify-center gap-6" aria-hidden="true">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)] rounded-[16px] bg-surface border border-rule overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[16/10] bg-tint" />
                    <div className="p-4 sm:p-5 space-y-3">
                      <div className="h-5 w-3/4 rounded bg-tint" />
                      <div className="h-4 w-full rounded bg-tint" />
                      <div className="h-11 w-full rounded-full bg-tint mt-3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : previewCourses.length > 0 ? (
              <div className="flex flex-wrap justify-center gap-6 items-stretch">
                {previewCourses.map((course) => {
                  const description = getCourseDescription(course);
                  const courseDetailsUrl = selectedClass && course.classes.includes(Number(selectedClass))
                    ? `/courses/${course.slug}?class=${encodeURIComponent(selectedClass)}`
                    : `/courses/${course.slug}`;

                  return (
                    <article
                      key={course.slug}
                      className="group w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)] flex flex-col rounded-[16px] bg-surface border border-rule overflow-hidden shadow-soft transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-primary/40 hover:shadow-soft-hover"
                    >
                      <button
                        type="button"
                        onClick={() => onNavigate(courseDetailsUrl)}
                        className="relative block w-full text-left overflow-hidden bg-tint cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                        aria-label={`View ${course.title} details`}
                      >
                        <div className="transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.03]">
                          <CourseVisual course={course} className="aspect-[16/10]" />
                        </div>
                        {course.classRange && (
                          <span className="absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-md bg-surface/95 border border-rule text-primary text-xs font-bold shadow-soft">
                            {course.classRange}
                          </span>
                        )}
                      </button>

                      <div className="flex flex-1 flex-col p-4 sm:p-5">
                        <h3 className="font-[var(--font-heading)] text-lg font-bold text-primary leading-snug line-clamp-2">
                          <button
                            type="button"
                            onClick={() => onNavigate(courseDetailsUrl)}
                            className="text-left hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-sm"
                          >
                            {course.title}
                          </button>
                        </h3>

                        <p
                          className="mt-1.5 text-sm text-ink-muted leading-snug font-[var(--font-prose)] line-clamp-1"
                          title={description || undefined}
                        >
                          {description || ''}
                        </p>

                        <div className="mt-auto pt-4">
                          <button
                            type="button"
                            onClick={() =>
                              onBookDemo(
                                course,
                                selectedClass && course.classes.includes(Number(selectedClass))
                                  ? selectedClass
                                  : activeGroup.defaultClass
                              )
                            }
                            className="btn-primary w-full min-h-[44px] px-4 text-xs"
                          >
                            <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Book Free Trial</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
                No courses available for {activeGroup.label} right now.
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-tint border border-rule px-5 py-4">
            <p className="text-sm sm:text-base font-semibold text-ink">
              Showing {previewCourses.length} of {groupCourses.length} courses in {activeGroup.label}.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/courses')}
              className="btn-primary min-h-[44px] px-5 text-xs sm:text-sm"
            >
              <span>View all classes</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. WHY CHOOSE US */}
      <section className="py-14 lg:py-20 bg-tint border-t border-rule text-ink">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-bold text-accent-text uppercase tracking-wide">
              Why choose us
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              Built for curiosity, focus and confidence
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {WHY_US_POINTS.map((point, idx) => {
              const Icon = WHY_ICONS[idx % WHY_ICONS.length];
              const visual = WHY_VISUALS[idx % WHY_VISUALS.length];
              return (
                <article
                  key={point.title}
                  className="rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft flex flex-col"
                >
                  <div className="aspect-[16/10] w-full bg-tint border-b border-rule overflow-hidden">
                    <img
                      src={visual.src}
                      alt={visual.alt}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex flex-1 flex-col">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-tint border border-accent-border text-accent-text shrink-0">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-xl font-bold text-primary leading-snug">
                      {point.title}
                    </h3>
                    <p className="mt-2 body-copy flex-1">
                      {point.description}
                    </p>
                    <p className="mt-4 pt-3 border-t border-rule text-sm font-semibold text-ink">
                      {point.detail}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. KITS — Hidden when no kits are saved */}
      {kits.length > 0 && (
        <RoboticsKitsSection
          kits={kits}
          loading={loading}
          error={error}
          onEnquireKit={handleEnquireKitFallback}
        />
      )}

      {/* 6. REVIEWS (text cards + inline landscape videos, no review photos/thumbnails) */}
      {(hasTextReviews || hasVideoReviews) && (
        <section id="reviews" className="py-16 lg:py-20 bg-background text-ink border-t border-rule">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2.5">
                  <Quote
                    className="h-6 w-6 text-accent-text fill-accent-text shrink-0"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-bold text-accent-text tracking-wide">
                    Reviews &amp; Feedback
                  </p>
                </div>
                <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-primary leading-[1.14] text-balance">
                  Hear From Our Learners
                </h2>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('/testimonials')}
                className="self-start sm:self-end inline-flex items-center gap-2 min-h-[44px] px-1 text-sm font-bold text-primary hover:text-primary-hover hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-md"
              >
                <span>View all reviews</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            {hasTextReviews && (
              <div className="mt-10">
                <div
                  ref={reviewTrackRef}
                  onScroll={reviewSlides.length > 1 ? handleReviewTrackScroll : undefined}
                  aria-label="Written reviews"
                  className={textReviewGridClass}
                >
                  {reviewSlides.map((review) => {
                    const metaDetails = [review.role, review.city].filter(Boolean).join(' · ');
                    return (
                      <article
                        key={review.id}
                        className={`rounded-2xl bg-surface border border-rule shadow-soft p-5 flex flex-col h-full ${
                          reviewSlides.length > 1
                            ? 'snap-center shrink-0 w-[86vw] max-w-[340px] md:w-auto md:max-w-none md:shrink'
                            : 'w-full'
                        }`}
                      >
                        <blockquote className="flex flex-1 flex-col">
                          <div className="flex flex-1 flex-col justify-between gap-4">
                            <p className="font-[var(--font-heading)] text-[0.95rem] font-medium text-ink leading-relaxed">
                              “{review.quote}”
                            </p>

                            {typeof review.rating === 'number' &&
                              review.rating >= 1 &&
                              review.rating <= 5 && (
                                <div
                                  className="inline-flex items-center gap-1"
                                  role="img"
                                  aria-label={`Rated ${review.rating} out of 5 stars`}
                                >
                                  {[1, 2, 3, 4, 5].map((starIdx) => (
                                    <Star
                                      key={starIdx}
                                      className={`h-3.5 w-3.5 ${
                                        starIdx <= review.rating!
                                          ? 'text-highlight fill-highlight'
                                          : 'text-rule'
                                      }`}
                                      aria-hidden="true"
                                    />
                                  ))}
                                </div>
                              )}
                          </div>

                          <footer className="mt-4 pt-4 border-t border-rule min-h-[58px]">
                            <p className="text-sm font-bold text-ink leading-snug">
                              {review.author}
                            </p>
                            {(review.course || metaDetails) && (
                              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs leading-snug">
                                {review.course && (
                                  <span className="font-semibold text-accent-text">
                                    {review.course}
                                  </span>
                                )}
                                {review.course && metaDetails && (
                                  <span aria-hidden="true" className="text-rule">
                                    ·
                                  </span>
                                )}
                                {metaDetails && (
                                  <span className="text-ink-muted">{metaDetails}</span>
                                )}
                              </p>
                            )}
                          </footer>
                        </blockquote>
                      </article>
                    );
                  })}
                </div>

                {reviewSlides.length > 1 && (
                  <div className="mt-5 flex md:hidden items-center justify-between gap-4">
                    <div className="flex items-center gap-1.5" role="tablist" aria-label="Select review">
                      {reviewSlides.map((review, idx) => {
                        const isCurrent = idx === safeReviewIndex;
                        return (
                          <button
                            key={review.id}
                            type="button"
                            role="tab"
                            aria-selected={isCurrent}
                            aria-label={`Show review ${idx + 1} of ${reviewSlides.length}`}
                            onClick={() => scrollToReviewSlide(idx)}
                            className="inline-flex h-11 min-w-[28px] items-center justify-center px-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-md"
                          >
                            <span
                              className={`block h-2 rounded-full transition-all duration-150 ${
                                isCurrent ? 'w-7 bg-primary' : 'w-2 bg-rule'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          scrollToReviewSlide(
                            (safeReviewIndex - 1 + reviewSlides.length) % reviewSlides.length
                          )
                        }
                        aria-label="Previous review"
                        className="inline-flex items-center justify-center h-11 w-11 rounded-full border border-rule bg-surface text-ink hover:bg-primary hover:border-primary hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          scrollToReviewSlide((safeReviewIndex + 1) % reviewSlides.length)
                        }
                        aria-label="Next review"
                        className="inline-flex items-center justify-center h-11 w-11 rounded-full border border-rule bg-surface text-ink hover:bg-primary hover:border-primary hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {hasVideoReviews && (
              <div className={hasTextReviews ? 'mt-12 pt-10 border-t border-rule' : 'mt-10'}>
                <div className={videoGridClass} aria-label="Review videos">
                  {reviewVideos.map((item) => {
                    const yt = parseYouTubeUrl(item.videoUrl);
                    const isUploadedVideo = !yt && item.videoUrl.startsWith('https://');
                    const isPlaying = playingVideoId === item.id;
                    const showControls = startedVideoId === item.id || isPlaying;

                    return (
                      <article
                        key={item.id}
                        className="w-full sm:w-[calc((100%-1.25rem)/2)] min-[1200px]:w-[calc((100%-3.75rem)/4)] rounded-2xl bg-surface border border-rule shadow-soft overflow-hidden flex flex-col"
                      >
                        <div className="relative w-full aspect-video bg-black overflow-hidden">
                          {yt ? (
                            <iframe
                              ref={(el) => {
                                youtubeRefs.current[item.id] = el;
                              }}
                              src={`https://www.youtube-nocookie.com/embed/${yt.videoId}?rel=0&enablejsapi=1`}
                              title={`Video review from ${item.name}`}
                              loading="lazy"
                              className="h-full w-full border-0"
                              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                              allowFullScreen
                              referrerPolicy="strict-origin-when-cross-origin"
                            />
                          ) : isUploadedVideo ? (
                            <>
                              <video
                                ref={(el) => {
                                  videoRefs.current[item.id] = el;
                                }}
                                src={item.videoUrl}
                                preload="metadata"
                                playsInline
                                controls={showControls}
                                onPlay={() => {
                                  pauseAllOtherVideos(item.id);
                                  setStartedVideoId(item.id);
                                  setPlayingVideoId(item.id);
                                }}
                                onPause={() => {
                                  setPlayingVideoId((prev) => (prev === item.id ? null : prev));
                                }}
                                onEnded={() => {
                                  setPlayingVideoId((prev) => (prev === item.id ? null : prev));
                                }}
                                aria-label={`Video review from ${item.name}`}
                                className="h-full w-full object-contain bg-black"
                              >
                                Your browser does not support video playback.
                              </video>

                              {!showControls && (
                                <button
                                  type="button"
                                  onClick={() => handlePlayUploadedVideo(item.id)}
                                  aria-label={`Play video review from ${item.name}`}
                                  className="group absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/35 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-highlight"
                                >
                                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white shadow-lg transition-transform duration-150 group-hover:scale-105 motion-reduce:group-hover:scale-100">
                                    <Play className="h-5 w-5 fill-current ml-0.5" aria-hidden="true" />
                                  </span>
                                </button>
                              )}
                            </>
                          ) : (
                            <div className="h-full w-full flex items-center justify-center px-4 text-center text-sm text-white/80">
                              Video unavailable
                            </div>
                          )}
                        </div>

                        <div className="p-4 flex-1 flex flex-col">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-snug">
                            <span
                              className={`font-bold ${
                                item.label === 'Parent'
                                  ? 'text-highlight-text'
                                  : item.label === 'Principal'
                                  ? 'text-primary'
                                  : 'text-accent-text'
                              }`}
                            >
                              {item.label}
                            </span>
                            {item.classLabel && (
                              <>
                                <span aria-hidden="true" className="text-rule">
                                  ·
                                </span>
                                <span className="text-ink-muted">{item.classLabel}</span>
                              </>
                            )}
                          </div>
                          <h3 className="mt-1 font-[var(--font-heading)] text-base font-bold text-primary leading-snug">
                            {item.name}
                          </h3>
                          {item.quote && (
                            <p className="mt-2 text-xs text-ink leading-relaxed">
                              “{item.quote}”
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 7. FREE TRIAL BOOKING */}
      <section id="free-trial" className="py-14 lg:py-20 bg-background border-t border-rule text-ink scroll-mt-20">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <p className="inline-flex items-center gap-2 text-sm font-bold text-accent-text uppercase tracking-wide">
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              <span>Free Trial Booking</span>
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              Book a free trial class
            </h2>
            <p className="mt-4 section-intro">
              Pick a convenient time to experience a live interactive class.
            </p>
          </div>

          <EnquiryForm
            preselectedCourseSlug={singleMatchedCourseSlug}
            preselectedClass={selectedClass || undefined}
            enquiryType="Free trial"
            heading="Reserve a free trial slot"
            subtext="Two quick steps to request a live trial class."
            submitLabel="Book free trial"
          />
        </div>
      </section>

      {/* 8. FULL-WIDTH FREE TRIAL CTA BAND ABOVE FOOTER */}
      <section className="bg-primary text-white py-12 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="max-w-2xl">
            <h2 className="font-[var(--font-heading)] text-3xl sm:text-4xl font-bold text-white leading-tight">
              Book a Free Trial
            </h2>
            <p className="mt-2 text-base sm:text-lg text-white/90">
              Experience a live, hands-on class with our mentors before enrolling.
            </p>
          </div>
          <a
            href="/#free-trial"
            onClick={(e) => {
              e.preventDefault();
              const prefersReduced =
                typeof window !== 'undefined' &&
                window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
              const el = document.getElementById('free-trial');
              if (el) {
                el.scrollIntoView({
                  behavior: prefersReduced ? 'auto' : 'smooth',
                  block: 'start',
                });
              } else {
                onNavigate('/', 'free-trial');
              }
            }}
            className="btn-primary min-h-[48px] px-7 py-3 gap-2 text-sm no-underline shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Book Free Trial</span>
          </a>
        </div>
      </section>
    </>
  );
}
