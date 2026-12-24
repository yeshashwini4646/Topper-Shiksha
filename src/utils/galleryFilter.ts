import type { GalleryItem } from '../types';

const COURSE_GALLERY_IDS = new Set([
  'site-robotics',
  'site-stem',
  'site-vedic-maths',
  'site-python',
  'site-design',
  'site-webdev',
]);

const COURSE_GALLERY_TITLES = new Set([
  'robotics',
  'robotics course',
  'stem',
  'stem course',
  'vedic maths',
  'vedic maths course',
  'python',
  'python coding',
  'python coding course',
  'design & animation',
  'design & animation course',
  'design and animation',
  'design and animation course',
  'web development',
  'web development course',
]);

export function isCourseGalleryItem(
  item: Pick<GalleryItem, 'id' | 'title' | 'category'>
): boolean {
  const category = (item.category || '').trim().toLowerCase();
  if (category === 'course' || category === 'courses') {
    return true;
  }

  const id = (item.id || '').trim().toLowerCase();
  if (COURSE_GALLERY_IDS.has(id)) {
    return true;
  }

  const title = (item.title || '').trim().toLowerCase();
  return COURSE_GALLERY_TITLES.has(title);
}

export function isAwardGalleryItem(
  item: Pick<GalleryItem, 'category'>
): boolean {
  const category = (item.category || '').trim().toLowerCase();
  return category === 'award' || category === 'awards';
}

export function isStudentCertificatePhoto(
  item: Pick<GalleryItem, 'src'>
): boolean {
  let decoded = (item.src || '').trim().toLowerCase();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // keep raw lowercase src
  }
  return /\/images\/student feedback [1-4]\.png$/.test(decoded);
}
