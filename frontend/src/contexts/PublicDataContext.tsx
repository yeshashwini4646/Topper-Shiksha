import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { COURSES as CATALOG_COURSES } from '../data/siteData';
import {
  fetchPublicCourses,
  fetchPublicGallery,
  fetchPublicKits,
  fetchPublicReviewVideos,
  fetchPublicTestimonials,
  fetchPublicVideos,
} from '../lib/db';
import { formatReadableError, isQuotaExceededError } from '../lib/firebase';
import { isLegacyCourse, normalizeCourseFormat } from '../utils/courseMeta';
import type {
  ManagedCourse,
  ManagedGalleryItem,
  ManagedKitItem,
  ManagedReviewVideo,
  ManagedTestimonial,
  ManagedVideo,
} from '../types';

const PUBLIC_CACHE_KEY = 'ts_public_data_cache_v1';

interface CachedPublicData {
  courses: ManagedCourse[];
  gallery: ManagedGalleryItem[];
  testimonials: ManagedTestimonial[];
  reviewVideos: ManagedReviewVideo[];
  videos: ManagedVideo[];
  kits: ManagedKitItem[];
}

function readPublicCache(): CachedPublicData | null {
  try {
    const raw = window.sessionStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedPublicData>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      courses: Array.isArray(parsed.courses) ? parsed.courses : [],
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery : [],
      testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : [],
      reviewVideos: Array.isArray(parsed.reviewVideos) ? parsed.reviewVideos : [],
      videos: Array.isArray(parsed.videos) ? parsed.videos : [],
      kits: Array.isArray(parsed.kits) ? parsed.kits : [],
    };
  } catch {
    return null;
  }
}

function writePublicCache(data: CachedPublicData): void {
  try {
    window.sessionStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function mergePublicCourses(firestoreCourses: ManagedCourse[]): ManagedCourse[] {
  // Never show legacy starter courses from Firestore on public pages (do not delete them).
  const activeFirestore = firestoreCourses.filter((course) => !isLegacyCourse(course));
  const bySlug = new Map<string, ManagedCourse>();
  for (const course of activeFirestore) {
    bySlug.set(course.slug, course);
  }

  const now = Date.now();
  const merged: ManagedCourse[] = CATALOG_COURSES.map((course, idx) => {
    const existing = bySlug.get(course.slug);
    if (existing) {
      bySlug.delete(course.slug);
      return normalizeCourseFormat({
        ...existing,
        image: existing.image || course.image,
        imageAlt: existing.imageAlt || course.imageAlt,
        badges: existing.badges && existing.badges.length > 0 ? existing.badges : course.badges,
        gradeGroupId: existing.gradeGroupId || course.gradeGroupId,
      });
    }
    return normalizeCourseFormat({
      ...course,
      hidden: false,
      sortOrder: idx,
      createdAtMs: now,
      updatedAtMs: now,
    });
  });

  // Include any additional non-legacy custom courses created by Admin in Firestore.
  for (const extra of bySlug.values()) {
    merged.push(normalizeCourseFormat(extra));
  }
  return merged;
}

interface PublicDataContextValue {
  courses: ManagedCourse[];
  gallery: ManagedGalleryItem[];
  testimonials: ManagedTestimonial[];
  reviewVideos: ManagedReviewVideo[];
  videos: ManagedVideo[];
  kits: ManagedKitItem[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const PublicDataContext = createContext<PublicDataContextValue>({
  courses: [],
  gallery: [],
  testimonials: [],
  reviewVideos: [],
  videos: [],
  kits: [],
  loading: true,
  error: null,
  refresh: async () => {},
});

export function PublicDataProvider({ children }: { children: ReactNode }) {
  const [initialCache] = useState<CachedPublicData | null>(() => readPublicCache());
  const [courses, setCourses] = useState<ManagedCourse[]>(() =>
    initialCache?.courses.length ? mergePublicCourses(initialCache.courses) : mergePublicCourses([])
  );
  const [gallery, setGallery] = useState<ManagedGalleryItem[]>(() => initialCache?.gallery || []);
  const [testimonials, setTestimonials] = useState<ManagedTestimonial[]>(
    () => initialCache?.testimonials || []
  );
  const [reviewVideos, setReviewVideos] = useState<ManagedReviewVideo[]>(
    () => initialCache?.reviewVideos || []
  );
  const [videos, setVideos] = useState<ManagedVideo[]>(() => initialCache?.videos || []);
  const [kits, setKits] = useState<ManagedKitItem[]>(() => initialCache?.kits || []);
  const [loading, setLoading] = useState(() => !initialCache);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [nextCourses, nextGallery, nextTestimonials, nextVideos, nextKits, nextReviewVideos] =
        await Promise.all([
          fetchPublicCourses(),
          fetchPublicGallery(),
          fetchPublicTestimonials(),
          fetchPublicVideos(),
          fetchPublicKits(),
          fetchPublicReviewVideos().catch(() => [] as ManagedReviewVideo[]),
        ]);
      const mergedCourses = mergePublicCourses(nextCourses);
      setCourses(mergedCourses);
      setGallery(nextGallery);
      setTestimonials(nextTestimonials);
      setVideos(nextVideos);
      setKits(nextKits);
      setReviewVideos(nextReviewVideos);
      writePublicCache({
        courses: mergedCourses,
        gallery: nextGallery,
        testimonials: nextTestimonials,
        videos: nextVideos,
        kits: nextKits,
        reviewVideos: nextReviewVideos,
      });
    } catch (err) {
      setError(
        isQuotaExceededError(err)
          ? `Daily database quota exceeded (${formatReadableError(err)}).`
          : formatReadableError(err)
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <PublicDataContext.Provider
      value={{
        courses,
        gallery,
        testimonials,
        reviewVideos,
        videos,
        kits,
        loading,
        error,
        refresh: loadData,
      }}
    >
      {children}
    </PublicDataContext.Provider>
  );
}

export function usePublicData(): PublicDataContextValue {
  return useContext(PublicDataContext);
}
