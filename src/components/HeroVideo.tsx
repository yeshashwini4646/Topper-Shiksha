import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { SITE_INFO } from '../data/siteData';

const getInitialReducedMotion = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    getInitialReducedMotion
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Listen for OS reduced-motion preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
      if (event.matches && videoRef.current) {
        videoRef.current.pause();
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Explicitly mute via DOM property and autoplay only when reduced motion is off
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;

    if (prefersReducedMotion) {
      video.pause();
      return;
    }

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        setIsPlaying(false);
      });
    }
  }, [prefersReducedMotion]);

  const handleTogglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.muted = true;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    } else {
      video.pause();
    }
  };

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-tint border-2 border-white shadow-[0_16px_40px_rgba(29,95,209,0.14)]">
      <video
        ref={videoRef}
        src="/videos/hero.mp4"
        poster={SITE_INFO.heroImage}
        muted
        loop
        playsInline
        preload="metadata"
        autoPlay={!prefersReducedMotion}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        aria-label="Topper Shiksha students learning hands-on skills"
        className="block w-full h-full object-contain"
      />

      <button
        type="button"
        onClick={handleTogglePlayback}
        aria-label={isPlaying ? 'Pause video' : 'Play video'}
        aria-pressed={!isPlaying}
        className="absolute bottom-3 right-3 inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-white/95 backdrop-blur-sm text-ink text-sm font-bold border border-rule shadow-soft hover:bg-tint hover:border-primary hover:text-primary active:scale-[0.97] transition-all duration-150 focus-visible:outline-primary"
      >
        {isPlaying ? (
          <>
            <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Pause</span>
          </>
        ) : (
          <>
            <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Play</span>
          </>
        )}
      </button>
    </div>
  );
}
