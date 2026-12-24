import { ArrowRight, BookOpen, CalendarCheck, Compass, Cpu, Layers } from 'lucide-react';
import type { CourseItem } from '../types';
import {
  COURSE_MODE_DISPLAY,
  COURSE_SESSIONS_LABEL,
  getBadgeClassName,
  getCourseBadges,
  getCourseGradeGroup,
  GRADE_GROUPS,
  type GradeGroupId,
  isSchoolPartnershipCourse,
} from '../utils/courseMeta';

interface GroupedCoursesGridProps {
  courses: CourseItem[];
  onViewDetails: (slug: string) => void;
  onBookDemo?: (course: CourseItem, defaultGrade?: string) => void;
}

interface GradeCardDefinition {
  id: GradeGroupId;
  title: string;
  subtitle: string;
  icon: typeof BookOpen;
  labelClass: string;
  iconBoxClass: string;
  hoverGradientClass: string;
  cardBorderClass: string;
}

const GRADE_CARD_DEFS: GradeCardDefinition[] = [
  {
    id: 'grade-1-2',
    title: 'Grade 1 & 2',
    subtitle: 'Ages 6–7 yrs',
    icon: BookOpen,
    labelClass: 'text-highlight-text bg-course-vedic border-course-vedic-border',
    iconBoxClass: 'bg-course-vedic border-course-vedic-border text-highlight-text',
    hoverGradientClass:
      'hover:bg-gradient-to-r hover:from-[#1D5FD1] hover:to-[#0E7C72] active:bg-gradient-to-r active:from-[#1D5FD1] active:to-[#0E7C72] focus-visible:bg-gradient-to-r focus-visible:from-[#1D5FD1] focus-visible:to-[#0E7C72]',
    cardBorderClass: 'border-course-vedic-border',
  },
  {
    id: 'grade-3-5',
    title: 'Grade 3–5',
    subtitle: 'Ages 8–10 yrs',
    icon: Compass,
    labelClass: 'text-accent-text bg-accent-tint border-accent-border',
    iconBoxClass: 'bg-accent-tint border-accent-border text-accent-text',
    hoverGradientClass:
      'hover:bg-gradient-to-r hover:from-[#0E7C72] hover:to-[#1D5FD1] active:bg-gradient-to-r active:from-[#0E7C72] active:to-[#1D5FD1] focus-visible:bg-gradient-to-r focus-visible:from-[#0E7C72] focus-visible:to-[#1D5FD1]',
    cardBorderClass: 'border-course-robotics-border',
  },
  {
    id: 'grade-6-9',
    title: 'Grade 6–9',
    subtitle: 'Ages 11–14 yrs',
    icon: Cpu,
    labelClass: 'text-primary bg-primary-tint border-primary/25',
    iconBoxClass: 'bg-primary-tint border-primary/25 text-primary',
    hoverGradientClass:
      'hover:bg-gradient-to-r hover:from-[#174DB0] hover:to-[#1D5FD1] active:bg-gradient-to-r active:from-[#174DB0] active:to-[#1D5FD1] focus-visible:bg-gradient-to-r focus-visible:from-[#174DB0] focus-visible:to-[#1D5FD1]',
    cardBorderClass: 'border-course-stem-border',
  },
];

