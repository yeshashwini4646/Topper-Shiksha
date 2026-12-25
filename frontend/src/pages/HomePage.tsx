import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  PackageCheck,
  Quote,
  Star,
  Users,
  Wrench,
} from 'lucide-react';
import { CLASS_OPTIONS, WHY_US_POINTS } from '../data/siteData';
import type { CourseItem } from '../types';
import { usePublicData } from '../contexts/PublicDataContext';
import { HeroVideo } from '../components/HeroVideo';
import { CourseVisual } from '../components/CourseVisual';
import { RoboticsKitsSection } from '../components/RoboticsKitsSection';
import { EnquiryForm } from '../components/EnquiryForm';
import {
  COURSE_MODE_DISPLAY,
  COURSE_SESSIONS_LABEL,
  getAgeGroupLabel,
  getBadgeClassName,
  getCourseBadges,
  getCourseDescription,
  getCourseGradeGroup,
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

  const { courses, testimonials, kits, loading, error } = usePublicData();
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedInterest, setSelectedInterest] = useState<string>('');
  const [activeClassGroupId, setActiveClassGroupId] = useState<string>('grade-1-2');
  const [reviewIndex, setReviewIndex] = useState(0);

  const hasPickerInput = Boolean(selectedClass || selectedInterest);

  const matchingCourses = useMemo(() => {
    if (!hasPickerInput) return [];
    const clsNum = selectedClass ? Number(selectedClass) : null;
    return courses.filter((course) => {
      const classOk = clsNum ? course.classes.includes(clsNum) : true;
      const badgeOk =
        !selectedInterest ||
        (selectedInterest === 'Kit'
          ? hasTopperShikshaKit(course)
          : selectedInterest === 'Lab'
          ? getCourseBadges(course).some((b) => b.toLowerCase().includes('lab'))
          : getCourseGradeGroup(course) === selectedInterest);
      return classOk && badgeOk;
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
  const activeReview = reviewSlides[safeReviewIndex] || null;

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
                  Grade group / kit
                </label>
                <select
                  id="hero-interest-picker"
                  value={selectedInterest}
                  onChange={(e) => setSelectedInterest(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium"
                >
                  <option value="">All grades &amp; formats</option>
                  {GRADE_GROUPS.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.label}
                    </option>
                  ))}
                  <option value="Kit">Includes Kit</option>
                  <option value="Lab">Includes Lab</option>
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
                        const badges = getCourseBadges(course);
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
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="text-base font-bold text-ink">{course.title}</p>
                                {badges.map((badge) => (
                                  <span
                                    key={badge}
                                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${getBadgeClassName(badge)}`}
                                  >
                                    {badge}
                                  </span>
                                ))}
                              </div>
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

      {/* 3. A FEW COURSES — Tabs for Grade 1–2, 3–5, 6–9 showing 3 featured courses */}
      <section
        id="classes"
        className="py-12 lg:py-16 bg-background text-ink border-t border-rule scroll-mt-20"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-3xl sm:text-4xl font-bold text-primary leading-tight">
                Popular Courses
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
            {loading ? (
              <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
                Loading courses...
              </div>
            ) : previewCourses.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {previewCourses.map((course) => {
                  const ageLabel = getAgeGroupLabel(course.classes, course.classRange);
                  const description = getCourseDescription(course);
                  const includesKit = hasTopperShikshaKit(course);
                  const courseDetailsUrl = selectedClass && course.classes.includes(Number(selectedClass))
                    ? `/courses/${course.slug}?class=${encodeURIComponent(selectedClass)}`
                    : `/courses/${course.slug}`;

                  return (
                    <article
                      key={course.slug}
                      className="group flex flex-col h-full rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-soft-hover"
                    >
                      <button
                        type="button"
                        onClick={() => onNavigate(courseDetailsUrl)}
                        className="block w-full text-left overflow-hidden bg-tint cursor-pointer"
                        aria-label={`View ${course.title} details`}
                      >
                        <div className="transition-transform duration-300 ease-out group-hover:scale-[1.04]">
                          <CourseVisual course={course} className="aspect-[16/10]" />
                        </div>
                      </button>

                      <div className="flex flex-1 flex-col p-5">
                        <p className="text-xs font-bold text-accent-text tabular-nums">
                          {course.classRange}
                          {ageLabel ? ` · ${ageLabel}` : ''}
                        </p>

                        <h3 className="mt-1.5 text-xl font-bold text-primary leading-snug">
                          {course.title}
                        </h3>

                        {description && (
                          <p className="mt-2 body-copy flex-1">
                            {description}
                          </p>
                        )}

                        <div className="mt-3 space-y-1 text-xs text-ink-muted tabular-nums">
                          <p className="font-semibold text-ink">
                            {COURSE_SESSIONS_LABEL} · {COURSE_MODE_DISPLAY}
                          </p>
                          {includesKit && (
                            <p className="inline-flex items-center gap-1.5 font-bold text-accent-text">
                              <PackageCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>{KIT_PROVIDED_TEXT}</span>
                            </p>
                          )}
                        </div>

                        <div className="mt-5 pt-4 border-t border-rule flex flex-col gap-2">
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
                            className="btn-primary w-full min-h-[42px] px-3 text-xs"
                          >
                            <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Book a Demo Session</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate(courseDetailsUrl)}
                            className="btn-secondary w-full min-h-[40px] px-3 text-xs"
                          >
                            <span>View Details</span>
                            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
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
              <span>View all courses</span>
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

      {/* 6. REVIEWS (reuses real saved reviews without inventing parent quotes) */}
      {activeReview && (
        <section id="reviews" className="py-16 lg:py-20 bg-[#0B0B0D] text-white">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-5">
                <div className="flex items-center gap-3">
                  <Quote
                    className="h-9 w-9 text-[#E53935] fill-[#E53935] shrink-0"
                    aria-hidden="true"
                  />
                  <p className="text-sm sm:text-base font-bold text-[#EF5350] uppercase tracking-wider">
                    Reviews &amp; Feedback
                  </p>
                </div>
                <h2 className="mt-4 text-3xl sm:text-4xl font-bold text-white leading-[1.14]">
                  Hear From Our Learners
                </h2>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => onNavigate('/testimonials')}
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#FFC93C] hover:underline underline-offset-4 cursor-pointer"
                  >
                    <span>View all reviews</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div
                  className="rounded-2xl bg-[#16161A] border border-white/15 p-5 sm:p-7 shadow-soft"
                  aria-live="polite"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                    {activeReview.image && (
                      <div className="sm:col-span-5 max-w-[240px] mx-auto sm:mx-0 w-full">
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

                    <div className={activeReview.image ? 'sm:col-span-7' : 'sm:col-span-12'}>
                      <blockquote>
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
                            {activeReview.course || activeReview.role}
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
                          onClick={() =>
                            setReviewIndex(
                              (prev) => (prev - 1 + reviewSlides.length) % reviewSlides.length
                            )
                          }
                          aria-label="Previous review"
                          className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-white/20 bg-white/5 text-white hover:bg-[#E53935] hover:border-[#E53935] transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setReviewIndex((prev) => (prev + 1) % reviewSlides.length)
                          }
                          aria-label="Next review"
                          className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-white/20 bg-white/5 text-white hover:bg-[#E53935] hover:border-[#E53935] transition-colors cursor-pointer"
                        >
                          <ChevronRight className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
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
    </>
  );
}
