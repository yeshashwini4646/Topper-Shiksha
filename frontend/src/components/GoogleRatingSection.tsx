import { useEffect, useId, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  useApiLoadingStatus,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink } from 'lucide-react';
import { SITE_INFO } from '../data/siteData';

function GoogleReviewsFallback() {
  const url = (SITE_INFO.googleReviewsUrl || '').trim();
  if (!url || !url.startsWith('https://')) {
    return null;
  }

  return (
    <div className="mb-8 flex">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary min-h-[46px] px-5 text-sm"
      >
        <span>Read our Google reviews</span>
        <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
      </a>
    </div>
  );
}

interface PlaceRatingData {
  displayName: string;
  rating: number;
  userRatingCount: number;
  googleMapsUri: string;
}

function StarRow({ rating }: { rating: number }) {
  const gradPrefix = useId();
  const clamped = Math.max(0, Math.min(5, rating));

  return (
    <div
      className="inline-flex items-center gap-1"
      role="img"
      aria-label={`Rated ${clamped.toFixed(1)} out of 5 stars`}
    >
      {[0, 1, 2, 3, 4].map((index) => {
        const fillPercent = Math.max(0, Math.min(1, clamped - index)) * 100;
        const gradId = `${gradPrefix}-star-${index}`;
        return (
          <svg
            key={index}
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset={`${fillPercent}%`} stopColor="#FFC93C" />
                <stop offset={`${fillPercent}%`} stopColor="#E4ECF8" />
              </linearGradient>
            </defs>
            <path
              d="M12 2.25l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.14l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.25z"
              fill={`url(#${gradId})`}
              stroke="#E5A900"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </div>
  );
}

function GoogleRatingInner({ placeId }: { placeId: string }) {
  const apiStatus = useApiLoadingStatus();
  const placesLibrary = useMapsLibrary('places');

  const [data, setData] = useState<PlaceRatingData | null>(null);
  const [failed, setFailed] = useState(false);

  const lastFetchedIdRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);

  useEffect(() => {
    if (!placesLibrary || !placeId) return;
    if (lastFetchedIdRef.current === placeId) return;

    let cancelled = false;

    const runFetch = async () => {
      try {
        const place = new placesLibrary.Place({ id: placeId });
        await place.fetchFields({
          fields: ['displayName', 'rating', 'userRatingCount', 'googleMapsURI'],
        });

        const rating = place.rating;
        const userRatingCount = place.userRatingCount;

        if (
          typeof rating !== 'number' ||
          !Number.isFinite(rating) ||
          rating <= 0 ||
          typeof userRatingCount !== 'number' ||
          !Number.isFinite(userRatingCount) ||
          userRatingCount <= 0
        ) {
          if (!cancelled) {
            lastFetchedIdRef.current = placeId;
            setFailed(true);
            setData(null);
          }
          return;
        }

        const displayName =
          typeof place.displayName === 'string' && place.displayName.trim()
            ? place.displayName.trim()
            : 'Topper Shiksha';

        const googleMapsUri =
          typeof place.googleMapsURI === 'string' && place.googleMapsURI.startsWith('https://')
            ? place.googleMapsURI
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                displayName
              )}&query_place_id=${encodeURIComponent(placeId)}`;

        if (!cancelled) {
          lastFetchedIdRef.current = placeId;
          setData({
            displayName,
            rating,
            userRatingCount,
            googleMapsUri,
          });
          setFailed(false);
        }
      } catch {
        if (!cancelled) {
          lastFetchedIdRef.current = placeId;
          setFailed(true);
          setData(null);
        }
      } finally {
        if (inFlightRef.current?.key === placeId) {
          inFlightRef.current = null;
        }
      }
    };

    if (inFlightRef.current?.key === placeId) {
      return () => {
        cancelled = true;
      };
    }

    const promise = runFetch();
    inFlightRef.current = { key: placeId, promise };

    return () => {
      cancelled = true;
    };
  }, [placesLibrary, placeId]);

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE ||
    failed
  ) {
    return <GoogleReviewsFallback />;
  }

  if (!data) {
    return null;
  }

  return (
    <div
      className="mb-8 rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-5"
      aria-label="Google rating summary"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
        <div className="flex items-baseline gap-2 shrink-0">
          <span className="font-[var(--font-heading)] text-4xl sm:text-5xl font-bold text-primary leading-none tabular-nums">
            {data.rating.toFixed(1)}
          </span>
          <span className="text-sm font-semibold text-ink-muted">/ 5</span>
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <StarRow rating={data.rating} />
            <span className="text-sm font-semibold text-ink tabular-nums">
              {data.userRatingCount.toLocaleString('en-IN')}{' '}
              {data.userRatingCount === 1 ? 'review' : 'reviews'}
            </span>
          </div>
          <p className="text-xs font-medium text-ink-muted flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-ink">Google</span>
            <span aria-hidden="true">·</span>
            <span>Live rating powered by Google Maps</span>
          </p>
        </div>
      </div>

      <a
        href={data.googleMapsUri}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary min-h-[44px] px-4 text-sm shrink-0 self-start sm:self-center"
      >
        <span>See our reviews on Google</span>
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
}

/**
 * Displays live Google place rating, star visual, total review count, and review link
 * via Google Maps JavaScript API Places library (New).
 * Renders nothing if API key or Place ID is missing or if live data cannot be loaded.
 */
export function GoogleRatingSection() {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const placeId = (import.meta.env.VITE_GOOGLE_PLACE_ID || '').trim();

  if (!apiKey || !placeId) {
    return <GoogleReviewsFallback />;
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['places']}
    >
      <GoogleRatingInner placeId={placeId} />
    </APIProvider>
  );
}
