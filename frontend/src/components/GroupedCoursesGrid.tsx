import { CalendarCheck } from 'lucide-react';
import type { CourseItem } from '../types';
import { CourseVisual } from './CourseVisual';
import { getCourseDescription } from '../utils/courseMeta';

interface GroupedCoursesGridProps {
  courses: CourseItem[];
  onViewDetails: (slug: string) => void;
  onBookTrial?: (course: CourseItem) => void;
}

/**
 * Uniform centered course card grid:
 * - 4 cards per row on desktop (lg), 2 on tablet (sm), 1 on mobile
 * - Incomplete last rows are centered without stretching cards
 * - Equal card heights with bottom-pinned Book Free Trial button
 */
export function GroupedCoursesGrid({
  courses,
  onViewDetails,
  onBookTrial,
}: GroupedCoursesGridProps) {
  if (courses.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap justify-center gap-6 items-stretch">
      {courses.map((course) => {
        const description = getCourseDescription(course);

        return (
          <article
            key={course.slug}
            className="group w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)] flex flex-col rounded-[16px] bg-surface border border-rule overflow-hidden shadow-soft transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-primary/40 hover:shadow-soft-hover"
          >
            <button
              type="button"
              onClick={() => onViewDetails(course.slug)}
              className="relative block w-full text-left overflow-hidden bg-tint cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
              aria-label={`View ${course.title}`}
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
                  onClick={() => onViewDetails(course.slug)}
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
                    onBookTrial ? onBookTrial(course) : onViewDetails(course.slug)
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
  );
}
