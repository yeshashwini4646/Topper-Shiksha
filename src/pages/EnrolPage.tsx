import { ArrowLeft, Check, ShieldCheck } from 'lucide-react';
import { EnquiryForm } from '../components/EnquiryForm';
import { usePublicData } from '../contexts/PublicDataContext';
import { getAgeGroupLabel } from '../utils/courseMeta';
import { usePageSeo } from '../utils/seo';

interface EnrolPageProps {
  preselectedCourseSlug?: string;
  preselectedClass?: string;
  onNavigate: (path: string) => void;
}

export function EnrolPage({
  preselectedCourseSlug,
  preselectedClass,
  onNavigate,
}: EnrolPageProps) {
  const { courses } = usePublicData();
  const course = courses.find((c) => c.slug === preselectedCourseSlug);
  const ageGroup = course ? getAgeGroupLabel(course.classes, course.classRange) : '';

  usePageSeo({
    title: course
      ? `Enquire for ${course.title} – Topper Shiksha`
      : 'Enroll or Enquire – Topper Shiksha',
    description: course
      ? `Submit a course-specific enquiry for ${course.title} (${course.classRange}). Receive upcoming batch timings, kit details, and fees.`
      : 'Submit an enquiry or enrollment request for Topper Shiksha skill courses. Receive upcoming batch timings and fee details from our counsellors.',
  });

  return (
    <div className="bg-tint min-h-[75vh] py-12 sm:py-16">
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate(course ? `/courses/${course.slug}` : '/courses')}
          className="inline-flex items-center gap-2 min-h-[44px] text-base font-semibold text-ink-muted hover:text-ink mb-6"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{course ? `Back to ${course.title}` : 'Browse courses'}</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-base font-semibold text-highlight-text">
              {course ? 'Course Enquiry' : 'Enroll & Enquiry'}
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
              {course
                ? `Enquire about ${course.title}`
                : 'Reserve your child’s batch enquiry'}
            </h1>
            <p className="mt-4 text-base text-ink-muted leading-relaxed">
              No payment is collected on this form. Share your details so our academic team can confirm seat availability, kit options, and exact fees.
            </p>

            {course && (
              <div className="mt-6 rounded-2xl bg-surface border border-rule p-6 shadow-soft">
                <p className="text-sm font-semibold text-success-dark">Selected course</p>
                <p className="mt-1 text-xl font-bold text-ink">{course.title}</p>
                <p className="mt-1 text-sm font-medium text-ink-muted tabular-nums">
                  {course.classRange}
                  {ageGroup ? ` · ${ageGroup}` : ''}
                  {` · ${course.sessionsLabel}`}
                </p>
                {course.overview && (
                  <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                    {course.overview}
                  </p>
                )}
                {course.skillsGained && course.skillsGained.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-rule">
                    <p className="text-xs font-bold text-ink mb-2">Key learning outcomes</p>
                    <ul className="space-y-1.5">
                      {course.skillsGained.slice(0, 3).map((skill) => (
                        <li key={skill} className="flex items-start gap-2 text-sm text-ink leading-snug">
                          <Check className="h-4 w-4 text-success-dark shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{skill}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex items-start gap-4 text-base text-ink-muted">
              <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-1" aria-hidden="true" />
              <p>
                Your phone number is used strictly to answer your batch enquiry. You can also message us directly on WhatsApp.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <EnquiryForm
              preselectedCourseSlug={preselectedCourseSlug}
              preselectedClass={preselectedClass}
              heading={course ? `${course.title} enrollment enquiry` : 'Student enrollment enquiry'}
              submitLabel={course ? `Submit ${course.title} enquiry` : 'Submit enquiry'}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
