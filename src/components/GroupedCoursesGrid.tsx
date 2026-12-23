import { ArrowRight, Bot, Calculator, Code2, Layers } from 'lucide-react';
import type { CourseItem } from '../types';
import { isSchoolPartnershipCourse } from '../utils/courseMeta';

interface GroupedCoursesGridProps {
  courses: CourseItem[];
  onViewDetails: (slug: string) => void;
}

type FamilyId = 'robotics-stem' | 'coding-design' | 'maths' | 'other';

interface FamilyDefinition {
  id: FamilyId;
  title: string;
  icon: typeof Bot;
  labelClass: string;
  iconBoxClass: string;
  hoverGradientClass: string;
  cardBorderClass: string;
}

const FAMILY_DEFS: FamilyDefinition[] = [
  {
    id: 'robotics-stem',
    title: 'Robotics & STEM',
    icon: Bot,
    labelClass: 'text-accent-text bg-accent-tint border-accent-border',
    iconBoxClass: 'bg-accent-tint border-accent-border text-accent-text',
    hoverGradientClass:
      'hover:bg-gradient-to-r hover:from-[#1D5FD1] hover:to-[#0E7C72] active:bg-gradient-to-r active:from-[#1D5FD1] active:to-[#0E7C72] focus-visible:bg-gradient-to-r focus-visible:from-[#1D5FD1] focus-visible:to-[#0E7C72]',
    cardBorderClass: 'border-course-robotics-border',
  },
  {
    id: 'coding-design',
    title: 'Coding & Design',
    icon: Code2,
    labelClass: 'text-primary bg-primary-tint border-primary/25',
    iconBoxClass: 'bg-primary-tint border-primary/25 text-primary',
    hoverGradientClass:
      'hover:bg-gradient-to-r hover:from-[#174DB0] hover:to-[#1D5FD1] active:bg-gradient-to-r active:from-[#174DB0] active:to-[#1D5FD1] focus-visible:bg-gradient-to-r focus-visible:from-[#174DB0] focus-visible:to-[#1D5FD1]',
    cardBorderClass: 'border-course-stem-border',
  },
  {
    id: 'maths',
    title: 'Maths',
    icon: Calculator,
    labelClass: 'text-highlight-text bg-course-vedic border-course-vedic-border',
    iconBoxClass: 'bg-course-vedic border-course-vedic-border text-highlight-text',
    hoverGradientClass:
      'hover:bg-gradient-to-r hover:from-[#0E7C72] hover:to-[#1D5FD1] active:bg-gradient-to-r active:from-[#0E7C72] active:to-[#1D5FD1] focus-visible:bg-gradient-to-r focus-visible:from-[#0E7C72] focus-visible:to-[#1D5FD1]',
    cardBorderClass: 'border-course-vedic-border',
  },
  {
    id: 'other',
    title: 'Other Programs',
    icon: Layers,
    labelClass: 'text-primary bg-tint border-rule',
    iconBoxClass: 'bg-tint border-rule text-primary',
    hoverGradientClass:
      'hover:bg-gradient-to-r hover:from-[#1D5FD1] hover:to-[#0E7C72] active:bg-gradient-to-r active:from-[#1D5FD1] active:to-[#0E7C72] focus-visible:bg-gradient-to-r focus-visible:from-[#1D5FD1] focus-visible:to-[#0E7C72]',
    cardBorderClass: 'border-rule',
  },
];

function classifyCourse(course: CourseItem): FamilyId {
  if (isSchoolPartnershipCourse(course)) {
    return 'other';
  }
  const slug = (course.slug || '').toLowerCase();
  const title = (course.title || '').toLowerCase();
  const text = `${slug} ${title}`;

  if (text.includes('vedic') || text.includes('math')) {
    return 'maths';
  }
  if (
    text.includes('python') ||
    text.includes('coding') ||
    text.includes('web') ||
    text.includes('design') ||
    text.includes('animation') ||
    course.interest === 'Coding & Web' ||
    course.interest === 'Design & Creativity'
  ) {
    return 'coding-design';
  }
  if (
    text.includes('robot') ||
    text.includes('stem') ||
    course.interest === 'Robotics & Electronics' ||
    course.interest === 'Science & Maths'
  ) {
    return 'robotics-stem';
  }
  return 'other';
}

function getCourseSubline(course: CourseItem): string {
  const classRange = (course.classRange || '').trim();
  const topics =
    (course.highlightLine || '').trim() ||
    (course.sessionsLabel || '').trim() ||
    '';

  if (classRange && topics) {
    return `${classRange} · ${topics}`;
  }
  return classRange || topics;
}

