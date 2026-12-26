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

export const GRADE_FORMAT_FILTER_OPTIONS: { value: '' | GradeGroupId; label: string }[] = [
  { value: '', label: 'All grades & formats' },
  ...GRADE_GROUPS.map((group) => ({ value: group.id, label: group.label })),
];

export const CONTACT_DETAILS_TEXT = 'Contact us for details';

export const COURSE_SESSION_COUNT = 16;
export const COURSE_SESSIONS_LABEL = 'Sessions: 16';
export const COURSE_MODE_LABEL = 'Online & Offline';
export const COURSE_MODE_DISPLAY = 'Mode: Online & Offline';
export const COURSE_OVERVIEW_DEFAULT = 'Contact us for syllabus and schedule details.';
export const LEGACY_OVERVIEW_DEFAULT =
  'Contact us for details on syllabus, duration, schedule, and fees.';
export const KIT_PROVIDED_TEXT = 'Kit provided by Topper Shiksha';

const COURSE_DESCRIPTIONS_BY_KEY: Record<string, string> = {
  robotics: 'Build and test simple robots while learning how machines work.',
  stem: 'Explore science, technology, engineering and maths through activities.',
  chess: 'Learn moves and strategy while practising focus and planning.',
  painting: 'Explore colours, brush techniques and creative expression.',
  calligraphy: 'Practise beautiful lettering, control and patience.',
  abacus: 'Build number sense and mental calculation skills.',
  'design & animation': 'Turn ideas into drawings and moving stories.',
  'design and animation': 'Turn ideas into drawings and moving stories.',
  'robotics with ai & coding': 'Program robots and discover the basics of AI.',
  'robotics, ai & coding': 'Program robots and discover the basics of AI.',
  'drones & aeromodelling': 'Learn how things fly by building and testing models.',
  'mandala art': 'Create detailed patterns while practising concentration.',
  'basic tailoring': 'Learn measuring, cutting and simple stitching safely.',
  'spell bee': 'Build vocabulary, spelling accuracy and confident speaking.',
  storytelling: 'Practise creative thinking, voice expression and clear storytelling.',
  drones: 'Explore how drones fly and practise safe basic control.',
  'vedic maths': 'Learn faster mental maths tricks for everyday calculations.',
  french: 'Learn everyday French words, phrases and simple conversation.',
  german: 'Learn everyday German words, phrases and simple conversation.',
  spanish: 'Learn everyday Spanish words, phrases and simple conversation.',
  entrepreneurship: 'Turn simple ideas into plans while learning teamwork and problem solving.',
  'game development using python': 'Build simple interactive games while learning Python coding basics.',
  'cyber security & ethical hacking':
    'Learn online safety, digital defence and responsible ethical hacking basics.',
};

function normalizeCourseTitleKey(title?: string): string {
  return (title || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Exact (gradeGroup, courseTitle) pairs where Topper Shiksha provides a kit.
 * - Grade 1 & 2: Robotics, STEM, Chess, Painting, Calligraphy, Abacus
 * - Grade 3–5:   Robotics, Painting, Chess, Design & Animation, Calligraphy, STEM
 * - Grade 6–9:   Robotics with AI & Coding, Drones & Aeromodelling, Mandala Art, Chess, Basic Tailoring, STEM
 */
const KIT_PROVIDED_TITLES_BY_GROUP: Record<GradeGroupId, Set<string>> = {
  'grade-1-2': new Set([
    'robotics',
    'stem',
    'chess',
    'painting',
    'calligraphy',
    'abacus',
  ]),
  'grade-3-5': new Set([
    'robotics',
    'painting',
    'chess',
    'design & animation',
    'design and animation',
    'calligraphy',
    'stem',
  ]),
  'grade-6-9': new Set([
    'robotics with ai & coding',
    'robotics, ai & coding',
    'drones & aeromodelling',
    'mandala art',
    'chess',
    'basic tailoring',
    'stem',
  ]),
};

export function getCourseDescription(
  course?: Pick<CourseItem, 'title' | 'outcomeSummary' | 'overview'> | null
): string {
  if (!course) return '';
  const summary = (course.outcomeSummary || '').trim();
  const isLegacySummary =
    !summary ||
    summary === CONTACT_DETAILS_TEXT ||
    summary === `${COURSE_SESSIONS_LABEL} · ${COURSE_MODE_DISPLAY}`;
  if (!isLegacySummary) return summary;

  const key = normalizeCourseTitleKey(course.title);
  if (COURSE_DESCRIPTIONS_BY_KEY[key]) {
    return COURSE_DESCRIPTIONS_BY_KEY[key];
  }

  const overview = (course.overview || '').trim();
  if (
    overview &&
    overview !== LEGACY_OVERVIEW_DEFAULT &&
    overview !== COURSE_OVERVIEW_DEFAULT
  ) {
    return overview;
  }
  return '';
}

export function hasTopperShikshaKit(
  course?: Pick<CourseItem, 'title' | 'gradeGroupId' | 'classRange' | 'classes'> | null
): boolean {
  if (!course) return false;
  const groupId = getCourseGradeGroup(course);
  if (!groupId) return false;
  const key = normalizeCourseTitleKey(course.title);
  return KIT_PROVIDED_TITLES_BY_GROUP[groupId].has(key);
}

/**
 * Returns the ordered list of grade-group labels (e.g. ["Grade 1 & 2", "Grade 3–5"])
 * where this course title receives a kit from Topper Shiksha.
 */
export function getKitGradesForCourseTitle(title?: string): string[] {
  const key = normalizeCourseTitleKey(title);
  if (!key) return [];
  return GRADE_GROUPS.filter((g) => KIT_PROVIDED_TITLES_BY_GROUP[g.id].has(key)).map(
    (g) => g.label
  );
}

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
    course.outcomeSummary === `${COURSE_SESSIONS_LABEL} · ${COURSE_MODE_DISPLAY}` ||
    course.overview === LEGACY_OVERVIEW_DEFAULT
  );
}

export function normalizeCourseFormat<
  T extends Pick<
    CourseItem,
    | 'title'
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
  const description = getCourseDescription(course);
  const cleanOutcome = description || `${COURSE_SESSIONS_LABEL} · ${COURSE_MODE_DISPLAY}`;
  const cleanOverview =
    !course.overview?.trim() ||
    course.overview.trim() === LEGACY_OVERVIEW_DEFAULT ||
    course.overview.trim() === COURSE_OVERVIEW_DEFAULT
      ? description || COURSE_OVERVIEW_DEFAULT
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
