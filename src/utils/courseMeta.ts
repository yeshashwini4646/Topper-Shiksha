/**
 * Derives a human-readable student age group from Indian school class numbers
 * (e.g. [4, 5, 6, 7, 8, 9, 10] -> "Ages 9–15 yrs").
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

