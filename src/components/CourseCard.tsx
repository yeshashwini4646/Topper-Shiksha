import { ArrowRight, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { CourseItem } from '../types';
import { getAgeGroupLabel } from '../utils/courseMeta';
import { getCourseWhatsAppMessage } from '../utils/whatsapp';
import { CourseVisual } from './CourseVisual';

interface CourseCardProps {
  course: CourseItem;
  onViewDetails: (slug: string) => void;
  onEnquire: (slug: string) => void;
}

const COURSE_TINT_CLASSES: Record<string, string> = {
  robotics: 'bg-course-robotics border-course-robotics-border',
  stem: 'bg-course-stem border-course-stem-border',
  'vedic-maths': 'bg-course-vedic border-course-vedic-border',
  'python-coding': 'bg-course-python border-course-python-border',
  'design-animation': 'bg-course-design border-course-design-border',
  'web-development': 'bg-course-web border-course-web-border',
};

export function CourseCard({ course, onViewDetails, onEnquire }: CourseCardProps) {
  const tintClasses = COURSE_TINT_CLASSES[course.slug] || 'bg-surface border-rule';
  const ageGroup = getAgeGroupLabel(course.classes, course.classRange);
  const descriptionText = course.outcomeSummary?.trim() || course.overview?.trim() || '';

  const whatsappInquiryText = getCourseWhatsAppMessage(course.title);

  return (
    <article
      className={`group h-full flex flex-col rounded-2xl border overflow-hidden shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/50 hover:shadow-soft-hover motion-reduce:hover:translate-y-0 ${tintClasses}`}
    >
      <button
        type="button"
        onClick={() => onViewDetails(course.slug)}
        className="block w-full text-left overflow-hidden bg-surface focus-visible:outline-offset-[-2px]"
        aria-label={`View ${course.title} course details`}
      >
        <div className="transition-transform duration-300 ease-out group-hover:scale-[1.06] motion-reduce:group-hover:scale-100">
          <CourseVisual course={course} className="aspect-[4/3]" />
        </div>
      </button>

      <div className="flex flex-1 flex-col p-6">
        {/* Clean unboxed metadata: class range, age group & session count */}
        <p className="text-sm font-semibold text-ink-muted tabular-nums leading-snug">
          <span>{course.classRange}</span>
          {ageGroup && (
            <>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span className="text-ink">{ageGroup}</span>
            </>
          )}
        </p>

        <h3 className="mt-2 text-2xl font-bold text-primary leading-snug">
          <button
            type="button"
            onClick={() => onViewDetails(course.slug)}
            className="text-left hover:text-primary-hover transition-colors cursor-pointer"
          >
            {course.title}
          </button>
        </h3>

        <p className="mt-1 text-xs font-medium text-ink-muted tabular-nums">
          <span>{course.sessionsLabel}</span>
          {course.modeLabel && (
            <>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{course.modeLabel}</span>
            </>
          )}
        </p>

        {/* Short 2-line course description */}
        {descriptionText && (
          <p className="mt-3 text-sm sm:text-[15px] text-ink-muted leading-relaxed line-clamp-2 flex-1">
            {descriptionText}
          </p>
        )}

        {/* Course-specific actions */}
        <div className="mt-6 pt-4 border-t border-ink/10 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onEnquire(course.slug)}
            aria-label={`Enquire about ${course.title}`}
            className="btn-primary w-full min-h-[44px] px-4 text-xs sm:text-[13px]"
          >
            <span className="truncate">Enquire for {course.title}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onViewDetails(course.slug)}
              aria-label={`View details for ${course.title}`}
              className="btn-secondary flex-1 min-h-[44px] px-3.5 text-xs sm:text-[13px]"
            >
              <span>View Details</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <a
              href={buildWhatsAppUrl(whatsappInquiryText)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Ask about ${course.title} on WhatsApp (opens in a new tab)`}
              title={`WhatsApp enquiry for ${course.title}`}
              className="btn-whatsapp h-[44px] w-[44px] min-h-[44px] min-w-[44px] p-0 shrink-0"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
