import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarCheck,
  ChevronDown,
  Layers,
  MessageCircle,
  MonitorSmartphone,
  PackageCheck,
} from 'lucide-react';
import { buildWhatsAppUrl, HOME_FAQS } from '../data/siteData';
import { CourseItem } from '../types';
import { CourseVisual } from '../components/CourseVisual';
import {
  CONTACT_DETAILS_TEXT,
  COURSE_MODE_DISPLAY,
  COURSE_SESSIONS_LABEL,
  getAgeGroupLabel,
  getBadgeClassName,
  getCourseBadges,
  getCourseDescription,
  getKitGradesForCourseTitle,
  hasTopperShikshaKit,
  KIT_PROVIDED_TEXT,
} from '../utils/courseMeta';
import { getCourseWhatsAppMessage } from '../utils/whatsapp';
import { usePageSeo } from '../utils/seo';

interface CourseDetailPageProps {
  course: CourseItem;
  selectedClass?: string;
  onNavigate: (path: string) => void;
  onEnrol: (courseSlug: string, childClass?: string) => void;
  onBookDemo: (course: CourseItem, defaultGrade?: string) => void;
}

const ACCENT_HERO_TINT: Record<CourseItem['accentColor'], string> = {
  marigold: 'bg-course-vedic border-course-vedic-border',
  leaf: 'bg-course-stem border-course-stem-border',
  coral: 'bg-course-design border-course-design-border',
  ink: 'bg-tint border-rule',
};

