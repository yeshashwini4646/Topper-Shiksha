import { useEffect, useRef } from 'react';
import { SITE_INFO } from '../data/siteData';

export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Browser autoplay policy fallback — keep silent
      });
    }
  }, []);

  return (
    <div className="relative w-full aspect-video rounded-[18px] overflow-hidden bg-tint">
      <video
        ref={videoRef}
        src="/videos/hero.mp4"
        poster={SITE_INFO.heroImage}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-label="Topper Shiksha students learning hands-on skills"
        className="block w-full h-full object-contain"
      />
    </div>
  );
}