export function GroupedCoursesGrid({ courses, onViewDetails }: GroupedCoursesGridProps) {
  const grouped = new Map<FamilyId, CourseItem[]>([
    ['robotics-stem', []],
    ['coding-design', []],
    ['maths', []],
    ['other', []],
  ]);

  for (const course of courses) {
    const family = classifyCourse(course);
    grouped.get(family)?.push(course);
  }

  const visibleGroups = FAMILY_DEFS.map((def) => ({
    ...def,
    courses: grouped.get(def.id) || [],
  })).filter((group) => group.courses.length > 0);

  if (visibleGroups.length === 0) {
    return null;
  }

  const primaryGroups = visibleGroups.filter((g) => g.id !== 'other');
  const otherGroup = visibleGroups.find((g) => g.id === 'other') || null;

  const gridColsClass =
    primaryGroups.length === 1
      ? 'grid-cols-1 max-w-xl'
      : primaryGroups.length === 2
      ? 'grid-cols-1 lg:grid-cols-2'
      : 'grid-cols-1 lg:grid-cols-3';

  return (
    <div className="space-y-6 lg:space-y-8">
      {primaryGroups.length > 0 && (
        <div className={`grid ${gridColsClass} gap-6 lg:gap-8 items-stretch`}>
          {primaryGroups.map((group) => {
            const Icon = group.icon;
            return (
              <article
                key={group.id}
                className={`h-full flex flex-col rounded-2xl bg-surface border ${group.cardBorderClass} p-6 sm:p-7 shadow-soft`}
              >
                <div className="flex items-start gap-4 mb-6">
                  <span
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border shrink-0 ${group.iconBoxClass}`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-bold uppercase tracking-wider ${group.labelClass}`}
                    >
                      Program Family
                    </span>
                    <h3 className="mt-2 font-[var(--font-heading)] text-2xl sm:text-[26px] font-bold text-primary leading-tight">
                      {group.title}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-col gap-3 flex-1">
                  {group.courses.map((course) => {
                    const subline = getCourseSubline(course);
                    return (
                      <button
                        key={course.slug}
                        type="button"
                        onClick={() => onViewDetails(course.slug)}
                        className={`group w-full text-left rounded-xl bg-tint/70 border border-rule px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 cursor-pointer transition-all duration-200 hover:border-transparent hover:text-white hover:shadow-soft-hover active:border-transparent active:text-white active:scale-[0.99] focus-visible:border-transparent focus-visible:text-white motion-reduce:transition-none motion-reduce:active:scale-100 ${group.hoverGradientClass}`}
                      >
                        <div className="min-w-0">
                          <p className="font-[var(--font-heading)] text-base sm:text-lg font-bold text-ink group-hover:text-white group-active:text-white group-focus-visible:text-white leading-snug">
                            {course.title}
                          </p>
                          {subline && (
                            <p className="mt-0.5 text-xs sm:text-sm text-ink-muted group-hover:text-white/90 group-active:text-white/90 group-focus-visible:text-white/90 leading-snug line-clamp-1">
                              {subline}
                            </p>
                          )}
                        </div>
                        <span
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 border border-rule text-primary shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:bg-white/20 group-hover:border-white/30 group-hover:text-white group-active:bg-white/20 group-active:border-white/30 group-active:text-white group-focus-visible:bg-white/20 group-focus-visible:border-white/30 group-focus-visible:text-white motion-reduce:group-hover:translate-x-0"
                          aria-hidden="true"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {otherGroup && (
        <article
          className={`rounded-2xl bg-surface border ${otherGroup.cardBorderClass} p-6 sm:p-7 shadow-soft`}
        >
          <div className="flex items-start gap-4 mb-6">
            <span
              className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border shrink-0 ${otherGroup.iconBoxClass}`}
            >
              <Layers className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-bold uppercase tracking-wider ${otherGroup.labelClass}`}
              >
                Program Family
              </span>
              <h3 className="mt-2 font-[var(--font-heading)] text-2xl sm:text-[26px] font-bold text-primary leading-tight">
                {otherGroup.title}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {otherGroup.courses.map((course) => {
              const subline = getCourseSubline(course);
              return (
                <button
                  key={course.slug}
                  type="button"
                  onClick={() => onViewDetails(course.slug)}
                  className={`group w-full text-left rounded-xl bg-tint/70 border border-rule px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 cursor-pointer transition-all duration-200 hover:border-transparent hover:text-white hover:shadow-soft-hover active:border-transparent active:text-white active:scale-[0.99] focus-visible:border-transparent focus-visible:text-white motion-reduce:transition-none motion-reduce:active:scale-100 ${otherGroup.hoverGradientClass}`}
                >
                  <div className="min-w-0">
                    <p className="font-[var(--font-heading)] text-base sm:text-lg font-bold text-ink group-hover:text-white group-active:text-white group-focus-visible:text-white leading-snug">
                      {course.title}
                    </p>
                    {subline && (
                      <p className="mt-0.5 text-xs sm:text-sm text-ink-muted group-hover:text-white/90 group-active:text-white/90 group-focus-visible:text-white/90 leading-snug line-clamp-1">
                        {subline}
                      </p>
                    )}
                  </div>
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 border border-rule text-primary shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:bg-white/20 group-hover:border-white/30 group-hover:text-white group-active:bg-white/20 group-active:border-white/30 group-active:text-white group-focus-visible:bg-white/20 group-focus-visible:border-white/30 group-focus-visible:text-white motion-reduce:group-hover:translate-x-0"
                    aria-hidden="true"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </button>
              );
            })}
          </div>
        </article>
      )}
    </div>
  );
}
