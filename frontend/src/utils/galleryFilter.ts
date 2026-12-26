import type { GalleryItem, ManagedGalleryItem } from '../types';

const COURSE_GALLERY_IDS = new Set([
  'site-robotics',
  'site-stem',
  'site-vedic-maths',
  'site-python',
  'site-design',
  'site-webdev',
]);

export const DEFAULT_CERTIFICATE_ITEMS: ManagedGalleryItem[] = [1, 2, 3, 4].map((num) => ({
  id: `award-certificate-${num}`,
  title: `Student Certificate Presentation ${num}`,
  caption: 'Student receiving a Topper Shiksha course completion certificate.',
  category: 'Certificates',
  type: 'photo',
  src: `/images/student%20feedback%20${num}.png`,
  alt: `Student receiving Topper Shiksha completion certificate ${num}`,
  showOnHome: true,
  order: -10 + num,
  createdAtMs: 0,
  updatedAtMs: 0,
}));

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

export function isCertificateTabItem(
  item: Pick<GalleryItem, 'category'>
): boolean {
  const category = (item.category || '').trim().toLowerCase();
  return category === 'certificates' || category === 'certificate';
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

function normalizeImageSrc(src: string): string {
  const lower = (src || '').trim().toLowerCase();
  try {
    return decodeURIComponent(lower);
  } catch {
    return lower;
  }
}

export interface EvenGallerySelection<T> {
  all: T[];
  visible: T[];
  heldBack: T | null;
}

/**
 * Ensures an even number of displayed photos without deleting any item.
 * When the total is odd, holds back the oldest photo (earliest createdAtMs,
 * falling back to lowest order for legacy/built-in items without timestamps).
 */
export function selectEvenGalleryItems<
  T extends { id: string; order?: number; createdAtMs?: number }
>(items: T[]): EvenGallerySelection<T> {
  if (items.length % 2 === 0) {
    return { all: items, visible: items, heldBack: null };
  }

  let oldestIndex = 0;
  for (let i = 1; i < items.length; i++) {
    const candidate = items[i];
    const current = items[oldestIndex];
    const cTime = candidate.createdAtMs ?? 0;
    const oTime = current.createdAtMs ?? 0;

    if (cTime > 0 && oTime > 0) {
      if (cTime < oTime) oldestIndex = i;
    } else if (cTime === 0 && oTime > 0) {
      oldestIndex = i;
    } else if (cTime === 0 && oTime === 0) {
      const cOrder = candidate.order ?? 0;
      const oOrder = current.order ?? 0;
      if (cOrder < oOrder) oldestIndex = i;
    }
  }

  const heldBack = items[oldestIndex];
  const visible = items.filter((_, idx) => idx !== oldestIndex);
  return { all: items, visible, heldBack };
}

export function buildGalleryTabCollections(gallery: ManagedGalleryItem[]): {
  certificates: EvenGallerySelection<ManagedGalleryItem>;
  moments: EvenGallerySelection<ManagedGalleryItem>;
} {
  const momentsAll = gallery.filter(
    (item) =>
      isShownOnHome(item) &&
      !isCertificateTabItem(item) &&
      !isStudentCertificatePhoto(item)
  );

  const seen = new Set<string>(
    DEFAULT_CERTIFICATE_ITEMS.map((item) => normalizeImageSrc(item.src))
  );
  const adminCertificates = gallery.filter((item) => {
    if (!isCertificateTabItem(item) || !isShownOnHome(item)) return false;
    const key = normalizeImageSrc(item.src);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const certificatesAll = [...DEFAULT_CERTIFICATE_ITEMS, ...adminCertificates];

  return {
    certificates: selectEvenGalleryItems(certificatesAll),
    moments: selectEvenGalleryItems(momentsAll),
  };
}
