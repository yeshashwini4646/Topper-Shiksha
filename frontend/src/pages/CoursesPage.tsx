import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { usePublicData } from '../contexts/PublicDataContext';
import { GroupedCoursesGrid } from '../components/GroupedCoursesGrid';
import { PageBanner } from '../components/PageBanner';
import {
  COURSE_MODE_DISPLAY,
  COURSE_SESSIONS_LABEL,
  getCourseBadges,
  getCourseGradeGroup,
  GRADE_GROUPS,
  type GradeGroupId,
} from '../utils/courseMeta';
import { usePageSeo } from '../utils/seo';
import type { CourseItem } from '../types';

interface CoursesPageProps {
  onNavigate: (path: string) => void;
  onEnrol: (courseSlug: string) => void;
  onBookDemo: (course: CourseItem, defaultGrade?: string) => void;
}

const GRADE_TAB_LABELS: Record<GradeGroupId, string> = {
  'grade-1-2': 'Grades 1-2',
  'grade-3-5': 'Grades 3-5',
  'grade-6-9': 'Grades 6-9',
};

export function CoursesPage({ onNavigate, onBookDemo }: CoursesPageProps) {
  usePageSeo({
    title: 'All Courses – Topper Shiksha Skill Programs for Grades 1–9',
    description:
      'Explore skill courses grouped into Grades 1-2, Grades 3-5, and Grades 6-9, including Robotics, STEM, Chess, Languages, Design & Animation, Python, and more.',
  });

  const { courses, loading, error } = usePublicData();
  const [selectedGradeGroup, setSelectedGradeGroup] = useState<GradeGroupId>('grade-1-2');
  const [query, setQuery] = useState<string>('');

  const gradeCounts = useMemo(() => {
    const counts = new Map<GradeGroupId, number>();
    for (const course of courses) {
      const gid = getCourseGradeGroup(course);
      if (gid) {
        counts.set(gid, (counts.get(gid) || 0) + 1);
      }
    }
    return counts;
  }, [courses]);

  const activeGroupCourses = useMemo(
    () => courses.filter((course) => getCourseGradeGroup(course) === selectedGradeGroup),
    [courses, selectedGradeGroup]
  );

  const filteredCourses = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return activeGroupCourses;
    return activeGroupCourses.filter((course) => {
      const badgeText = getCourseBadges(course).join(' ').toLowerCase();
      return (
        course.title.toLowerCase().includes(normalized) ||
        course.classRange.toLowerCase().includes(normalized) ||
        badgeText.includes(normalized)
      );
    });
  }, [activeGroupCourses, query]);

  const hasFilters = Boolean(query.trim());

  const resetFilters = () => {
    setQuery('');
  };

  const handleTabChange = (groupId: GradeGroupId) => {
    setSelectedGradeGroup(groupId);
  };

  const activeTabLabel = GRADE_TAB_LABELS[selectedGradeGroup];

  return (
    <div className="bg-background min-h-[70vh]">
      <PageBanner title="Classes" breadcrumbLabel="Classes" onNavigate={onNavigate} />

      <section className="bg-background border-b border-rule py-14 sm:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-sm font-bold text-accent-text uppercase tracking-wide">
              All Courses
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              Find the right skill track
            </h2>
            <p className="mt-5 section-intro">
              Explore courses for Grades 1-2, 3-5, and 6-9. {COURSE_SESSIONS_LABEL} · {COURSE_MODE_DISPLAY}.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Choose grade group"
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            {GRADE_GROUPS.map((group) => {
              const isSelected = selectedGradeGroup === group.id;
              const count = gradeCounts.get(group.id) || 0;
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  id={`courses-tab-${group.id}`}
                  aria-selected={isSelected}
                  aria-controls={`courses-panel-${group.id}`}
                  onClick={() => handleTabChange(group.id)}
                  className={`min-h-[48px] px-6 rounded-xl text-sm sm:text-base font-bold whitespace-nowrap transition-all active:scale-[0.98] cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-white shadow-soft'
                      : 'bg-surface border border-rule text-ink hover:border-primary hover:text-primary'
                  }`}
                >
                  <span>{GRADE_TAB_LABELS[group.id]}</span>
                  {!loading && count > 0 && (
                    <span
                      className={`ml-1.5 text-xs tabular-nums ${
                        isSelected ? 'text-white/85' : 'text-ink-muted'
                      }`}
                    >
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6 max-w-4xl mx-auto rounded-2xl bg-surface border border-rule p-4 shadow-soft">
            <div className="relative">
              <Search
                className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label className="sr-only" htmlFor="filter-search">
                Search courses
              </label>
              <input
                id="filter-search"
                type="search"
                placeholder="Search course or Kit/Lab..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-rule bg-background text-ink placeholder:text-ink-muted/75 text-base"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-tint py-14 sm:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-primary">
              {activeTabLabel}
            </h2>
            <div className="flex items-center gap-4">
              <p className="text-sm sm:text-base font-semibold text-ink-muted tabular-nums">
                {loading && courses.length === 0 ? (
                  <span
                    className="inline-block h-4 w-20 rounded bg-tint animate-pulse align-middle"
                    aria-hidden="true"
                  />
                ) : (
                  `${filteredCourses.length} ${
                    filteredCourses.length === 1 ? 'course' : 'courses'
                  }`
                )}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-sm sm:text-base font-semibold text-ink underline underline-offset-4 hover:text-primary min-h-[40px] cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          <div
            role="tabpanel"
            id={`courses-panel-${selectedGradeGroup}`}
            aria-labelledby={`courses-tab-${selectedGradeGroup}`}
          >
            {error ? (
              <div className="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error">
                {error}
              </div>
            ) : loading && courses.length === 0 ? (
              <div className="flex flex-wrap justify-center gap-6" aria-hidden="true">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)] rounded-2xl bg-surface border border-rule overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[16/10] bg-tint" />
                    <div className="p-5 space-y-3">
                      <div className="h-5 w-3/4 rounded bg-tint" />
                      <div className="h-4 w-full rounded bg-tint" />
                      <div className="h-10 w-full rounded-full bg-tint mt-3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredCourses.length > 0 ? (
              <GroupedCoursesGrid
                courses={filteredCourses}
                onViewDetails={(slug) => onNavigate(`/courses/${slug}`)}
                onBookTrial={(course) => onBookDemo(course)}
              />
            ) : (
              <div className="rounded-2xl bg-surface border border-rule p-12 text-center shadow-soft">
                <h3 className="text-2xl font-bold text-ink">
                  {activeGroupCourses.length === 0
                    ? `No courses in ${activeTabLabel} yet`
                    : 'No courses match those filters'}
                </h3>
                <p className="mt-2 text-base text-ink-muted">
                  {activeGroupCourses.length === 0
                    ? 'Please check another grade tab or message us on WhatsApp.'
                    : 'Try clearing your search term.'}
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-6 btn-primary min-h-[48px]"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
