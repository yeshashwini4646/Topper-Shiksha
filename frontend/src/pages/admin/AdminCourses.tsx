import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  deleteCourseAdmin,
  deleteLegacyCoursesAdmin,
  hideLegacyCoursesAdmin,
  importDefaultCoursesAdmin,
  saveCourseAdmin,
  toggleCourseHiddenAdmin,
  type CourseInput,
} from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import { INTEREST_OPTIONS } from '../../data/siteData';
import {
  CONTACT_DETAILS_TEXT,
  COURSE_MODE_DISPLAY,
  COURSE_MODE_LABEL,
  COURSE_OVERVIEW_DEFAULT,
  COURSE_SESSION_COUNT,
  COURSE_SESSIONS_LABEL,
  getCourseGradeGroup,
  GRADE_FORMAT_FILTER_OPTIONS,
  isLegacyCourse,
  LEGACY_OVERVIEW_DEFAULT,
} from '../../utils/courseMeta';
import type { CourseItem, InterestCategory, ManagedCourse } from '../../types';

interface AdminCoursesProps {
  courses: ManagedCourse[];
  onChanged: () => Promise<void>;
}

const DEFAULT_CLASSES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function emptyCourse(nextOrder: number): CourseInput {
  return {
    slug: '',
    title: '',
    interest: 'Robotics & Electronics',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    sessionsLabel: COURSE_SESSIONS_LABEL,
    sessionCount: COURSE_SESSION_COUNT,
    durationLabel: '',
    modeLabel: COURSE_MODE_LABEL,
    feeLabel: '',
    feeNote: '',
    outcomeSummary: `${COURSE_SESSIONS_LABEL} · ${COURSE_MODE_DISPLAY}`,
    highlightLine: '',
    overview: COURSE_OVERVIEW_DEFAULT,
    image: '',
    imageAlt: '',
    accentColor: 'ink',
    skillsGained: [],
    sessionPlan: [],
    sampleProjects: [],
    batchTimings: [],
    faqs: [],
    hidden: false,
    sortOrder: nextOrder,
  };
}

