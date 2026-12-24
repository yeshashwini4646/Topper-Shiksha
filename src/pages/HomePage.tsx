import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bot,
  Calculator,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  MessageCircle,
  PlayCircle,
  Quote,
  School,
  Star,
  Sun,
  Users,
  Wrench,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  CLASS_OPTIONS,
  HOME_FAQS,
  HOW_IT_WORKS_STEPS,
  SITE_INFO,
  TRUST_STATS,
} from '../data/siteData';
import type { CourseItem, EnquiryType, GalleryItem, ReviewItem } from '../types';
import { usePublicData } from '../contexts/PublicDataContext';
import { AssetSlot } from '../components/AssetSlot';
import { HeroVideo } from '../components/HeroVideo';
import { GroupedCoursesGrid } from '../components/GroupedCoursesGrid';
import { CourseVisual } from '../components/CourseVisual';
import { EnquiryForm } from '../components/EnquiryForm';
import { LightboxModal } from '../components/LightboxModal';
import { PhoneContact } from '../components/PhoneContact';
import { LatestVideosSection } from '../components/LatestVideosSection';
import { WaveDivider } from '../components/WaveDivider';
import { AnimatedStat } from '../components/AnimatedStat';
import { STUDENT_BUILD_ITEMS, WhatStudentsBuild } from '../components/WhatStudentsBuild';
import { RoboticsKitsSection } from '../components/RoboticsKitsSection';
import { GoogleRatingSection } from '../components/GoogleRatingSection';
import { HomePromoSection } from '../components/HomePromoSection';
import { ReviewVideosRow } from '../components/ReviewVideosRow';
import {
  COURSE_MODE_DISPLAY,
  COURSE_SESSIONS_LABEL,
  getAgeGroupLabel,
  getBadgeClassName,
  getCourseBadges,
  getCourseGradeGroup,
  GRADE_GROUPS,
} from '../utils/courseMeta';
import {
  isAwardGalleryItem,
  isShownOnHome,
  isStudentCertificatePhoto,
} from '../utils/galleryFilter';
import { usePageSeo } from '../utils/seo';

interface HomePageProps {
  onNavigate: (path: string, hash?: string) => void;
  onEnrol: (courseSlug?: string, childClass?: string, type?: 'demo' | 'free-trial') => void;
  onBookTrial: (courseSlug?: string) => void;
  onBookDemo: (course: CourseItem, defaultGrade?: string) => void;
  onEnquireKit: (kitName: string) => void;
}

const STEP_ICONS = [Compass, CalendarCheck, PlayCircle, Award];

const CLASS_TABS: Array<{ id: string; label: string; classes: number[] }> = [
  { id: 'all', label: 'All Grades', classes: [] },
  ...GRADE_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    classes: group.classes,
  })),
];

const CLASS_GROUPS = GRADE_GROUPS;

const FEATURED_STUDENT_REVIEW: ReviewItem = {
  id: 'featured-presidency-painting-cca',
  quote:
    "Topper Shiksha's Painting CCA was my favorite class! I learned different painting techniques, explored new colors, and created my own artworks. It helped me express my creativity in a fun way!",
  author: 'Student from Presidency School',
  role: 'Student',
  course: 'Painting CCA',
  city: 'Bangalore',
  type: 'student',
  image: '/images/student%20feedback%204.png',
  imageAlt: 'Student from Presidency School holding Topper Shiksha completion certificate',
  rating: 5,
};

function isPlaceholderReview(item: ReviewItem): boolean {
  const quote = (item.quote || '').toLowerCase();
  const author = (item.author || '').toLowerCase();
  return quote.includes('[placeholder') || author.includes('(placeholder)');
}