export function GroupedCoursesGrid({
  courses,
  onViewDetails,
  onBookDemo,
}: GroupedCoursesGridProps) {
  const grouped = new Map<GradeGroupId, CourseItem[]>([
    ['grade-1-2', []],
    ['grade-3-5', []],
    ['grade-6-9', []],
  ]);
  const otherCourses: CourseItem[] = [];

  for (const course of courses) {
    if (isSchoolPartnershipCourse(course)) {
      otherCourses.push(course);
      continue;
    }
    const groupId = getCourseGradeGroup(course);
    if (groupId && grouped.has(groupId)) {
      grouped.get(groupId)?.push(course);
    } else {
      otherCourses.push(course);
    }
  }

  const visibleGroups = GRADE_CARD_DEFS.map((def) => ({
    ...def,
    courses: grouped.get(def.id) || [],
  })).filter((group) => group.courses.length > 0);

  if (visibleGroups.length === 0 && otherCourses.length === 0) {
    return null;
  }

  const gridColsClass =
    visibleGroups.length === 1
      ? 'grid-cols-1 max-w-xl'
      : visibleGroups.length === 2
      ? 'grid-cols-1 lg:grid-cols-2'
      : 'grid-cols-1 lg:grid-cols-3';

  return (
    <div className="space-y-6 lg:space-y-8">
      {visibleGroups.length > 0 && (
        <div className={`grid ${gridColsClass} gap-6 lg:gap-8 items-stretch`}>
          {visibleGroups.map((group) => {
            const Icon = group.icon;
            return (
              <article
                key={group.id}
                className={`h-full flex flex-col rounded-2xl bg-surface border ${group.cardBorderClass} p-5 sm:p-6 shadow-soft`}
              >
                <div className="flex items-start gap-3.5 mb-5">
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border shrink-0 ${group.iconBoxClass}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-bold uppercase tracking-wider ${group.labelClass}`}
                      >
                        {group.subtitle}
                      </span>
                      <span className="text-xs font-semibold text-ink-muted tabular-nums">
                        {group.courses.length} {group.courses.length === 1 ? 'course' : 'courses'}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-[var(--font-heading)] text-2xl sm:text-[26px] font-bold text-primary leading-tight">
                      {group.title}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 flex-1">
                  {group.courses.map((course) => {
                    const badges = getCourseBadges(course);
                    const groupMeta = GRADE_GROUPS.find((g) => g.id === group.id);
                    return (
                      <div
                        key={course.slug}
                        className="rounded-xl bg-tint/70 border border-rule p-3 flex flex-col gap-2.5 transition-colors hover:border-primary/40"
                      >
                        <button
                          type="button"
                          onClick={() => onViewDetails(course.slug)}
                          className={`group w-full text-left rounded-lg px-2 py-1.5 flex items-center justify-between gap-2.5 cursor-pointer transition-all duration-200 hover:text-white active:text-white focus-visible:text-white motion-reduce:transition-none ${group.hoverGradientClass}`}
                        >
                          <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-[var(--font-heading)] text-sm sm:text-[15px] font-bold text-ink group-hover:text-white group-active:text-white group-focus-visible:text-white leading-snug">
                              {course.title}
                            </span>
                            {badges.map((badge) => (
                              <span
                                key={badge}
                                className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide whitespace-nowrap shrink-0 transition-colors group-hover:bg-white/20 group-hover:text-white group-hover:border-white/35 ${getBadgeClassName(badge)}`}
                              >
                                {badge}
                              </span>
                            ))}
                          </div>
                          <span
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 border border-rule text-primary shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:bg-white/20 group-hover:border-white/30 group-hover:text-white group-active:bg-white/20 group-active:border-white/30 group-active:text-white group-focus-visible:bg-white/20 group-focus-visible:border-white/30 group-focus-visible:text-white motion-reduce:group-hover:translate-x-0"
                            aria-hidden="true"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </button>

                        <p className="px-2 text-xs font-medium text-ink-muted tabular-nums">
                          <span>{COURSE_SESSIONS_LABEL}</span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>{COURSE_MODE_DISPLAY}</span>
                        </p>

                        {onBookDemo && (
                          <button
                            type="button"
                            onClick={() => onBookDemo(course, groupMeta?.defaultClass)}
                            className="btn-primary w-full min-h-[38px] px-3 text-[11px] sm:text-xs"
                          >
                            <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Book a Demo Session</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {otherCourses.length > 0 && (
        <article className="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft">
          <div className="flex items-start gap-3.5 mb-5">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border shrink-0 bg-tint border-rule text-primary">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-bold uppercase tracking-wider text-primary bg-tint border-rule">
                Programs
              </span>
              <h3 className="mt-1.5 font-[var(--font-heading)] text-2xl sm:text-[26px] font-bold text-primary leading-tight">
                Other Programs
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {otherCourses.map((course) => {
              const badges = getCourseBadges(course);
              return (
                <div
                  key={course.slug}
                  className="rounded-xl bg-tint/70 border border-rule p-3 flex flex-col gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onViewDetails(course.slug)}
                    className="group w-full text-left rounded-lg px-2 py-1.5 flex items-center justify-between gap-2.5 cursor-pointer transition-all duration-200 hover:bg-gradient-to-r hover:from-[#1D5FD1] hover:to-[#0E7C72] hover:text-white"
                  >
                    <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-[var(--font-heading)] text-sm sm:text-[15px] font-bold text-ink group-hover:text-white leading-snug">
                        {course.title}
                      </span>
                      {badges.map((badge) => (
                        <span
                          key={badge}
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide whitespace-nowrap shrink-0 group-hover:bg-white/20 group-hover:text-white group-hover:border-white/35 ${getBadgeClassName(badge)}`}
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                    <span
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 border border-rule text-primary shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:bg-white/20 group-hover:border-white/30 group-hover:text-white"
                      aria-hidden="true"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>

                  <p className="px-2 text-xs font-medium text-ink-muted tabular-nums">
                    <span>{COURSE_SESSIONS_LABEL}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>{COURSE_MODE_DISPLAY}</span>
                  </p>

                  {onBookDemo && (
                    <button
                      type="button"
                      onClick={() => onBookDemo(course)}
                      className="btn-primary w-full min-h-[38px] px-3 text-[11px] sm:text-xs"
                    >
                      <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Book a Demo Session</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </article>
      )}
    </div>
  );
}
