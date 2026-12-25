import { ArrowRight, PackageCheck } from 'lucide-react';
import type { CourseItem } from '../types';
import { CourseVisual } from './CourseVisual';
import {
  getCourseDescription,
  hasTopperShikshaKit,
} from '../utils/courseMeta';

interface GroupedCoursesGridProps {
  courses: CourseItem[];
  onViewDetails: (slug: string) => void;
}

/**
 * Uniform centered course card grid:
 * - 4 cards per row on desktop (lg), 2 on tablet (sm), 1 on mobile
 * - Incomplete last rows are centered without stretching cards
 * - Every card keeps the exact same structure and vertical rhythm
 */
export function GroupedCoursesGrid({
  courses,
  onViewDetails,
}: GroupedCoursesGridProps) {
  if (courses.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap justify-center gap-6 items-stretch">
      {courses.map((course) => {
        const description = getCourseDescription(course);
        const includesKit = hasTopperShikshaKit(course);

        return (
          <article
            key={course.slug}
            className="group w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)] flex flex-col rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-soft-hover"
          >
            <button
              type="button"
              onClick={() => onViewDetails(course.slug)}
              className="block w-full text-left overflow-hidden bg-tint cursor-pointer shrink-0"
              aria-label={`View ${course.title}`}
            >
              <div className="transition-transform duration-300 ease-out group-hover:scale-[1.03]">
                <CourseVisual course={course} className="aspect-[16/10]" />
              </div>
            </button>

            <div className="flex flex-1 flex-col p-4 sm:p-5">
              <h3 className="font-[var(--font-heading)] text-lg font-bold text-primary leading-snug line-clamp-2 min-h-[2.9rem]">
                {course.title}
              </h3>

              <p
                className="mt-1.5 text-sm text-[#1A1A1A] leading-snug font-[var(--font-prose)] line-clamp-2 min-h-[2.5rem]"
                title={description || undefined}
              >
                {description || ''}
              </p>

              <div className="mt-3 min-h-[28px] flex items-center">
                {includesKit ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-highlight/25 text-highlight-text border border-highlight/60 text-xs font-bold whitespace-nowrap">
                    <PackageCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Kit included</span>
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => onViewDetails(course.slug)}
                className="btn-primary w-full min-h-[44px] px-4 text-xs mt-4"
              >
                <span>View course</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
