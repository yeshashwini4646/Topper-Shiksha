import type { GalleryItem } from '../types';

const COURSE_GALLERY_IDS = new Set([
  'site-robotics',
  'site-stem',
  'site-vedic-maths',
  'site-python',
  'site-design',
  'site-webdev',
]);

export function isCourseGalleryItem(
  item: Pick<GalleryItem, 'id'>
): boolean {
  const id = (item.id || '').trim().toLowerCase();
  return COURSE_GALLERY_IDS.has(id);
}

export function isShownOnHome(
  item: Pick<GalleryItem, 'id' | 'showOnHome'>
): boolean {
  if (typeof item.showOnHome === 'boolean') {
    return item.showOnHome;
  }
  return !isCourseGalleryItem(item);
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
