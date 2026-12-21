import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchPublicCourses,
  fetchPublicGallery,
  fetchPublicTestimonials,
  fetchPublicVideos,
} from '../lib/db';
import { formatReadableError, isQuotaExceededError } from '../lib/firebase';
import type {
  ManagedCourse,
  ManagedGalleryItem,
  ManagedTestimonial,
  ManagedVideo,
} from '../types';

interface PublicDataContextValue {
  courses: ManagedCourse[];
  gallery: ManagedGalleryItem[];
  testimonials: ManagedTestimonial[];
  videos: ManagedVideo[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const PublicDataContext = createContext<PublicDataContextValue>({
  courses: [],
  gallery: [],
  testimonials: [],
  videos: [],
  loading: true,
  error: null,
  refresh: async () => {},
});

export function PublicDataProvider({ children }: { children: ReactNode }) {
  const [courses, setCourses] = useState<ManagedCourse[]>([]);
  const [gallery, setGallery] = useState<ManagedGalleryItem[]>([]);
  const [testimonials, setTestimonials] = useState<ManagedTestimonial[]>([]);
  const [videos, setVideos] = useState<ManagedVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextCourses, nextGallery, nextTestimonials, nextVideos] = await Promise.all([
        fetchPublicCourses(),
        fetchPublicGallery(),
        fetchPublicTestimonials(),
        fetchPublicVideos(),
      ]);
      setCourses(nextCourses);
      setGallery(nextGallery);
      setTestimonials(nextTestimonials);
      setVideos(nextVideos);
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
        videos,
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
