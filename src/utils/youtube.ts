export interface ParsedYouTubeVideo {
  videoId: string;
  isShort: boolean;
  canonicalUrl: string;
  thumbnailUrl: string;
  embedUrl: string;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts a validated 11-character YouTube video ID from watch, youtu.be,
 * Shorts, embed, or live URLs. Rejects non-YouTube hosts.
 */
export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeVideo | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  let videoId = '';
  let isShort = false;

  if (host === 'youtu.be') {
    const seg = url.pathname.split('/').filter(Boolean)[0] || '';
    videoId = seg;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'watch') {
      videoId = url.searchParams.get('v') || '';
    } else if (parts[0] === 'shorts' && parts[1]) {
      videoId = parts[1];
      isShort = true;
    } else if ((parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
      videoId = parts[1];
    }
  } else {
    return null;
  }

  if (!YOUTUBE_ID_REGEX.test(videoId)) {
    return null;
  }

  return {
    videoId,
    isShort,
    canonicalUrl: isShort
      ? `https://www.youtube.com/shorts/${videoId}`
      : `https://www.youtube.com/watch?v=${videoId}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`,
  };
}