export function CourseDetailPage({
  course,
  selectedClass,
  onNavigate,
  onEnrol,
  onBookDemo,
}: CourseDetailPageProps) {
  const badges = getCourseBadges(course);
  const ageGroup = getAgeGroupLabel(course.classes, course.classRange);
  const heroTint = ACCENT_HERO_TINT[course.accentColor] || 'bg-tint border-rule';
  const descriptionText = getCourseDescription(course);
  const includesKit = hasTopperShikshaKit(course);
  const kitGrades = getKitGradesForCourseTitle(course.title);
  const activeGrade =
    selectedClass && course.classes.includes(Number(selectedClass))
      ? selectedClass
      : undefined;

  usePageSeo({
    title: `${course.title} (${course.classRange}) – Topper Shiksha`,
    description: `${descriptionText || course.title} For ${course.classRange}. ${COURSE_SESSIONS_LABEL}. ${COURSE_MODE_DISPLAY}.`,
  });

  const combinedFaqs = [...course.faqs, HOME_FAQS[4]];
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const hasProjects = course.sampleProjects.length > 0;
  const hasTimings = course.batchTimings.length > 0;

  return (
    <div className="bg-background pb-20 md:pb-0">
      <section className={`border-b py-12 sm:py-16 ${heroTint}`}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate('/courses')}
            className="inline-flex items-center gap-2 min-h-[44px] text-base font-semibold text-ink-muted hover:text-ink mb-6"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to all courses</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-semibold text-success-dark tabular-nums">
                  {course.classRange}
                  {ageGroup ? ` · ${ageGroup}` : ''}
                </p>
                {badges.map((badge) => (
                  <span
                    key={badge}
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-bold uppercase tracking-wide ${getBadgeClassName(badge)}`}
                  >
                    {badge}
                  </span>
                ))}
              </div>
              <h1 className="mt-2 text-4xl sm:text-5xl font-bold text-primary leading-tight">
                {course.title}
              </h1>
              {descriptionText && (
                <p className="mt-4 body-copy max-w-[56ch]">
                  {descriptionText}
                </p>
              )}

              {/* Kit eligibility information */}
              {kitGrades.length > 0 && (
                <div className="mt-6 rounded-xl bg-surface/90 border border-rule p-4 max-w-[520px] shadow-soft">
                  {includesKit ? (
                    <p className="inline-flex items-center gap-2 text-sm sm:text-base font-bold text-accent-text">
                      <PackageCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>{KIT_PROVIDED_TEXT}</span>
                    </p>
                  ) : (
                    <p className="text-sm font-bold text-ink">
                      No kit included for {course.classRange}
                    </p>
                  )}
                  <p className="mt-1 text-xs sm:text-sm text-ink-muted">
                    Kit grades for {course.title}: <strong className="text-ink">{kitGrades.join(', ')}</strong>
                  </p>
                </div>
              )}

              <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 border-t border-ink/10 pt-6">
                <div className="flex items-center gap-2.5">
                  <Layers className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
                  <dt className="sr-only">Sessions</dt>
                  <dd className="text-base font-bold text-ink tabular-nums">
                    {COURSE_SESSIONS_LABEL}
                  </dd>
                </div>
                <div className="flex items-center gap-2.5">
                  <MonitorSmartphone className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
                  <dt className="sr-only">Mode</dt>
                  <dd className="text-base font-bold text-ink">
                    {COURSE_MODE_DISPLAY}
                  </dd>
                </div>
              </dl>

              <div className="mt-8 flex flex-wrap gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => onEnrol(course.slug, activeGrade)}
                  className="btn-primary min-h-[48px]"
                >
                  <span>Enquire</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onBookDemo(course, activeGrade)}
                  className="btn-secondary min-h-[48px]"
                >
                  <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Book a Demo Session</span>
                </button>
                <a
                  href={buildWhatsAppUrl(getCourseWhatsAppMessage(course.title))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-whatsapp min-h-[48px]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-rule bg-surface shadow-soft">
                <CourseVisual course={course} className="aspect-[3/2]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-8 space-y-12">
            {hasProjects && (
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-ink">
                  Sample student projects
                </h2>
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {course.sampleProjects.map((project) => (
                    <div
                      key={project.title}
                      className="p-6 rounded-2xl bg-tint border border-rule"
                    >
                      <h3 className="text-xl font-bold text-ink">
                        {project.title}
                      </h3>
                      <p className="mt-2 body-copy">
                        {project.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink">
                Course questions
              </h2>
              <div className="mt-6 rounded-2xl bg-surface border border-rule divide-y divide-rule shadow-soft">
                {combinedFaqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={faq.question}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full min-h-[60px] px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-background"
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
                        <p className="px-6 pb-6 body-copy">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="rounded-2xl bg-surface border border-rule p-6 shadow-soft">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-success-dark tabular-nums">
                  {course.classRange}
                  {ageGroup ? ` · ${ageGroup}` : ''}
                </p>
                {badges.map((badge) => (
                  <span
                    key={badge}
                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide ${getBadgeClassName(badge)}`}
                  >
                    {badge}
                  </span>
                ))}
              </div>
              <p className="mt-1 font-[var(--font-heading)] text-2xl font-bold text-ink leading-tight">
                {course.title}
              </p>
              <p className="mt-1 text-sm font-medium text-ink-muted tabular-nums">
                {COURSE_SESSIONS_LABEL} · {COURSE_MODE_DISPLAY}
              </p>

              {includesKit && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-accent-text">
                  <PackageCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{KIT_PROVIDED_TEXT}</span>
                </p>
              )}

              {kitGrades.length > 0 && (
                <p className="mt-1.5 text-xs text-ink-muted">
                  Kit grades: <span className="font-semibold text-ink">{kitGrades.join(', ')}</span>
                </p>
              )}

              <div className="mt-6 pt-6 border-t border-rule">
                <h3 className="text-lg font-bold text-ink flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-success-dark" aria-hidden="true" />
                  <span>Batch timings</span>
                </h3>
                {hasTimings ? (
                  <ul className="mt-4 space-y-4">
                    {course.batchTimings.map((batch) => (
                      <li key={batch.label} className="text-base">
                        <p className="font-bold text-ink">{batch.label}</p>
                        <p className="text-ink-muted">{batch.schedule}</p>
                        <p className="text-sm text-success-dark font-semibold">{batch.mode}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-base text-ink-muted">
                    {CONTACT_DETAILS_TEXT}
                  </p>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => onEnrol(course.slug, activeGrade)}
                  className="w-full btn-primary min-h-[48px]"
                >
                  <span>Enquire</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onBookDemo(course, activeGrade)}
                  className="w-full btn-secondary min-h-[48px]"
                >
                  <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Book a Demo Session</span>
                </button>
                <a
                  href={buildWhatsAppUrl(getCourseWhatsAppMessage(course.title))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full btn-whatsapp min-h-[48px]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Ask on WhatsApp</span>
                </a>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
