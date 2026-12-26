import { useState } from 'react';
import { SITE_INFO } from '../data/siteData';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'lg';
}

/**
 * Renders the original Topper Shiksha logo image without cropping, zooming,
 * stretching, redrawing, or recolouring.
 * Falls back to clean "Topper Shiksha" text if the asset fails to load.
 */
export function BrandLogo({ variant = 'light', size = 'sm' }: BrandLogoProps) {
  const [missing, setMissing] = useState(false);
  const src = SITE_INFO.logoLight;

  if (missing) {
    return (
      <span
        className={`inline-flex items-center whitespace-nowrap shrink-0 font-[var(--font-heading)] font-bold leading-none tracking-tight ${
          size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
        } ${variant === 'light' ? 'text-primary' : 'text-white'}`}
      >
        {SITE_INFO.brandName}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0">
      <img
        src={src}
        alt={size === 'lg' ? SITE_INFO.brandName : ''}
        aria-hidden={size === 'lg' ? undefined : true}
        onError={() => setMissing(true)}
        className={`shrink-0 object-contain rounded-lg ${
          size === 'lg'
            ? 'h-24 w-24 sm:h-28 sm:w-28'
            : 'h-9 w-9 min-[375px]:h-10 min-[375px]:w-10 sm:h-11 sm:w-11'
        }`}
      />
      {size !== 'lg' && (
        <span
          className={`font-[var(--font-heading)] text-[12.5px] min-[375px]:text-base sm:text-lg lg:text-xl font-bold tracking-tight min-[375px]:tracking-wide uppercase leading-none ${
            variant === 'light' ? 'text-primary' : 'text-white'
          }`}
        >
          TOPPER SHIKSHA
        </span>
      )}
    </span>
  );
}