export function HomePage({ onNavigate, onEnrol, onBookTrial, onBookDemo, onEnquireKit }: HomePageProps) {
  usePageSeo({
    title: 'Topper Shiksha – Empowering Young Minds',
    description:
      'We are a leading skill training institute with interactive teaching methods and skill-focused approach that ensures every student excels in academics and beyond.',
  });

  const { courses, gallery, testimonials, reviewVideos, videos, kits, loading, error } = usePublicData();
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedInterest, setSelectedInterest] = useState<string>('');
  const [activeClassTab, setActiveClassTab] = useState<string>('all');
  const [activeClassGroupId, setActiveClassGroupId] = useState<string>('grade-1-2');
  const [reviewIndex, setReviewIndex] = useState<number>(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [finalFormType, setFinalFormType] = useState<EnquiryType>('General');
  const [lightboxState, setLightboxState] = useState<{
    items: GalleryItem[];
    index: number;
  } | null>(null);

  const hasPickerInput = Boolean(selectedClass || selectedInterest);

  const matchingCourses = useMemo(() => {
    if (!hasPickerInput) return [];
    const clsNum = selectedClass ? Number(selectedClass) : null;
    return courses.filter((course) => {
      const classOk = clsNum ? course.classes.includes(clsNum) : true;
      const badgeOk =
        !selectedInterest ||
        (selectedInterest === 'Kit'
          ? getCourseBadges(course).some((b) => b.toLowerCase().includes('kit'))
          : selectedInterest === 'Lab'
          ? getCourseBadges(course).some((b) => b.toLowerCase().includes('lab'))
          : getCourseGradeGroup(course) === selectedInterest);
      return classOk && badgeOk;
    });
  }, [courses, hasPickerInput, selectedClass, selectedInterest]);

  const activeTabObj = CLASS_TABS.find((tab) => tab.id === activeClassTab) || CLASS_TABS[0];

  const tabFilteredCourses = useMemo(() => {
    if (activeTabObj.id === 'all' || activeTabObj.classes.length === 0) {
      return courses;
    }
    return courses.filter((course) => getCourseGradeGroup(course) === activeTabObj.id);
  }, [courses, activeTabObj]);

  const visibleGallery = useMemo(
    () =>
      gallery.filter(
        (item) =>
          isShownOnHome(item) &&
          !isAwardGalleryItem(item) &&
          !isStudentCertificatePhoto(item)
      ),
    [gallery]
  );

  // Certificates & Awards: 4 student certificate presentation photos + any gallery photo moved to "Awards" in Admin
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

  const touchStartXRef = useRef<number | null>(null);

  // First review: Presidency School Painting CCA (photo 4), unless replaced in Admin.
  // Additional reviews come strictly from real, non-placeholder approved admin records.
  const reviewSlides = useMemo<ReviewItem[]>(() => {
    const realAdminReviews = testimonials.filter((item) => !isPlaceholderReview(item));
    const adminPhoto4Idx = realAdminReviews.findIndex((item) => {
      const img = (item.image || '').toLowerCase();
      return (
        img.includes('student%20feedback%204.png') ||
        img.includes('student feedback 4.png') ||
        item.quote.toLowerCase().includes('painting cca')
      );
    });

    if (adminPhoto4Idx >= 0) {
      const first = realAdminReviews[adminPhoto4Idx];
      const rest = realAdminReviews.filter((_, idx) => idx !== adminPhoto4Idx);
      return [first, ...rest];
    }

    return [FEATURED_STUDENT_REVIEW, ...realAdminReviews];
  }, [testimonials]);

  const safeReviewIndex = reviewSlides.length > 0 ? reviewIndex % reviewSlides.length : 0;
  const activeReview = reviewSlides[safeReviewIndex] || null;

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
    if (diff > 0) {
      handleNextReview();
    } else {
      handlePrevReview();
    }
  };

  return (
    <>
      {/* 1. HERO (BRIGHT LIGHT) — Soft pastel ambient washes, sunny yellow underline, tilted video frame & floating skill badges */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F3F8FF] via-[#F7FAFF] to-[#FFFFFF] text-ink">
        {/* Soft joyful ambient washes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 h-96 w-96 rounded-full bg-[#FFC93C]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 -left-24 h-80 w-80 rounded-full bg-[#2EC4B6]/16 blur-3xl"
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-12 sm:pt-16 sm:pb-14 lg:pt-20 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-6 flex flex-col">
              <h1 className="text-[clamp(2.75rem,6vw,4.5rem)] font-bold leading-[1.06] tracking-tight text-primary">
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

              <p className="mt-5 text-base sm:text-lg text-ink-muted leading-relaxed max-w-[52ch]">
                Hands-on live classes that help school students build real projects and confidence.
              </p>

              {/* Hero CTAs kept on ONE line across 320px mobile, tablet, and desktop */}
              <div className="mt-8 flex flex-nowrap items-stretch gap-1.5 min-[375px]:gap-2 sm:gap-3 lg:gap-2">
                <a
                  href="/#classes"
                  onClick={(e) => {
                    e.preventDefault();
                    const el = document.getElementById('classes');
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                      onNavigate('/', 'classes');
                    }
                  }}
                  className="btn-primary flex-1 sm:flex-none lg:flex-1 xl:flex-none min-w-0 min-h-[44px] sm:min-h-[48px] xl:min-h-[50px] px-2 min-[375px]:px-2.5 sm:px-4 lg:px-2.5 xl:px-3 py-2 gap-1.5 whitespace-normal sm:whitespace-nowrap text-center leading-tight text-[10px] min-[375px]:text-[11px] sm:text-xs lg:text-[10px] xl:text-[11.5px] tracking-normal sm:tracking-[0.03em] lg:tracking-[0.01em] xl:tracking-[0.02em] no-underline"
                >
                  <Users className="hidden sm:block lg:hidden xl:block h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0" aria-hidden="true" />
                  <span>Online Classes</span>
                </a>

                <a
                  href="/courses"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/courses');
                  }}
                  className="btn-secondary flex-1 sm:flex-none lg:flex-1 xl:flex-none min-w-0 min-h-[44px] sm:min-h-[48px] xl:min-h-[50px] px-2 min-[375px]:px-2.5 sm:px-4 lg:px-2.5 xl:px-3 py-2 gap-1.5 whitespace-normal sm:whitespace-nowrap text-center leading-tight text-[10px] min-[375px]:text-[11px] sm:text-xs lg:text-[10px] xl:text-[11.5px] tracking-normal sm:tracking-[0.03em] lg:tracking-[0.01em] xl:tracking-[0.02em] no-underline"
                >
                  <span>Explore Courses</span>
                  <ArrowRight className="hidden sm:block lg:hidden xl:block h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0" aria-hidden="true" />
                </a>

                <a
                  href="/school-registration"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/school-registration');
                  }}
                  className="btn-secondary flex-1 sm:flex-none lg:flex-1 xl:flex-none min-w-0 min-h-[44px] sm:min-h-[48px] xl:min-h-[50px] px-2 min-[375px]:px-2.5 sm:px-4 lg:px-2.5 xl:px-3 py-2 gap-1.5 whitespace-normal sm:whitespace-nowrap text-center leading-tight text-[10px] min-[375px]:text-[11px] sm:text-xs lg:text-[10px] xl:text-[11.5px] tracking-normal sm:tracking-[0.03em] lg:tracking-[0.01em] xl:tracking-[0.02em] no-underline"
                >
                  <School className="hidden sm:block lg:hidden xl:block h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0" aria-hidden="true" />
                  <span>Register Your School</span>
                </a>
              </div>

              <p className="mt-6 text-sm font-semibold text-ink-muted">
                Live online &amp; campus batches · Project-based certificate on completion
              </p>
            </div>

            {/* Right column: Modern rounded video frame with soft shadow and floating badges */}
            <div className="lg:col-span-6 relative px-1 sm:px-4 lg:px-2 pt-8 pb-4 lg:py-8">
              {/* Floating skill badges (reduced-motion safe, never cover Play/Pause control) */}
              <div
                aria-hidden="true"
                className="badge-float-1 absolute top-2 left-3 sm:left-6 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white text-ink shadow-soft border border-rule"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-accent-tint border border-accent-border text-accent-text shrink-0">
                  <Bot className="h-4 w-4" />
                </span>
                <span className="text-sm font-bold leading-none">Robot</span>
              </div>

              <div
                aria-hidden="true"
                className="badge-float-2 absolute top-2 right-3 sm:right-6 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white text-ink shadow-soft border border-rule"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-highlight/25 border border-highlight/60 text-highlight-text shrink-0">
                  <Calculator className="h-4 w-4" />
                </span>
                <span className="text-sm font-bold leading-none">Maths</span>
              </div>

              {/* Clean rounded frame with soft shadow and even spacing */}
              <div className="relative z-10 w-full rounded-3xl p-2.5 sm:p-3 bg-white border border-rule shadow-[0_20px_48px_rgba(29,95,209,0.14),0_6px_18px_rgba(31,42,68,0.06)]">
                <HeroVideo />
              </div>

              <p className="mt-4 text-sm text-ink-muted text-center">
                Inside our live interactive student sessions
              </p>
            </div>
          </div>

          {/* Full-width quick Find a course strip below the hero split */}
          <div className="mt-10 lg:mt-12 rounded-2xl bg-white text-ink border border-rule p-5 sm:p-6 shadow-soft">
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
                  Grade group / badge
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
                    className="min-h-[48px] px-3 text-sm font-semibold text-ink-muted hover:text-ink underline underline-offset-4 whitespace-nowrap"
                  >
                    Reset
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('/courses')}
                    className="min-h-[48px] px-3 text-sm font-semibold text-primary hover:text-primary-hover underline underline-offset-4 whitespace-nowrap"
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
                        return (
                          <li
                            key={course.slug}
                            className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3.5 rounded-xl bg-tint border border-rule"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="text-base font-bold text-ink">
                                  {course.title}
                                </p>
                                {badges.map((badge) => (
                                  <span
                                    key={badge}
                                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${getBadgeClassName(badge)}`}
                                  >
                                    {badge}
                                  </span>
                                ))}
                              </div>
                              <p className="text-sm text-ink-muted tabular-nums">
                                {course.classRange}
                                {getAgeGroupLabel(course.classes, course.classRange)
                                  ? ` · ${getAgeGroupLabel(course.classes, course.classRange)}`
                                  : ''}
                                {` · ${COURSE_SESSIONS_LABEL} · ${COURSE_MODE_DISPLAY}`}
                              </p>
                            </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onNavigate(`/courses/${course.slug}`)}
                              className="min-h-[40px] px-2 text-sm font-semibold text-ink underline underline-offset-4 whitespace-nowrap"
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
                      className="font-semibold text-ink underline underline-offset-4"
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

      {/* PROMO SECTION — Interactive class picker & quick CTAs right below the hero */}
      <HomePromoSection
        courses={courses}
        onNavigate={onNavigate}
        onBookTrialWithSelection={(courseSlug, childClass) =>
          onEnrol(courseSlug, childClass, 'demo')
        }
      />

      {/* CLASSES SECTION — Single merged section with interactive tabs for Grade 1–2, Grade 3–5, and Grade 6–9 */}
      <section id="classes" className="py-14 lg:py-20 bg-background text-ink border-t border-rule scroll-mt-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-3xl sm:text-4xl font-bold text-primary leading-tight">
                Classes
              </h2>
              <p className="mt-2 text-base sm:text-lg text-ink-muted leading-relaxed">
                Online and offline classes for school students
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Choose a grade group"
              className="flex flex-wrap items-center gap-2"
            >
              {CLASS_GROUPS.map((group) => {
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

          {(() => {
            const activeGroup =
              CLASS_GROUPS.find((group) => group.id === activeClassGroupId) || CLASS_GROUPS[0];
            const groupCourses = courses.filter(
              (course) => getCourseGradeGroup(course) === activeGroup.id
            );

            return (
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
                ) : groupCourses.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                    {groupCourses.map((course) => {
                      const ageLabel = getAgeGroupLabel(course.classes, course.classRange);
                      const badges = getCourseBadges(course);

                      return (
                        <article
                          key={course.slug}
                          className="group flex flex-col h-full rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/50 hover:shadow-soft-hover motion-reduce:hover:translate-y-0"
                        >
                          <button
                            type="button"
                            onClick={() => onNavigate(`/courses/${course.slug}`)}
                            className="block w-full text-left overflow-hidden bg-tint cursor-pointer"
                            aria-label={`View ${course.title} details`}
                          >
                            <div className="transition-transform duration-300 ease-out group-hover:scale-[1.05] motion-reduce:group-hover:scale-100">
                              <CourseVisual course={course} className="aspect-[4/3]" />
                            </div>
                          </button>

                          <div className="flex flex-1 flex-col p-6">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold text-accent-text tabular-nums">
                                <span>{course.classRange}</span>
                                {ageLabel && (
                                  <>
                                    <span aria-hidden="true" className="mx-1.5 text-ink-muted">·</span>
                                    <span className="text-ink-muted">{ageLabel}</span>
                                  </>
                                )}
                              </p>
                              {badges.map((badge) => (
                                <span
                                  key={badge}
                                  className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${getBadgeClassName(badge)}`}
                                >
                                  {badge}
                                </span>
                              ))}
                            </div>

                            <h3 className="mt-2 text-2xl font-bold text-primary leading-snug">
                              {course.title}
                            </h3>

                            <div className="mt-2 space-y-1 text-sm text-ink-muted leading-relaxed flex-1 tabular-nums">
                              <p className="font-semibold text-ink">{COURSE_SESSIONS_LABEL}</p>
                              <p>{COURSE_MODE_DISPLAY}</p>
                            </div>

                            <div className="mt-6 pt-4 border-t border-rule flex flex-col gap-2.5">
                              <button
                                type="button"
                                onClick={() => onBookDemo(course, activeGroup.defaultClass)}
                                className="btn-primary w-full min-h-[44px] px-3 text-xs"
                              >
                                <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Book a Demo Session</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onNavigate(`/courses/${course.slug}`)}
                                className="btn-secondary w-full min-h-[42px] px-3 text-xs"
                              >
                                <span>View details</span>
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
            );
          })()}
        </div>
      </section>

      {/* 2. STATS BAND — Counts up once when scrolled into view */}
      <section aria-label="Institute reach" className="bg-tint text-ink border-y border-rule">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 text-center">
            {TRUST_STATS.map((stat, idx) => (
              <div
                key={stat.label}
                className={
                  idx > 0
                    ? 'sm:border-l sm:border-rule pt-6 sm:pt-0 border-t sm:border-t-0 border-rule'
                    : ''
                }
              >
                <p className="font-[var(--font-heading)] text-4xl sm:text-5xl lg:text-6xl font-bold text-primary leading-none">
                  <AnimatedStat value={stat.value} />
                </p>
                <p className="mt-2 text-base sm:text-lg font-semibold text-ink">
                  {stat.label}
                </p>
                {stat.note && (
                  <p className="text-sm text-ink-muted">{stat.note}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <WaveDivider topColor="#F3F8FF" bottomColor="#FFFFFF" />

      {/* 3. ENROLL YOUR CHILD (WHITE SECTION) */}
      <section className="py-16 lg:py-20 bg-background text-ink">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <p className="text-sm font-bold text-accent-text uppercase tracking-wide">
                Start Learning
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
                Enroll Your Child
              </h2>
              <p className="mt-4 text-base sm:text-lg text-ink-muted leading-relaxed max-w-[46ch]">
                Fun, guided live sessions for Grade 1 to Grade 9.
              </p>

              <ul className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-[520px]">
                <li className="flex items-center gap-2.5 rounded-xl bg-tint border border-rule px-3.5 py-2.5 text-sm font-bold text-ink">
                  <Users className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                  <span>Live classes</span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl bg-tint border border-rule px-3.5 py-2.5 text-sm font-bold text-ink">
                  <Wrench className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                  <span>Hands-on builds</span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl bg-tint border border-rule px-3.5 py-2.5 text-sm font-bold text-ink">
                  <Award className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                  <span>Certified</span>
                </li>
              </ul>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onEnrol()}
                  className="btn-primary min-h-[48px]"
                >
                  <span>Enroll now</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center justify-center">
              <div className="rounded-2xl bg-tint border border-rule p-3 shadow-soft">
                <img
                  src="/images/home-illustration.svg"
                  alt="A friendly robot with books, code and maths symbols"
                  width={800}
                  height={600}
                  loading="lazy"
                  className="w-full max-w-[520px] h-auto rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider topColor="#FFFFFF" bottomColor="#F3F8FF" flip />

      {/* 4. COURSES WITH "CHOOSE YOUR CLASS" TABS (SOFT BLUE TINT) */}
      <section id="courses" className="py-16 lg:py-24 bg-tint scroll-mt-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <p className="text-sm font-bold text-accent-text uppercase tracking-wide">Curriculum</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
                Skill courses built for school students
              </h2>
              <p className="mt-2 text-base text-ink-muted leading-relaxed">
                Pick a class below to explore matching skill tracks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/courses')}
              className="inline-flex items-center gap-2 min-h-[44px] text-base font-bold text-primary underline underline-offset-4 hover:text-primary-hover shrink-0 self-start sm:self-end"
            >
              <span>Filter all courses</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Interactive "Choose your grade" tabs */}
          <div className="mb-10">
            <p className="text-sm font-bold text-ink mb-3">Choose your grade</p>
            <div
              role="tablist"
              aria-label="Filter courses by grade group"
              className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-white border border-rule shadow-soft w-fit max-w-full"
            >
              {CLASS_TABS.map((tab) => {
                const isActive = tab.id === activeClassTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveClassTab(tab.id)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-primary text-white shadow-soft'
                        : 'text-ink hover:bg-tint hover:text-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            {!loading && !error && courses.length > 0 && (
              <p className="mt-3 text-sm font-semibold text-ink-muted tabular-nums" aria-live="polite">
                {activeTabObj.id === 'all'
                  ? `Showing all ${tabFilteredCourses.length} courses`
                  : `Showing ${tabFilteredCourses.length} ${
                      tabFilteredCourses.length === 1 ? 'course' : 'courses'
                    } for ${activeTabObj.label}`}
              </p>
            )}
          </div>

          {error ? (
            <div className="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error font-semibold">
              {error}
            </div>
          ) : loading ? (
            <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
              Loading courses...
            </div>
          ) : tabFilteredCourses.length > 0 ? (
            <GroupedCoursesGrid
              courses={tabFilteredCourses}
              onViewDetails={(slug) => onNavigate(`/courses/${slug}`)}
              onBookDemo={onBookDemo}
            />
          ) : courses.length > 0 ? (
            <div className="rounded-2xl bg-surface border border-rule p-10 text-center shadow-soft">
              <p className="text-lg font-bold text-ink">
                No courses listed specifically for {activeTabObj.label}
              </p>
              <button
                type="button"
                onClick={() => setActiveClassTab('all')}
                className="mt-4 btn-primary min-h-[44px]"
              >
                Show all courses
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
              Courses coming soon
            </div>
          )}

          <div className="mt-12 rounded-2xl bg-white border border-rule p-6 sm:p-8 shadow-soft grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="md:col-span-6 flex flex-col items-start gap-5">
              <div className="flex items-start gap-4">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-highlight/25 border border-highlight/50 text-highlight-text shrink-0 mt-0.5">
                  <Sun className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-2xl font-bold text-primary leading-snug">
                    School-holiday Summer Camp
                  </h3>
                  <p className="mt-1 text-base text-ink-muted">
                    Short 10–12 day holiday workshops packed with fun projects.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/summer-camp')}
                className="btn-primary min-h-[48px] shrink-0"
              >
                <span>View Summer Camp</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="md:col-span-6">
              <div className="aspect-[2/1] rounded-xl overflow-hidden border border-rule bg-surface">
                <img
                  src={SITE_INFO.summerCampImage}
                  alt={SITE_INFO.summerCampImageAlt}
                  loading="lazy"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider topColor="#F3F8FF" bottomColor="#FFFFFF" />

      {/* 5. WHAT STUDENTS BUILD (WHITE) — Uses only user-uploaded images */}
      <WhatStudentsBuild
        onExploreCourses={() => onNavigate('/courses')}
        onInspectItem={(_item, index) =>
          setLightboxState({ items: STUDENT_BUILD_ITEMS, index })
        }
      />

      <WaveDivider topColor="#FFFFFF" bottomColor="#F3F8FF" flip />

      {/* 5b. ROBOTICS KIT SHOWCASE (SOFT BLUE TINT) */}
      <RoboticsKitsSection kits={kits} loading={loading} error={error} onEnquireKit={onEnquireKit} />

      {/* 6. 4-STEP TIMELINE (SOFT BLUE TINT) */}
      <section className="py-16 lg:py-24 bg-tint text-ink border-t border-rule">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-bold text-accent-text uppercase tracking-wide">How it works</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              Four simple steps from enquiry to certificate
            </h2>
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-6 left-6 right-6 h-0.5 bg-rule"
            />
            <div
              aria-hidden="true"
              className="lg:hidden absolute top-6 bottom-6 left-6 w-0.5 bg-rule"
            />

            <ol className="relative grid grid-cols-1 lg:grid-cols-4 gap-8">
              {HOW_IT_WORKS_STEPS.map((step, idx) => {
                const StepIcon = STEP_ICONS[idx % STEP_ICONS.length];
                return (
                  <li key={step.number} className="relative flex lg:flex-col gap-5 lg:gap-4">
                    <div className="relative z-10 inline-flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-primary text-white font-[var(--font-heading)] text-lg font-bold tabular-nums shadow-soft">
                        {step.number}
                      </span>
                      <span className="hidden lg:inline-flex items-center justify-center h-10 w-10 rounded-xl bg-accent-tint border border-accent-border text-accent-text">
                        <StepIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-primary leading-snug">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-sm sm:text-base text-ink-muted leading-relaxed line-clamp-2">
                        {step.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      <WaveDivider topColor="#F3F8FF" bottomColor="#FFFFFF" />

      {/* 7. AWARDS (directly above STUDENTS FEEDBACK) */}
      <section id="awards" className="scroll-mt-20">
        <div id="why-us" className="py-16 lg:py-24 bg-background text-ink scroll-mt-20">
          <span id="certificate" className="sr-only" aria-hidden="true" />
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="inline-flex items-center gap-2 text-sm font-bold text-accent-text uppercase tracking-wide">
                <Award className="h-4 w-4" aria-hidden="true" />
                <span>Awards</span>
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
                Certificates &amp; Awards
              </h2>
              <p className="mt-2 text-base text-ink-muted leading-relaxed">
                Celebrating our students receiving their course completion certificates.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {awardItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxState({ items: awardItems, index: idx })}
                  aria-label={`View ${item.title}`}
                  className="group rounded-2xl overflow-hidden bg-surface border border-rule shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-soft-hover motion-reduce:hover:translate-y-0 cursor-pointer"
                >
                  <div className="aspect-[4/5] bg-[#E7ECEA] overflow-hidden p-1">
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="lazy"
                      className="w-full h-full object-contain object-bottom"
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <WaveDivider topColor="#FFFFFF" bottomColor="#0B0B0D" />

        {/* Existing STUDENTS FEEDBACK slider directly below Awards */}
        <div id="reviews" className="py-16 lg:py-24 bg-[#0B0B0D] text-white scroll-mt-20">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left column: red quote icon, label, heading, copy, 99% stat */}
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
                  <AnimatedStat value="99%" />
                </p>
                <p className="text-sm sm:text-base font-semibold text-white/85 max-w-[190px] leading-snug">
                  Student&apos;s Complete Course Successfully
                </p>
              </div>
            </div>

            {/* Right column: swipeable review slider (photo left on desktop, above text on mobile) */}
            <div className="lg:col-span-7">
              {loading && reviewSlides.length === 0 ? (
                <div className="rounded-2xl bg-[#16161A] border border-white/15 p-8 text-center text-white/75">
                  Loading reviews...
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
              onClick={() => onBookTrial()}
              className="btn-primary w-full sm:w-auto min-h-[50px] px-8 text-sm"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Book a Demo</span>
            </button>
          </div>
        </div>
        </div>
      </section>

      <WaveDivider topColor="#0B0B0D" bottomColor="#F3F8FF" flip />

      {/* 9. PHOTO GALLERY WITH LIGHTBOX (SOFT BLUE TINT) */}
      <section id="gallery" className="py-16 lg:py-24 bg-tint text-ink scroll-mt-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-bold text-accent-text uppercase tracking-wide">Gallery</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              Student Certificates &amp; Moments
            </h2>
            <p className="mt-2 text-base text-ink-muted">
              Tap any photo to view it full screen.
            </p>
          </div>

          {loading ? (
            <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
              Loading gallery...
            </div>
          ) : visibleGallery.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleGallery.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxState({ items: visibleGallery, index: idx })}
                  className="group h-full flex flex-col rounded-2xl overflow-hidden bg-surface border border-rule text-left shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-soft-hover motion-reduce:hover:translate-y-0"
                >
                  <div className="w-full overflow-hidden bg-tint">
                    <div className="transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100">
                      <AssetSlot
                        src={item.src}
                        alt={item.alt}
                        label={item.title}
                        aspectClassName="aspect-[5/4]"
                        fit="contain"
                      />
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-sm font-bold text-accent-text">{item.category}</p>
                    <p className="mt-1 text-base font-bold text-primary">{item.title}</p>
                  </div>
                </button>
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error font-semibold">
              {error}
            </div>
          ) : (
            <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
              Gallery coming soon
            </div>
          )}
        </div>
      </section>

      <WaveDivider topColor="#F3F8FF" bottomColor="#FFFFFF" />

      {/* 10. LATEST VIDEOS (WHITE) — Tap-to-play YouTube videos from Firestore */}
      <LatestVideosSection videos={videos} loading={loading} error={error} />

      <WaveDivider topColor="#FFFFFF" bottomColor="#F3F8FF" flip />

      {/* 11. FAQ (SOFT BLUE TINT) */}
      <section id="faq" className="py-16 lg:py-24 bg-tint text-ink scroll-mt-20">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <p className="text-sm font-bold text-accent-text uppercase tracking-wide">FAQ</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              Frequently asked questions
            </h2>
          </div>

          <div className="bg-surface text-ink rounded-2xl border border-rule divide-y divide-rule shadow-soft">
            {HOME_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full min-h-[60px] px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-background/60 transition-colors"
                  >
                    <span className="font-[var(--font-heading)] text-lg font-bold text-ink leading-snug">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 text-ink-muted shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-primary' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-6 text-base text-ink-muted leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <WaveDivider topColor="#F3F8FF" bottomColor="#FFFFFF" />

      {/* 12. FINAL ENQUIRY FORM (WHITE) */}
      <section id="enquire" className="py-16 lg:py-24 bg-background scroll-mt-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-sm font-bold text-accent-text uppercase tracking-wide">
                Get started
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
                Book a quick parent enquiry call
              </h2>
              <p className="mt-3 text-base text-ink-muted leading-relaxed">
                Pick a preferred time for a quick call or a live Demo session.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFinalFormType('Demo');
                    const wrap = document.getElementById('enquire-form-wrap');
                    wrap?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                  className="btn-primary min-h-[48px]"
                >
                  <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Book a Demo</span>
                </button>
                {finalFormType === 'Demo' && (
                  <button
                    type="button"
                    onClick={() => setFinalFormType('General')}
                    className="min-h-[44px] px-2 text-sm font-semibold text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                  >
                    Switch to general enquiry
                  </button>
                )}
              </div>

              <div className="mt-8 space-y-4 border-t border-rule pt-6">
                <PhoneContact variant="card-row" label="Call admissions" />

                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 text-ink hover:text-success-dark min-h-[48px] transition-colors"
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-success-tint border border-success/40 text-success-dark shrink-0">
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm text-ink-muted">Prefer WhatsApp?</p>
                    <p className="text-base font-bold">Start a WhatsApp chat</p>
                  </div>
                </a>
              </div>
            </div>

            <div id="enquire-form-wrap" className="lg:col-span-7">
              <EnquiryForm
                enquiryType={finalFormType}
                heading={finalFormType === 'Demo' ? 'Book a Demo session' : 'Send a quick enquiry'}
                subtext={
                  finalFormType === 'Demo'
                    ? 'Two quick steps to request a live Demo session slot.'
                    : 'Two quick steps to get matching batch timings.'
                }
                submitLabel={finalFormType === 'Demo' ? 'Book a Demo' : 'Submit enquiry'}
              />
            </div>
          </div>
        </div>
      </section>

      <LightboxModal
        items={lightboxState?.items || []}
        activeIndex={lightboxState ? lightboxState.index : null}
        onClose={() => setLightboxState(null)}
        onChangeIndex={(next) =>
          setLightboxState((prev) => (prev ? { ...prev, index: next } : null))
        }
      />
    </>
  );
}
