import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { CLASS_OPTIONS, INTEREST_OPTIONS } from '../data/siteData';
import { usePublicData } from '../contexts/PublicDataContext';
import { CourseCard } from '../components/CourseCard';
import { usePageSeo } from '../utils/seo';

interface CoursesPageProps {
  onNavigate: (path: string) => void;
  onEnrol: (courseSlug: string) => void;
}

export function CoursesPage({ onNavigate, onEnrol }: CoursesPageProps) {
  usePageSeo({
    title: 'All Courses – Topper Shiksha Skill Programs for Students',
    description:
      'Filter skill courses by class and interest: Robotics, STEM, Vedic Maths, Python Coding, Design & Animation, and Web Development.',
  });

  const { courses, loading, error } = usePublicData();
  const [selectedInterest, setSelectedInterest] = useState<string>('All');
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [query, setQuery] = useState<string>('');

  const filteredCourses = useMemo(() => {
    const clsNum = selectedClass ? Number(selectedClass) : null;
    const normalized = query.trim().toLowerCase();
    return courses.filter((course) => {
      const interestOk =
        selectedInterest === 'All' || course.interest === selectedInterest;
      const classOk = !clsNum || course.classes.includes(clsNum);
      const queryOk =
        !normalized ||
        course.title.toLowerCase().includes(normalized) ||
        course.outcomeSummary.toLowerCase().includes(normalized) ||
        course.interest.toLowerCase().includes(normalized);
      return interestOk && classOk && queryOk;
    });
  }, [courses, selectedInterest, selectedClass, query]);

  const hasFilters =
    selectedInterest !== 'All' || Boolean(selectedClass) || Boolean(query.trim());

  const resetFilters = () => {
    setSelectedInterest('All');
    setSelectedClass('');
    setQuery('');
  };

  return (
    <div className="bg-background min-h-[70vh]">
      <section className="bg-tint border-b border-rule py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-base font-semibold text-highlight-text">All Courses</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-bold text-ink leading-tight">
            Find the right skill track
          </h1>
          <p className="mt-4 text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed">
            Compare courses by your child’s class and curiosity. Open any course to inspect the session plan, sample projects, and timings.
          </p>

          <div className="mt-8 rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft">
            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
              <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0">
                <SlidersHorizontal className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
                {['All', ...INTEREST_OPTIONS].map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => setSelectedInterest(interest)}
                    className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-all active:scale-[0.98] ${
                      selectedInterest === interest
                        ? 'bg-primary text-white'
                        : 'bg-tint text-ink hover:bg-rule'
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 lg:ml-auto">
                <label className="sr-only" htmlFor="filter-class">
                  Filter by class
                </label>
                <select
                  id="filter-class"
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="min-h-[44px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium sm:w-44"
                >
                  <option value="">All classes</option>
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls.value} value={String(cls.value)}>
                      {cls.label}
                    </option>
                  ))}
                </select>

                <div className="relative sm:w-52">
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
                    placeholder="Search skill..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-rule bg-background text-ink placeholder:text-ink-muted/75 text-base"
                  />
                </div>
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
                : `Showing ${filteredCourses.length} of ${courses.length} courses`}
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
              {filteredCourses.map((course) => (
                <CourseCard
                  key={course.slug}
                  course={course}
                  onViewDetails={(slug) => onNavigate(`/courses/${slug}`)}
                  onEnquire={(slug) => onEnrol(slug)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-surface border border-rule p-12 text-center shadow-soft">
              <h2 className="text-2xl font-bold text-ink">
                {courses.length === 0 ? 'Courses coming soon' : 'No courses match those filters'}
              </h2>
              <p className="mt-2 text-base text-ink-muted">
                {courses.length === 0
                  ? 'We are updating our course catalogue. Please check back shortly or message us on WhatsApp.'
                  : 'Try picking another class range or clearing your search term.'}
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
