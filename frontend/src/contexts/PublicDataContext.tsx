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
  const [courses, setCourses] = useState<ManagedCourse[]>([]);
  const [gallery, setGallery] = useState<ManagedGalleryItem[]>([]);
  const [testimonials, setTestimonials] = useState<ManagedTestimonial[]>([]);
  const [reviewVideos, setReviewVideos] = useState<ManagedReviewVideo[]>([]);
  const [videos, setVideos] = useState<ManagedVideo[]>([]);
  const [kits, setKits] = useState<ManagedKitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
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
      setCourses(mergePublicCourses(nextCourses));
      setGallery(nextGallery);
      setTestimonials(nextTestimonials);
      setVideos(nextVideos);
      setKits(nextKits);
      setReviewVideos(nextReviewVideos);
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
