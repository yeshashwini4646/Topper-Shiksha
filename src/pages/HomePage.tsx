import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Phone,
  Sun,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  CLASS_OPTIONS,
  HOME_FAQS,
  HOW_IT_WORKS_STEPS,
  INTEREST_OPTIONS,
  SITE_INFO,
  TRUST_STATS,
} from '../data/siteData';
import { usePublicData } from '../contexts/PublicDataContext';
import { AssetSlot } from '../components/AssetSlot';
import { HeroVideo } from '../components/HeroVideo';
import { CourseCard } from '../components/CourseCard';
import { EnquiryForm } from '../components/EnquiryForm';
import { LightboxModal } from '../components/LightboxModal';
import { LatestVideosSection } from '../components/LatestVideosSection';
import { getAgeGroupLabel } from '../utils/courseMeta';
import { usePageSeo } from '../utils/seo';

interface HomePageProps {
  onNavigate: (path: string, hash?: string) => void;
  onEnrol: (courseSlug?: string, childClass?: string) => void;
}

export function HomePage({ onNavigate, onEnrol }: HomePageProps) {
  usePageSeo({
    title: 'Topper Shiksha – Empowering Young Minds',
    description:
      'We are a leading skill training institute with interactive teaching methods and skill-focused approach that ensures every student excels in academics and beyond.',
  });

  const { courses, gallery, testimonials, videos, loading, error } = usePublicData();
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedInterest, setSelectedInterest] = useState<string>('');
  const [reviewIndex, setReviewIndex] = useState<number>(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const hasPickerInput = Boolean(selectedClass || selectedInterest);

  const matchingCourses = useMemo(() => {
    if (!hasPickerInput) return [];
    const clsNum = selectedClass ? Number(selectedClass) : null;
    return courses.filter((course) => {
      const classOk = clsNum ? course.classes.includes(clsNum) : true;
      const interestOk = selectedInterest ? course.interest === selectedInterest : true;
      return classOk && interestOk;
    });
  }, [courses, hasPickerInput, selectedClass, selectedInterest]);

  const safeReviewIndex = testimonials.length > 0 ? reviewIndex % testimonials.length : 0;
  const activeReview = testimonials[safeReviewIndex] || null;

  const handlePrevReview = () => {
    if (testimonials.length === 0) return;
    setReviewIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  const handleNextReview = () => {
    if (testimonials.length === 0) return;
    setReviewIndex((prev) => (prev + 1) % testimonials.length);
  };

  return (
    <>
      {/* 1. HERO — Rich deep navy-to-violet backdrop with framed video and 3 clear CTAs */}
      <section className="relative overflow-hidden bg-gradient-to-br from-nav via-[#2A1F5E] to-primary text-white">
        {/* Subtle ambient geometric lighting (pure CSS, compositor-safe) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-highlight/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-button/15 blur-3xl"
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10 sm:pt-16 sm:pb-12 lg:pt-20 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col">
              <p className="text-sm sm:text-base font-semibold text-highlight tracking-wide">
                Skill Training Institute · Classes 3 to 12 · Ages 8–18 yrs
              </p>

              <h1 className="mt-3 text-[clamp(2.5rem,5vw,4rem)] font-bold leading-[1.06] tracking-tight text-white">
                Empowering <span className="text-highlight">Young Minds</span>
              </h1>

              <p className="mt-4 text-base sm:text-lg text-white/90 leading-relaxed max-w-[54ch]">
                Hands-on skill training in Robotics, STEM, Vedic Maths, Coding, Design, and Web Development—designed to build real confidence in academics and beyond.
              </p>

              {/* Three clear primary hero actions */}
              <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('courses');
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                      onNavigate('/courses');
                    }
                  }}
                  className="btn-primary min-h-[48px] px-6 shadow-soft"
                >
                  <span>Explore Courses</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onEnrol()}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-lg bg-highlight text-ink font-bold text-base leading-tight whitespace-nowrap hover:bg-[#F5BE28] active:scale-[0.98] transition-all duration-150 focus-visible:outline-white"
                >
                  <span>Enroll Now</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-lg border border-white/45 bg-white/10 text-white font-semibold text-base leading-tight whitespace-nowrap hover:bg-white/20 active:scale-[0.98] transition-all duration-150 focus-visible:outline-white"
                >
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Contact Us</span>
                </button>
              </div>

              <p className="mt-6 text-sm text-white/80">
                Live online &amp; campus batches · Project-based certificate on completion
              </p>
            </div>

            {/* Right column: elevated 16:9 hero video without cropping */}
            <div className="lg:col-span-6 flex flex-col items-center justify-center w-full">
              <div className="w-full rounded-2xl p-1.5 bg-white/10 ring-1 ring-white/20 shadow-2xl">
                <HeroVideo />
              </div>
              <p className="mt-3 text-sm text-white/75 text-center">
                Inside our interactive Robotics, Coding, STEM &amp; Design sessions
              </p>
            </div>
          </div>

          {/* Full-width quick Find a course strip below the hero split */}
          <div className="mt-10 lg:mt-12 rounded-2xl bg-surface text-ink border border-rule p-5 sm:p-6 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-end">
              <div className="lg:col-span-3">
                <h2 className="text-xl font-bold text-ink leading-tight">
                  Find a course
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Filter by your child’s class and interest
                </p>
              </div>

              <div className="lg:col-span-4">
                <label
                  htmlFor="hero-class-picker"
                  className="block text-sm font-semibold text-ink mb-1.5"
                >
                  Child’s class
                </label>
                <select
                  id="hero-class-picker"
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium"
                >
                  <option value="">Any class (3–12)</option>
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
                  Interest area
                </label>
                <select
                  id="hero-interest-picker"
                  value={selectedInterest}
                  onChange={(e) => setSelectedInterest(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium"
                >
                  <option value="">Any interest</option>
                  {INTEREST_OPTIONS.map((interest) => (
                    <option key={interest} value={interest}>
                      {interest}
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
                      {matchingCourses.map((course) => (
                        <li
                          key={course.slug}
                          className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3.5 rounded-xl bg-tint border border-rule"
                        >
                          <div className="min-w-0">
                            <p className="text-base font-bold text-ink truncate">
                              {course.title}
                            </p>
                            <p className="text-sm text-ink-muted tabular-nums">
                              {course.classRange}
                              {getAgeGroupLabel(course.classes, course.classRange)
                                ? ` · ${getAgeGroupLabel(course.classes, course.classRange)}`
                                : ''}
                              {' · '}
                              {course.sessionsLabel}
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
                      ))}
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

      {/* 2. STATS BAND — 270+ Schools · 150K+ Students · 18+ Cities */}
      <section aria-label="Institute reach" className="bg-primary text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 text-center">
            {TRUST_STATS.map((stat, idx) => (
              <div
                key={stat.label}
                className={
                  idx > 0
                    ? 'sm:border-l sm:border-white/20 pt-6 sm:pt-0 border-t sm:border-t-0 border-white/20'
                    : ''
                }
              >
                <p className="font-[var(--font-heading)] text-4xl sm:text-5xl font-bold text-highlight tabular-nums leading-none">
                  {stat.value}
                </p>
                <p className="mt-2 text-base sm:text-lg font-semibold text-white">
                  {stat.label}
                </p>
                {stat.note && (
                  <p className="text-sm text-white/80">{stat.note}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2b. ENROLL YOUR CHILD — Illustration beside text on desktop, below on mobile */}
      <section className="py-16 lg:py-20 bg-surface border-b border-rule">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <p className="text-base font-semibold text-highlight-text">Start Learning</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
                Enroll Your Child
              </h2>
              <p className="mt-4 text-base sm:text-lg text-ink-muted leading-relaxed max-w-[52ch]">
                Help your child build confidence in robotics, coding, maths, and design through fun, guided sessions made for school students.
              </p>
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
              <img
                src="/images/home-illustration.svg"
                alt="A friendly robot with books, code and maths symbols"
                width={800}
                height={600}
                className="w-full max-w-[520px] h-auto rounded-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. COURSES — Light canvas, each card softly tinted with its own hue */}
      <section id="courses" className="py-16 lg:py-24 bg-background scroll-mt-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-base font-semibold text-highlight-text">Curriculum</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
                Skill courses built for school students
              </h2>
              <p className="mt-2 text-base text-ink-muted leading-relaxed">
                Explore each track by age group, description, learning outcomes, and hands-on projects.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/courses')}
              className="inline-flex items-center gap-2 min-h-[44px] text-base font-semibold text-ink underline underline-offset-4 hover:text-ink-soft shrink-0 self-start sm:self-end"
            >
              <span>Filter all courses</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {error ? (
            <div className="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error font-semibold">
              {error}
            </div>
          ) : loading ? (
            <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
              Loading courses...
            </div>
          ) : courses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
              {courses.map((course) => (
                <CourseCard
                  key={course.slug}
                  course={course}
                  onViewDetails={(slug) => onNavigate(`/courses/${slug}`)}
                  onEnquire={(slug) => onEnrol(slug)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
              Courses coming soon
            </div>
          )}

          <div className="mt-12 rounded-2xl bg-tint border border-rule p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <Sun className="h-6 w-6 text-ink shrink-0 mt-1" aria-hidden="true" />
              <div>
                <h3 className="text-2xl font-bold text-ink leading-snug">
                  School-holiday Summer Camp
                </h3>
                <p className="mt-1 text-base text-ink-muted">
                  Short 10–12 day workshops combining solar models, robotics, maths games, and design.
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
        </div>
      </section>

      {/* 4. MERGED WHY US & CERTIFICATE SECTION */}
      <section
        id="why-us"
        className="py-16 lg:py-24 bg-surface border-y border-rule scroll-mt-20"
      >
        <span id="certificate" className="sr-only" aria-hidden="true" />
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-x-12 lg:gap-y-6 items-start">
            {/* Heading: 1st on mobile, top-right on desktop */}
            <div className="lg:col-span-6 lg:col-start-7 lg:row-start-1">
              <p className="text-base font-semibold text-highlight-text">
                Guaranteed and Certified
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
                Robotics, Coding, Communication &amp; Creativity all in one place.
              </h2>
            </div>

            {/* Certificate image: 2nd on mobile, left side spanning both rows on desktop */}
            <div className="lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:row-span-2 lg:self-center">
              <div className="rounded-2xl overflow-hidden border border-rule bg-background shadow-soft">
                <AssetSlot
                  src={SITE_INFO.certificateImage}
                  alt={SITE_INFO.certificateImageAlt}
                  label="Course Certificate"
                  aspectClassName="aspect-[828/585]"
                  fit="contain"
                />
              </div>
            </div>

            {/* Numbered points: 3rd on mobile, bottom-right on desktop */}
            <dl className="lg:col-span-6 lg:col-start-7 lg:row-start-2 divide-y divide-rule">
              <div className="py-6 first:pt-2 lg:first:pt-0 flex gap-5">
                <span className="font-[var(--font-heading)] text-2xl font-bold text-highlight-text tabular-nums shrink-0 mt-0.5">
                  01
                </span>
                <div>
                  <dt className="text-xl font-bold text-ink leading-snug">
                    Expert Teachers
                  </dt>
                  <dd className="mt-2 text-base text-ink-muted leading-relaxed">
                    Our educators are carefully selected for their experience, expertise, and passion for teaching. These professionals not only know their subjects inside and out but also have the skills to make learning both enjoyable and accessible.
                  </dd>
                </div>
              </div>

              <div className="py-6 last:pb-0 flex gap-5">
                <span className="font-[var(--font-heading)] text-2xl font-bold text-highlight-text tabular-nums shrink-0 mt-0.5">
                  02
                </span>
                <div>
                  <dt className="text-xl font-bold text-ink leading-snug">
                    Fun &amp; Interactive Classes
                  </dt>
                  <dd className="mt-2 text-base text-ink-muted leading-relaxed">
                    Forget the dull, monotonous lectures! We believe in making learning exciting and engaging. Our classes are designed around hands-on activities, interactive games, and real-world projects that connect theory with practical experience.
                  </dd>
                </div>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* 6. 4-STEP TIMELINE */}
      <section className="py-16 lg:py-24 bg-tint border-y border-rule">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-base font-semibold text-success-dark">How it works</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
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
              {HOW_IT_WORKS_STEPS.map((step) => (
                <li key={step.number} className="relative flex lg:flex-col gap-6 lg:gap-4">
                  <span className="relative z-10 inline-flex items-center justify-center h-12 w-12 rounded-lg bg-primary text-highlight font-[var(--font-heading)] text-lg font-bold tabular-nums shrink-0 shadow-soft">
                    {step.number}
                  </span>
                  <div>
                    <h3 className="text-xl font-bold text-ink leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-base text-ink-muted leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 7. REVIEW SLIDER WITH MANUAL CONTROLS */}
      <section id="reviews" className="py-16 lg:py-24 bg-background scroll-mt-20">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-base font-semibold text-highlight-text">Students Feedback</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
                Hear From Our Students
              </h2>
              <p className="mt-3 text-base sm:text-lg text-ink-muted leading-relaxed">
                Discover what our young learners have to say about their exciting journey with Topper Shiksha — real experiences, real growth, and real fun in every class!
              </p>
            </div>

            <div className="rounded-2xl bg-primary text-white px-6 py-5 shadow-soft shrink-0 md:text-right">
              <p className="font-[var(--font-heading)] text-5xl sm:text-6xl font-bold text-highlight leading-none tabular-nums">
                99%
              </p>
              <p className="mt-2 text-sm sm:text-base font-semibold text-white/95 max-w-[200px]">
                Students complete the course successfully
              </p>
            </div>
          </div>

          {testimonials.length > 1 && (
            <div className="flex items-center justify-end gap-2 mb-4">
              <button
                type="button"
                onClick={handlePrevReview}
                aria-label="Previous review"
                className="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-rule bg-surface text-ink hover:bg-tint active:scale-[0.96] transition-all"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="min-w-[48px] text-center text-sm font-semibold text-ink tabular-nums">
                {safeReviewIndex + 1} / {testimonials.length}
              </span>
              <button
                type="button"
                onClick={handleNextReview}
                aria-label="Next review"
                className="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-rule bg-surface text-ink hover:bg-tint active:scale-[0.96] transition-all"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl bg-surface border border-rule p-8 text-center text-ink-muted">
              Loading approved reviews...
            </div>
          ) : activeReview ? (
            <div
              className="rounded-2xl bg-surface border border-rule p-6 sm:p-8 shadow-soft"
              aria-live="polite"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
                {activeReview.image && (
                  <div className="md:col-span-5 lg:col-span-4 max-w-[280px] mx-auto md:mx-0 w-full">
                    <div className="rounded-2xl overflow-hidden border border-rule bg-tint">
                      <AssetSlot
                        src={activeReview.image}
                        alt={activeReview.imageAlt || activeReview.author}
                        label={activeReview.author}
                        aspectClassName="aspect-[4/5]"
                        fit="contain"
                      />
                    </div>
                  </div>
                )}

                <div className={activeReview.image ? 'md:col-span-7 lg:col-span-8' : 'md:col-span-12'}>
                  <blockquote className="min-h-[120px] sm:min-h-[160px] flex flex-col justify-between">
                    <p className="font-[var(--font-heading)] text-xl sm:text-2xl font-semibold text-ink leading-relaxed">
                      “{activeReview.quote}”
                    </p>
                    <footer className="mt-6 pt-6 border-t border-rule flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <p className="text-base font-bold text-ink">{activeReview.author}</p>
                        <p className="text-base text-ink-muted">
                          {activeReview.role} · {activeReview.course} · {activeReview.city}
                        </p>
                      </div>
                    </footer>
                  </blockquote>
                </div>
              </div>

              {testimonials.length > 1 && (
                <div className="mt-6 flex items-center gap-2" role="tablist" aria-label="Select review">
                  {testimonials.map((review, idx) => {
                    const isCurrent = idx === safeReviewIndex;
                    return (
                      <button
                        key={review.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`Show review ${idx + 1} of ${testimonials.length}`}
                        onClick={() => setReviewIndex(idx)}
                        className={`h-2.5 rounded-lg transition-all duration-150 ${
                          isCurrent ? 'w-8 bg-primary' : 'w-2.5 bg-rule hover:bg-ink-muted'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-surface border border-error/40 p-8 text-center text-error font-semibold">
              {error}
            </div>
          ) : (
            <div className="rounded-2xl bg-surface border border-rule p-8 text-center text-ink-muted">
              Reviews coming soon
            </div>
          )}
        </div>
      </section>

      {/* 8. PHOTO GALLERY WITH LIGHTBOX */}
      <section id="gallery" className="py-16 lg:py-24 bg-tint border-y border-rule scroll-mt-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-base font-semibold text-success-dark">Gallery</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
              Courses and student certificates
            </h2>
            <p className="mt-2 text-base text-ink-muted">
              Tap any item to inspect it larger with keyboard or button controls.
            </p>
          </div>

          {loading ? (
            <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
              Loading gallery...
            </div>
          ) : gallery.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {gallery.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group h-full flex flex-col rounded-2xl overflow-hidden bg-surface border border-rule text-left shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft-hover"
                >
                  <div className="w-full overflow-hidden">
                    <AssetSlot
                      src={item.src}
                      alt={item.alt}
                      label={item.title}
                      aspectClassName="aspect-[5/4]"
                      fit="contain"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-sm font-medium text-ink-muted">{item.category}</p>
                    <p className="mt-1 text-base font-bold text-ink">{item.title}</p>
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

      {/* 8b. LATEST VIDEOS — Tap-to-play YouTube videos from Firestore */}
      <LatestVideosSection videos={videos} loading={loading} error={error} />

      {/* 9. FAQ */}
      <section id="faq" className="py-16 lg:py-24 bg-tint border-y border-rule scroll-mt-20">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <p className="text-base font-semibold text-highlight-text">FAQ</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
              Frequently asked questions
            </h2>
          </div>

          <div className="bg-surface rounded-2xl border border-rule divide-y divide-rule shadow-soft">
            {HOME_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full min-h-[60px] px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-background transition-colors"
                  >
                    <span className="font-[var(--font-heading)] text-lg font-bold text-ink leading-snug">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 text-ink-muted shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-ink' : ''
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

      {/* 10. FINAL ENQUIRY FORM */}
      <section id="enquire" className="py-16 lg:py-24 bg-background border-t border-rule scroll-mt-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-base font-semibold text-success-dark">Get started</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
                Book a quick parent enquiry call
              </h2>
              <p className="mt-4 text-base text-ink-muted leading-relaxed">
                Leave your details and our team will share suitable batch timings, kit details, and fee options for your child’s class.
              </p>

              <div className="mt-8 space-y-4 border-t border-rule pt-6">
                <a
                  href={SITE_INFO.phoneHref}
                  className="flex items-center gap-4 text-ink hover:text-ink-soft min-h-[48px]"
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-surface border border-rule text-ink shrink-0">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm text-ink-muted">Call admissions</p>
                    <p className="text-base font-bold tabular-nums">{SITE_INFO.phoneDisplay}</p>
                  </div>
                </a>

                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 text-ink hover:text-success-dark min-h-[48px]"
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-success-tint text-success-dark shrink-0">
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm text-ink-muted">Prefer WhatsApp?</p>
                    <p className="text-base font-bold">Start a WhatsApp chat</p>
                  </div>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <EnquiryForm />
            </div>
          </div>
        </div>
      </section>

      <LightboxModal
        items={gallery}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={(next) => setLightboxIndex(next)}
      />
    </>
  );
}
