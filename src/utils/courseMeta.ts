import type { CourseItem } from '../types';

export type GradeGroupId = 'grade-1-2' | 'grade-3-5' | 'grade-6-9';

export interface GradeGroupDefinition {
  id: GradeGroupId;
  label: string;
  classes: number[];
  defaultClass: string;
}

export const GRADE_GROUPS: GradeGroupDefinition[] = [
  { id: 'grade-1-2', label: 'Grade 1 & 2', classes: [1, 2], defaultClass: '1' },
  { id: 'grade-3-5', label: 'Grade 3–5', classes: [3, 4, 5], defaultClass: '3' },
  { id: 'grade-6-9', label: 'Grade 6–9', classes: [6, 7, 8, 9], defaultClass: '6' },
];

export const CONTACT_DETAILS_TEXT = 'Contact us for details';

export const COURSE_SESSION_COUNT = 16;
export const COURSE_SESSIONS_LABEL = 'Sessions: 16';
export const COURSE_MODE_LABEL = 'Online & Offline';
export const COURSE_MODE_DISPLAY = 'Mode: Online & Offline';
export const COURSE_OVERVIEW_DEFAULT = 'Contact us for syllabus and schedule details.';
export const LEGACY_OVERVIEW_DEFAULT =
  'Contact us for details on syllabus, duration, schedule, and fees.';

export function hasLegacyCourseFormat(course: {
  sessionsLabel?: string;
  sessionCount?: number;
  durationLabel?: string;
  modeLabel?: string;
  feeLabel?: string;
  feeNote?: string;
  outcomeSummary?: string;
  overview?: string;
}): boolean {
  return (
    course.sessionsLabel !== COURSE_SESSIONS_LABEL ||
    Number(course.sessionCount) !== COURSE_SESSION_COUNT ||
    (course.durationLabel || '') !== '' ||
    course.modeLabel !== COURSE_MODE_LABEL ||
    (course.feeLabel || '') !== '' ||
    (course.feeNote || '') !== '' ||
    course.outcomeSummary === CONTACT_DETAILS_TEXT ||
    course.overview === LEGACY_OVERVIEW_DEFAULT
  );
}

export function normalizeCourseFormat<
  T extends Pick<
    CourseItem,
    | 'sessionsLabel'
    | 'sessionCount'
    | 'durationLabel'
    | 'modeLabel'
    | 'feeLabel'
    | 'feeNote'
    | 'outcomeSummary'
    | 'overview'
  >,
>(course: T): T {
  const cleanOutcome =
    !course.outcomeSummary?.trim() || course.outcomeSummary.trim() === CONTACT_DETAILS_TEXT
      ? `${COURSE_SESSIONS_LABEL} · ${COURSE_MODE_DISPLAY}`
      : course.outcomeSummary;
  const cleanOverview =
    !course.overview?.trim() || course.overview.trim() === LEGACY_OVERVIEW_DEFAULT
      ? COURSE_OVERVIEW_DEFAULT
      : course.overview;
  return {
    ...course,
    sessionsLabel: COURSE_SESSIONS_LABEL,
    sessionCount: COURSE_SESSION_COUNT,
    durationLabel: '',
    modeLabel: COURSE_MODE_LABEL,
    feeLabel: '',
    feeNote: '',
    outcomeSummary: cleanOutcome,
    overview: cleanOverview,
  };
}

/**
 * Legacy starter course slugs that must stay hidden on public pages
 * without deleting their Firestore documents.
 */
export const LEGACY_COURSE_SLUGS = new Set<string>([
  'robotics',
  'stem',
  'vedic-maths',
  'python-coding',
  'design-animation',
  'web-development',
]);

export function isLegacyCourse(
  course?: { slug?: string } | null
): boolean {
  if (!course?.slug) return false;
  return LEGACY_COURSE_SLUGS.has(course.slug.trim().toLowerCase());
}

/**
 * Maps a course to one of the three public grade cards:
 * Grade 1 & 2, Grade 3–5, or Grade 6–9.
 */
export function getCourseGradeGroup(
  course?: Pick<CourseItem, 'gradeGroupId' | 'classRange' | 'classes'> | null
): GradeGroupId | null {
  if (!course) return null;
  if (
    course.gradeGroupId === 'grade-1-2' ||
    course.gradeGroupId === 'grade-3-5' ||
    course.gradeGroupId === 'grade-6-9'
  ) {
    return course.gradeGroupId;
  }

  const range = (course.classRange || '').toLowerCase();
  if (/1\s*[–\-&]\s*2/.test(range)) return 'grade-1-2';
  if (/3\s*[–\-&]\s*5/.test(range)) return 'grade-3-5';
  if (/6\s*[–\-&]\s*9/.test(range)) return 'grade-6-9';

  const valid = (course.classes || []).filter((n) => Number.isFinite(n) && n >= 1 && n <= 12);
  if (valid.length > 0) {
    const min = Math.min(...valid);
    if (min <= 2) return 'grade-1-2';
    if (min <= 5) return 'grade-3-5';
    return 'grade-6-9';
  }
  return null;
}

