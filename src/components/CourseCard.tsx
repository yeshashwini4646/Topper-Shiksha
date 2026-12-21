import { ArrowRight, Check, MessageCircle } from 'lucide-react';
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
  const descriptionText = course.overview?.trim() || course.outcomeSummary;
  const outcomes =
    course.skillsGained && course.skillsGained.length > 0
      ? course.skillsGained.slice(0, 3)
      : course.outcomeSummary
      ? [course.outcomeSummary]
      : [];

  const whatsappInquiryText = getCourseWhatsAppMessage(course.title);

  return (
    <article
      className={`group h-full flex flex-col rounded-2xl border overflow-hidden shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft-hover ${tintClasses}`}
    >
      <button
        type="button"
        onClick={() => onViewDetails(course.slug)}
        className="block w-full text-left overflow-hidden bg-surface focus-visible:outline-offset-[-2px]"
        aria-label={`View ${course.title} course details`}
      >
        <div className="transition-transform duration-200 group-hover:scale-[1.02]">
          <CourseVisual course={course} className="aspect-[3/2]" />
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

        <h3 className="mt-2 text-2xl font-bold text-ink leading-snug">
          <button
            type="button"
            onClick={() => onViewDetails(course.slug)}
            className="text-left hover:text-ink-soft transition-colors"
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

        {/* Course description */}
        {descriptionText && (
          <p className="mt-3 text-sm sm:text-[15px] text-ink-muted leading-relaxed line-clamp-3">
            {descriptionText}
          </p>
        )}

        {/* Learning outcomes */}
        {outcomes.length > 0 && (
          <div className="mt-4 pt-4 border-t border-ink/10 flex-1">
            <p className="text-xs font-bold text-ink mb-2">Learning outcomes</p>
            <ul className="space-y-1.5">
              {outcomes.map((outcome) => (
                <li
                  key={outcome}
                  className="flex items-start gap-2 text-sm text-ink leading-snug"
                >
                  <Check
                    className="h-4 w-4 text-success-dark shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{outcome}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Course-specific actions */}
        <div className="mt-6 pt-4 border-t border-ink/10 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onEnquire(course.slug)}
            aria-label={`Enquire about ${course.title}`}
            className="btn-primary w-full min-h-[44px] px-4 text-sm sm:text-[15px]"
          >
            <span className="truncate">Enquire for {course.title}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onViewDetails(course.slug)}
              aria-label={`View details for ${course.title}`}
              className="btn-secondary flex-1 min-h-[44px] px-4 text-sm sm:text-[15px]"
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
              className="btn-whatsapp min-h-[44px] min-w-[44px] px-3 shrink-0"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
