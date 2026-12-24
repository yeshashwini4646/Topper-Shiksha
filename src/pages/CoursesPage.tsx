import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { CLASS_OPTIONS } from '../data/siteData';
import { usePublicData } from '../contexts/PublicDataContext';
import { GroupedCoursesGrid } from '../components/GroupedCoursesGrid';
import {
  COURSE_MODE_DISPLAY,
  COURSE_SESSIONS_LABEL,
  getCourseBadges,
  getCourseGradeGroup,
  GRADE_GROUPS,
} from '../utils/courseMeta';
import { usePageSeo } from '../utils/seo';
import type { CourseItem, InterestCategory } from '../types';

interface CoursesPageProps {
  onNavigate: (path: string) => void;
  onEnrol: (courseSlug: string) => void;
  onBookDemo: (course: CourseItem, defaultGrade?: string) => void;
}

const CATEGORY_FILTER_OPTIONS: { value: InterestCategory; label: string }[] = [
  { value: 'Robotics & Electronics', label: 'Robotics & Drones' },
  { value: 'Science & Maths', label: 'STEM, Maths & Strategy' },
  { value: 'Coding & Web', label: 'Python & Cyber Security' },
  { value: 'Design & Creativity', label: 'Arts, Languages & Design' },
];

const GRADE_TAB_LABELS: Record<string, string> = {
  'grade-1-2': 'Grades 1–2',
  'grade-3-5': 'Grades 3–5',
  'grade-6-9': 'Grades 6–9',
};

export function CoursesPage({ onNavigate, onBookDemo }: CoursesPageProps) {
  usePageSeo({
    title: 'All Courses – Topper Shiksha Skill Programs for Grades 1–9',
    description:
      'Explore skill courses grouped into Grade 1 & 2, Grade 3–5, and Grade 6–9, including Robotics, STEM, Chess, Languages, Design & Animation, Python, and more.',
  });

  const { courses, loading, error } = usePublicData();
  const [selectedGradeGroup, setSelectedGradeGroup] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [query, setQuery] = useState<string>('');

  const gradeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const course of courses) {
      const gid = getCourseGradeGroup(course);
      if (gid) {
        counts.set(gid, (counts.get(gid) || 0) + 1);
      }
    }
    return counts;
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const clsNum = selectedClass ? Number(selectedClass) : null;
    const normalized = query.trim().toLowerCase();
    return courses.filter((course) => {
      const groupOk =
        selectedGradeGroup === 'all' || getCourseGradeGroup(course) === selectedGradeGroup;
      const categoryOk = !selectedCategory || course.interest === selectedCategory;
      const classOk = !clsNum || course.classes.includes(clsNum);
      const badgeText = getCourseBadges(course).join(' ').toLowerCase();
      const queryOk =
        !normalized ||
        course.title.toLowerCase().includes(normalized) ||
        course.classRange.toLowerCase().includes(normalized) ||
        badgeText.includes(normalized);
      return groupOk && categoryOk && classOk && queryOk;
    });
  }, [courses, selectedGradeGroup, selectedCategory, selectedClass, query]);

  const hasFilters =
    selectedGradeGroup !== 'all' ||
    Boolean(selectedCategory) ||
    Boolean(selectedClass) ||
    Boolean(query.trim());

  const resetFilters = () => {
    setSelectedGradeGroup('all');
    setSelectedCategory('');
    setSelectedClass('');
    setQuery('');
  };

  return (
    <div className="bg-background min-h-[70vh]">
      <section className="bg-tint border-b border-rule py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-bold text-accent-text uppercase tracking-wide">All Courses</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-bold text-primary leading-tight">
            Find the right skill track
          </h1>
          <p className="mt-4 text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed">
            Explore courses for Grades 1–2, 3–5, and 6–9. {COURSE_SESSIONS_LABEL} · {COURSE_MODE_DISPLAY}.
          </p>

          <div className="mt-8 rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-ink-muted shrink-0 mr-1" aria-hidden="true" />
              {[
                { id: 'all', label: 'All Grades', count: courses.length },
                ...GRADE_GROUPS.map((g) => ({
                  id: g.id,
                  label: GRADE_TAB_LABELS[g.id] || g.label,
                  count: gradeCounts.get(g.id) || 0,
                })),
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedGradeGroup(tab.id)}
                  className={`min-h-[44px] px-3.5 sm:px-4 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 transition-all active:scale-[0.98] cursor-pointer ${
                    selectedGradeGroup === tab.id
                      ? 'bg-primary text-white shadow-soft'
                      : 'bg-tint border border-rule text-ink hover:border-primary hover:text-primary'
                  }`}
                >
                  <span>{tab.label}</span>
                  {!loading && tab.count > 0 && (
                    <span
                      className={`ml-1.5 text-xs tabular-nums ${
                        selectedGradeGroup === tab.id ? 'text-white/85' : 'text-ink-muted'
                      }`}
                    >
                      ({tab.count})
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="sr-only" htmlFor="filter-category">
                  Filter by category
                </label>
                <select
                  id="filter-category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full min-h-[44px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium"
                >
                  <option value="">All categories</option>
                  {CATEGORY_FILTER_OPTIONS.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="sr-only" htmlFor="filter-class">
                  Filter by grade
                </label>
                <select
                  id="filter-class"
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full min-h-[44px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium"
                >
                  <option value="">All grades (1–9)</option>
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls.value} value={String(cls.value)}>
                      {cls.label}
                    </option>
                  ))}
                </select>
              </div>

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
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-8">
            <p className="text-base font-semibold text-ink-muted tabular-nums">
              {loading
                ? 'Loading courses...'
                : `Showing ${filteredCourses.length} of ${courses.length} ${
                    courses.length === 1 ? 'course' : 'courses'
                  }`}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-base font-semibold text-ink underline underline-offset-4 hover:text-ink-soft min-h-[44px]"
              >
                Reset filters
              </button>
            )}
          </div>

          {error ? (
            <div className="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error">
              {error}
            </div>
          ) : loading ? (
            <div className="rounded-2xl bg-surface border border-rule p-12 text-center text-ink-muted">
              Loading skill courses...
            </div>
          ) : filteredCourses.length > 0 ? (
            <GroupedCoursesGrid
              courses={filteredCourses}
              onViewDetails={(slug) => onNavigate(`/courses/${slug}`)}
              onBookDemo={onBookDemo}
            />
          ) : (
            <div className="rounded-2xl bg-surface border border-rule p-12 text-center shadow-soft">
              <h2 className="text-2xl font-bold text-ink">
                {courses.length === 0 ? 'Courses coming soon' : 'No courses match those filters'}
              </h2>
              <p className="mt-2 text-base text-ink-muted">
                {courses.length === 0
                  ? 'We are updating our course catalogue. Please check back shortly or message us on WhatsApp.'
                  : 'Try picking another grade group, category, or clearing your search term.'}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-6 btn-primary min-h-[48px]"
                >
                  Show all courses
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
