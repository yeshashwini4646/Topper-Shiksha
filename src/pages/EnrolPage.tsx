import { ArrowLeft, CalendarCheck, ShieldCheck } from 'lucide-react';
import { EnquiryForm } from '../components/EnquiryForm';
import { usePublicData } from '../contexts/PublicDataContext';
import type { EnquiryType } from '../types';
import { getAgeGroupLabel } from '../utils/courseMeta';
import { usePageSeo } from '../utils/seo';

interface EnrolPageProps {
  preselectedCourseSlug?: string;
  preselectedClass?: string;
  preselectedKitName?: string;
  enquiryType?: EnquiryType;
  onNavigate: (path: string) => void;
}

export function EnrolPage({
  preselectedCourseSlug,
  preselectedClass,
  preselectedKitName,
  enquiryType = 'General',
  onNavigate,
}: EnrolPageProps) {
  const { courses } = usePublicData();
  const course = courses.find((c) => c.slug === preselectedCourseSlug);
  const ageGroup = course ? getAgeGroupLabel(course.classes, course.classRange) : '';
  const isFreeTrial = enquiryType === 'Free trial';
  const kitName = preselectedKitName?.trim() || '';

  usePageSeo({
    title: isFreeTrial
      ? course
        ? `Book a free ${course.title} trial – Topper Shiksha`
        : 'Book a free trial – Topper Shiksha'
      : kitName
      ? `Enquire for ${kitName} – Topper Shiksha`
      : course
      ? `Enquire for ${course.title} – Topper Shiksha`
      : 'Enroll or Enquire – Topper Shiksha',
    description: isFreeTrial
      ? 'Book a free live trial class with Topper Shiksha and pick a preferred slot for your child.'
      : kitName
      ? `Submit an enquiry for ${kitName} from Topper Shiksha.`
      : course
      ? `Submit a course-specific enquiry for ${course.title} (${course.classRange}).`
      : 'Submit an enquiry or enrollment request for Topper Shiksha skill courses.',
  });

  const formHeading = isFreeTrial
    ? course
      ? `Book a free ${course.title} trial`
      : 'Book a free trial class'
    : kitName
    ? `${kitName} enquiry`
    : course
    ? `${course.title} enrollment enquiry`
    : 'Student enrollment enquiry';

  const formSubmitLabel = isFreeTrial
    ? 'Book a free trial'
    : kitName
    ? 'Submit kit enquiry'
    : course
    ? `Submit ${course.title} enquiry`
    : 'Submit enquiry';

  return (
    <div className="bg-tint min-h-[75vh] py-12 sm:py-16">
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate(course ? `/courses/${course.slug}` : kitName ? '/' : '/courses')}
          className="inline-flex items-center gap-2 min-h-[44px] text-base font-semibold text-ink-muted hover:text-ink mb-6"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{course ? `Back to ${course.title}` : kitName ? 'Back to kits' : 'Browse courses'}</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="inline-flex items-center gap-2 text-sm font-bold text-accent-text uppercase tracking-wide">
              {isFreeTrial && <CalendarCheck className="h-4 w-4" aria-hidden="true" />}
              <span>
                {isFreeTrial
                  ? 'Free Trial'
                  : kitName
                  ? 'Robotics Kit Enquiry'
                  : course
                  ? 'Course Enquiry'
                  : 'Enroll & Enquiry'}
              </span>
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              {isFreeTrial
                ? course
                  ? `Book a free ${course.title} trial`
                  : 'Book a free trial'
                : kitName
                ? `Enquire about ${kitName}`
                : course
                ? `Enquire about ${course.title}`
                : 'Reserve your child’s batch enquiry'}
            </h1>
            <p className="mt-3 text-base text-ink-muted leading-relaxed">
              {isFreeTrial
                ? 'Pick a convenient time and try a live interactive class with no payment required.'
                : 'No payment on this form. Our team will share details and availability.'}
            </p>

            {kitName && (
              <div className="mt-6 rounded-2xl bg-surface border border-primary/40 p-6 shadow-soft">
                <p className="text-sm font-bold text-accent-text">Selected robotics kit</p>
                <p className="mt-1 text-xl font-bold text-primary">{kitName}</p>
              </div>
            )}

            {course && (
              <div className="mt-6 rounded-2xl bg-surface border border-rule p-6 shadow-soft">
                <p className="text-sm font-semibold text-success-dark">Selected course</p>
                <p className="mt-1 text-xl font-bold text-ink">{course.title}</p>
                <p className="mt-1 text-sm font-medium text-ink-muted tabular-nums">
                  {course.classRange}
                  {ageGroup ? ` · ${ageGroup}` : ''}
                  {` · ${course.sessionsLabel}`}
                </p>
                {course.outcomeSummary && (
                  <p className="mt-2 text-sm text-ink-muted leading-snug line-clamp-2">
                    {course.outcomeSummary}
                  </p>
                )}
              </div>
            )}

            <div className="mt-6 flex items-start gap-3 text-sm sm:text-base text-ink-muted">
              <ShieldCheck className="h-5 w-5 text-success-dark shrink-0 mt-0.5" aria-hidden="true" />
              <p>Your details are used strictly to schedule your child’s session or enquiry.</p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <EnquiryForm
              key={`${enquiryType}|${preselectedCourseSlug || ''}|${preselectedClass || ''}|${kitName}`}
              preselectedCourseSlug={preselectedCourseSlug}
              preselectedClass={preselectedClass}
              preselectedKitName={kitName || undefined}
              enquiryType={enquiryType}
              heading={formHeading}
              subtext={
                isFreeTrial
                  ? 'Two quick steps to request a free live trial slot.'
                  : kitName
                  ? 'Two quick steps to ask about this kit.'
                  : 'Two quick steps to get matching batch timings.'
              }
              submitLabel={formSubmitLabel}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