export function getGradeGroupLabel(groupId: GradeGroupId | null): string {
  const found = GRADE_GROUPS.find((g) => g.id === groupId);
  return found ? found.label : '';
}

const KNOWN_BADGES = ['Kit + Lab', 'Robotics Lab', 'Kit', 'Lab'] as const;

/**
 * Parses Kit/Lab badges either from explicit course.badges or from highlightLine
 * (so courses saved/imported via Firestore retain their badges with no schema change).
 */
export function getCourseBadges(
  course?: Pick<CourseItem, 'badges' | 'highlightLine'> | null
): string[] {
  if (!course) return [];
  if (Array.isArray(course.badges) && course.badges.length > 0) {
    return course.badges.map((b) => b.trim()).filter(Boolean);
  }
  const hl = (course.highlightLine || '').trim();
  if (!hl) return [];
  for (const known of KNOWN_BADGES) {
    if (hl.toLowerCase() === known.toLowerCase()) {
      return [known];
    }
  }
  return [];
}

/**
 * Formats a course title with optional inline badge suffix for plain-text dropdowns.
 */
export function formatCourseTitleWithBadge(
  course: Pick<CourseItem, 'title' | 'badges' | 'highlightLine'>
): string {
  const badges = getCourseBadges(course);
  if (badges.length === 0) return course.title;
  return `${course.title} (${badges.join(', ')})`;
}

/**
 * Returns subtle Tailwind badge classes aligned with the existing brand palette.
 */
export function getBadgeClassName(badge: string): string {
  const norm = badge.trim().toLowerCase();
  if (norm === 'kit + lab') {
    return 'bg-primary-tint text-primary border-primary/30';
  }
  if (norm === 'robotics lab' || norm === 'lab') {
    return 'bg-accent-tint text-accent-text border-accent-border';
  }
  return 'bg-highlight/25 text-highlight-text border-highlight/60';
}

/**
 * Derives a human-readable student age group from Indian school grade numbers
 * (e.g. [1, 2] -> "Ages 6–7 yrs").
 */
export function getAgeGroupLabel(classes: number[], classRange?: string): string {
  const validClasses = classes.filter((n) => Number.isFinite(n) && n >= 1 && n <= 12);

  let minClass: number | null = null;
  let maxClass: number | null = null;

  if (validClasses.length > 0) {
    minClass = Math.min(...validClasses);
    maxClass = Math.max(...validClasses);
  } else if (classRange) {
    const matches = classRange.match(/\d{1,2}/g);
    if (matches && matches.length > 0) {
      const nums = matches.map(Number).filter((n) => n >= 1 && n <= 12);
      if (nums.length > 0) {
        minClass = Math.min(...nums);
        maxClass = Math.max(...nums);
      }
    }
  }

  if (minClass === null || maxClass === null) {
    return '';
  }

  const minAge = minClass + 5;
  const maxAge = maxClass === 12 ? 18 : maxClass + 5;

  if (minAge === maxAge) {
    return `Age ${minAge} yrs`;
  }
  return `Ages ${minAge}–${maxAge} yrs`;
}

/**
 * Identifies the "Partner With Us – School – Complete skill programs" card
 * so clicking it routes to the dedicated /school-registration page.
 */
export function isSchoolPartnershipCourse(
  course?: {
    slug?: string;
    title?: string;
    classRange?: string;
    sessionsLabel?: string;
    modeLabel?: string;
  } | null
): boolean {
  if (!course) return false;
  const slug = (course.slug || '').toLowerCase();
  const title = (course.title || '').toLowerCase();
  const meta = `${course.classRange || ''} ${course.sessionsLabel || ''} ${course.modeLabel || ''}`.toLowerCase();
  if (
    slug.includes('partner-with-us') ||
    slug.includes('school-partnership') ||
    slug.includes('school-registration')
  ) {
    return true;
  }
  if (title.includes('partner with us')) {
    return true;
  }
  if (title.includes('partner') && (meta.includes('school') || meta.includes('complete skill'))) {
    return true;
  }
  return false;
}
