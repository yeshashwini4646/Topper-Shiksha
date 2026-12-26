import { usePublicData } from '../contexts/PublicDataContext';
import { LatestVideosSection } from '../components/LatestVideosSection';
import { ReviewVideosRow } from '../components/ReviewVideosRow';
import { usePageSeo } from '../utils/seo';

export function VideosPage() {
  usePageSeo({
    title: 'Videos – Topper Shiksha Class Highlights',
    description:
      'Watch highlights from Topper Shiksha robotics, STEM, coding, and creative skill sessions on YouTube.',
  });

  const { videos, reviewVideos, loading, error } = usePublicData();

  return (
    <div className="bg-background text-ink min-h-[70vh]">
      <LatestVideosSection videos={videos} loading={loading} error={error} />

      {reviewVideos.length > 0 && (
        <section className="py-12 lg:py-16 bg-tint border-t border-rule">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-primary mb-6">
              Parent &amp; Student Video Stories
            </h2>
            <ReviewVideosRow items={reviewVideos} />
          </div>
        </section>
      )}
    </div>
  );
}