export function AdminCourses({ courses, onChanged }: AdminCoursesProps) {
  const [showForm, setShowForm] = useState(false);
  const [isNew, setIsNew] = useState(true);
  const [form, setForm] = useState<CourseInput>(() => emptyCourse(courses.length));
  const [skillsText, setSkillsText] = useState('');
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [confirmDeleteLegacy, setConfirmDeleteLegacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [gradeFilter, setGradeFilter] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filteredCourses = useMemo(
    () =>
      courses.filter(
        (course) => !gradeFilter || getCourseGradeGroup(course) === gradeFilter
      ),
    [courses, gradeFilter]
  );

  const openNew = () => {
    setIsNew(true);
    setForm(emptyCourse(courses.length));
    setSkillsText('');
    setShowForm(true);
    setFeedback(null);
  };

  const openEdit = (course: ManagedCourse) => {
    setIsNew(false);
    setForm({
      slug: course.slug,
      title: course.title,
      interest: course.interest,
      classRange: course.classRange,
      classes: course.classes,
      sessionsLabel: COURSE_SESSIONS_LABEL,
      sessionCount: COURSE_SESSION_COUNT,
      durationLabel: '',
      modeLabel: COURSE_MODE_LABEL,
      feeLabel: '',
      feeNote: '',
      outcomeSummary:
        !course.outcomeSummary?.trim() || course.outcomeSummary.trim() === CONTACT_DETAILS_TEXT
          ? `${COURSE_SESSIONS_LABEL} · ${COURSE_MODE_DISPLAY}`
          : course.outcomeSummary,
      highlightLine: course.highlightLine,
      overview:
        !course.overview?.trim() || course.overview.trim() === LEGACY_OVERVIEW_DEFAULT
          ? COURSE_OVERVIEW_DEFAULT
          : course.overview,
      image: course.image || '',
      imageAlt: course.imageAlt || '',
      accentColor: course.accentColor,
      skillsGained: course.skillsGained,
      sessionPlan: course.sessionPlan,
      sampleProjects: course.sampleProjects,
      batchTimings: course.batchTimings,
      faqs: course.faqs,
      hidden: course.hidden,
      sortOrder: course.sortOrder,
    });
    setSkillsText(course.skillsGained.join('\n'));
    setShowForm(true);
    setFeedback(null);
  };

  const toggleClassNum = (num: number) => {
    setForm((prev) => {
      const exists = prev.classes.includes(num);
      const next = exists
        ? prev.classes.filter((n) => n !== num)
        : [...prev.classes, num].sort((a, b) => a - b);
      return { ...prev, classes: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = form.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');
    if (cleanSlug.length < 2) {
      setFeedback({ type: 'err', text: 'Please enter a valid URL slug (e.g., robotics).' });
      return;
    }
    if (isNew && courses.some((c) => c.slug === cleanSlug)) {
      setFeedback({
        type: 'err',
        text: `A course with slug "${cleanSlug}" already exists. Choose a different URL slug.`,
      });
      return;
    }
    if (form.classes.length === 0) {
      setFeedback({ type: 'err', text: 'Please select at least one class for this course.' });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      await saveCourseAdmin(
        {
          ...form,
          slug: cleanSlug,
          skillsGained: skillsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        },
        isNew
      );
      setShowForm(false);
      await onChanged();
      setFeedback({ type: 'ok', text: isNew ? 'Course added.' : 'Course updated.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleHidden = async (course: ManagedCourse) => {
    setBusy(true);
    setFeedback(null);
    try {
      await toggleCourseHiddenAdmin(course.slug, !course.hidden);
      await onChanged();
      setFeedback({
        type: 'ok',
        text: !course.hidden ? `${course.title} is now hidden.` : `${course.title} is now visible.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (slug: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await deleteCourseAdmin(slug);
      setConfirmDeleteSlug(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'Course deleted.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const legacyCount = courses.filter((c) => isLegacyCourse(c)).length;
  const visibleLegacyCount = courses.filter((c) => isLegacyCourse(c) && !c.hidden).length;

  const handleHideLegacy = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const count = await hideLegacyCoursesAdmin();
      await onChanged();
      setFeedback({
        type: 'ok',
        text:
          count > 0
            ? `Hid ${count} old ${count === 1 ? 'course' : 'courses'} in Firestore without deleting them.`
            : 'All old courses are already hidden.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteLegacy = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const count = await deleteLegacyCoursesAdmin();
      setConfirmDeleteLegacy(false);
      await onChanged();
      setFeedback({
        type: 'ok',
        text:
          count > 0
            ? `Deleted ${count} old ${count === 1 ? 'course' : 'courses'} from Firestore. Enquiries and registrations were not touched.`
            : 'No old courses found in Firestore.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleImportDefaults = async () => {
    setImporting(true);
    setFeedback(null);
    try {
      const { added, updated, skipped, hiddenLegacy } = await importDefaultCoursesAdmin();
      await onChanged();
      const parts: string[] = [];
      if (added > 0) parts.push(`Added ${added} new grade-grouped ${added === 1 ? 'course' : 'courses'}`);
      else parts.push(`All ${skipped} grade-grouped courses are already in Firestore`);
      if (updated > 0) parts.push(`updated ${updated} saved ${updated === 1 ? 'course' : 'courses'} to Sessions: 16 · Mode: Online & Offline`);
      if (hiddenLegacy > 0) parts.push(`hid ${hiddenLegacy} old ${hiddenLegacy === 1 ? 'course' : 'courses'} (not deleted)`);
      setFeedback({
        type: 'ok',
        text: `${parts.join('; ')}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">Manage courses</h2>
          <p className="text-sm text-ink-muted">
            Public pages group courses into Grade 1 &amp; 2, Grade 3–5, and Grade 6–9. Old courses are hidden on public pages and can be deleted safely without affecting enquiries or registrations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {visibleLegacyCount > 0 && (
            <button
              type="button"
              disabled={busy || importing}
              onClick={handleHideLegacy}
              className="btn-secondary min-h-[44px]"
            >
              <EyeOff className="h-4 w-4" aria-hidden="true" />
              <span>Hide old courses ({visibleLegacyCount})</span>
            </button>
          )}
          {legacyCount > 0 &&
            (confirmDeleteLegacy ? (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy || importing}
                  onClick={handleDeleteLegacy}
                  className="min-h-[44px] px-4 rounded-xl bg-error text-white text-sm font-bold disabled:opacity-60"
                >
                  {busy ? 'Deleting...' : `Confirm delete (${legacyCount})`}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDeleteLegacy(false)}
                  className="text-sm font-semibold text-ink-muted px-2"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy || importing}
                onClick={() => setConfirmDeleteLegacy(true)}
                className="min-h-[44px] px-4 rounded-xl border border-error/40 text-error hover:bg-error/5 text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Delete old courses ({legacyCount})</span>
              </button>
            ))}
          <button
            type="button"
            disabled={importing || busy}
            onClick={handleImportDefaults}
            className="btn-secondary min-h-[44px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{importing ? 'Syncing...' : 'Sync Grade 1–9 courses'}</span>
          </button>
          <button type="button" onClick={openNew} className="btn-primary min-h-[44px]">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add course</span>
          </button>
        </div>
      </div>

      {feedback && (
        <p
          role="status"
          className={`flex items-center gap-2 text-sm font-semibold ${
            feedback.type === 'ok' ? 'text-success-dark' : 'text-error'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-tint border border-primary/30 p-6 shadow-soft space-y-4"
        >
          <h3 className="text-xl font-bold text-ink">
            {isNew ? 'Add new course' : `Edit ${form.title}`}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Title</label>
              <input
                required
                minLength={2}
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((p) => ({
                    ...p,
                    title,
                    slug: isNew
                      ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                      : p.slug,
                  }));
                }}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">URL slug</label>
              <input
                required
                disabled={!isNew}
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="e.g., robotics"
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Interest category</label>
              <select
                value={form.interest}
                onChange={(e) =>
                  setForm((p) => ({ ...p, interest: e.target.value as InterestCategory }))
                }
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              >
                {INTEREST_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Class range label</label>
              <input
                required
                value={form.classRange}
                onChange={(e) => setForm((p) => ({ ...p, classRange: e.target.value }))}
                placeholder="Grade 3–5"
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Sessions</label>
              <input
                required
                value={form.sessionsLabel}
                onChange={(e) => setForm((p) => ({ ...p, sessionsLabel: e.target.value }))}
                placeholder={COURSE_SESSIONS_LABEL}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Session count</label>
              <input
                required
                type="number"
                min={1}
                max={200}
                value={form.sessionCount}
                onChange={(e) =>
                  setForm((p) => ({ ...p, sessionCount: Number(e.target.value) || COURSE_SESSION_COUNT }))
                }
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink tabular-nums"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Mode</label>
              <input
                required
                value={form.modeLabel}
                onChange={(e) => setForm((p) => ({ ...p, modeLabel: e.target.value }))}
                placeholder={COURSE_MODE_LABEL}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Badge (optional)</label>
              <input
                value={form.highlightLine}
                onChange={(e) => setForm((p) => ({ ...p, highlightLine: e.target.value }))}
                placeholder="Kit, Lab, Kit + Lab, or Robotics Lab"
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Image URL / path</label>
              <input
                value={form.image}
                onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                placeholder="/images/Robotics.png"
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Accent colour</label>
              <select
                value={form.accentColor}
                onChange={(e) =>
                  setForm((p) => ({ ...p, accentColor: e.target.value as CourseItem['accentColor'] }))
                }
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              >
                <option value="ink">Violet</option>
                <option value="coral">Coral</option>
                <option value="leaf">Teal</option>
                <option value="marigold">Gold</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Sort order</label>
              <input
                type="number"
                min={0}
                value={form.sortOrder}
                onChange={(e) =>
                  setForm((p) => ({ ...p, sortOrder: Number(e.target.value) || 0 }))
                }
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink tabular-nums"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <span className="block text-sm font-semibold text-ink mb-2">Classes included</span>
              <div className="flex flex-wrap gap-2">
                {DEFAULT_CLASSES.map((num) => {
                  const active = form.classes.includes(num);
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => toggleClassNum(num)}
                      className={`min-h-[38px] px-3 rounded-lg text-sm font-semibold border transition-colors ${
                        active
                          ? 'bg-primary text-white border-primary'
                          : 'bg-surface text-ink border-rule'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-sm font-semibold text-ink mb-1">Short outcome summary</label>
              <input
                required
                minLength={2}
                value={form.outcomeSummary}
                onChange={(e) => setForm((p) => ({ ...p, outcomeSummary: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-sm font-semibold text-ink mb-1">Overview</label>
              <textarea
                required
                minLength={2}
                rows={3}
                value={form.overview}
                onChange={(e) => setForm((p) => ({ ...p, overview: e.target.value }))}
                className="w-full p-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-sm font-semibold text-ink mb-1">
                Skills gained (one per line)
              </label>
              <textarea
                rows={3}
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full p-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="inline-flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.hidden}
                  onChange={(e) => setForm((p) => ({ ...p, hidden: e.target.checked }))}
                  className="h-5 w-5 accent-primary"
                />
                <span className="text-sm font-semibold text-ink">
                  Hide this course from public pages
                </span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? 'Saving...' : isNew ? 'Create course' : 'Save changes'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {courses.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
          No courses in Firestore yet. Click “Sync Grade 1–9 courses” to save the new catalog to Firestore, or click “Add course”.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-surface border border-rule px-4 py-3 shadow-soft">
            <div className="flex items-center gap-3">
              <label
                htmlFor="admin-courses-grade-filter"
                className="text-sm font-semibold text-ink whitespace-nowrap"
              >
                Grade / format
              </label>
              <select
                id="admin-courses-grade-filter"
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                className="min-h-[42px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-medium"
              >
                {GRADE_FORMAT_FILTER_OPTIONS.map((option) => (
                  <option key={option.value || 'all'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-sm text-ink-muted tabular-nums">
              Showing {filteredCourses.length} of {courses.length} courses
            </p>
          </div>

          {filteredCourses.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
              No courses match the selected grade filter.
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCourses.map((course) => {
            const legacy = isLegacyCourse(course);
            return (
              <article
                key={course.slug}
                className={`rounded-2xl border p-5 shadow-soft flex flex-col justify-between gap-4 ${
                  course.hidden || legacy
                    ? 'bg-background border-rule opacity-80'
                    : 'bg-surface border-rule'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-ink-muted tabular-nums">
                        {course.classRange}
                      </p>
                      <h3 className="mt-1 text-xl font-bold text-ink">{course.title}</h3>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                          course.hidden || legacy
                            ? 'bg-tint text-ink-muted border-rule'
                            : 'bg-success-tint text-success-dark border-success/40'
                        }`}
                      >
                        {course.hidden ? 'Hidden' : legacy ? 'Hidden on site' : 'Visible'}
                      </span>
                      {legacy && (
                        <span className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">
                          Old course
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-ink-muted tabular-nums">
                    {COURSE_SESSIONS_LABEL} · {COURSE_MODE_DISPLAY}
                  </p>
                  {course.outcomeSummary?.trim() &&
                    course.outcomeSummary.trim() !== CONTACT_DETAILS_TEXT &&
                    course.outcomeSummary.trim() !== `${COURSE_SESSIONS_LABEL} · ${COURSE_MODE_DISPLAY}` && (
                      <p className="mt-1 text-sm text-ink-muted line-clamp-2">
                        {course.outcomeSummary}
                      </p>
                    )}
                </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => openEdit(course)}
                  className="btn-secondary min-h-[40px] px-3 text-sm"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleToggleHidden(course)}
                  className="btn-secondary min-h-[40px] px-3 text-sm"
                >
                  {course.hidden ? (
                    <>
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>Show</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                      <span>Hide</span>
                    </>
                  )}
                </button>
                {confirmDeleteSlug === course.slug ? (
                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(course.slug)}
                      className="min-h-[40px] px-3 rounded-lg bg-error text-white text-sm font-bold"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSlug(null)}
                      className="text-sm text-ink-muted"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Delete ${course.title}`}
                    onClick={() => setConfirmDeleteSlug(course.slug)}
                    className="ml-auto inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              </article>
            );
          })}
          </div>
          )}
        </div>
      )}
    </div>
  );
}
