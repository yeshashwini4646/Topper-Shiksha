import { useState } from 'react';
import { SITE_INFO } from '../data/siteData';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'lg';
}

/**
 * Renders the Topper Shiksha circular logo emblem cropped cleanly inside its
 * golden ring so the decorative outer blue background is hidden on light surfaces.
 * Falls back to clean "Topper Shiksha" text if the asset fails to load.
 */
export function BrandLogo({ variant = 'light', size = 'sm' }: BrandLogoProps) {
  const [missing, setMissing] = useState(false);
  const src = variant === 'light' ? SITE_INFO.logoLight : SITE_INFO.logoDark;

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
    <span className="inline-flex items-center gap-1.5 min-[375px]:gap-2.5 sm:gap-3 whitespace-nowrap shrink-0">
      <span
        className={`relative inline-flex items-center justify-center rounded-full overflow-hidden bg-white border-2 border-[#FFC93C] shadow-soft shrink-0 ${
          size === 'lg' ? 'h-24 w-24 sm:h-28 sm:w-28' : 'h-8 w-8 min-[375px]:h-10 min-[375px]:w-10 sm:h-11 sm:w-11'
        }`}
      >
        <img
          src={src}
          alt={size === 'lg' ? SITE_INFO.brandName : ''}
          aria-hidden={size === 'lg' ? undefined : true}
          onError={() => setMissing(true)}
          className="w-full h-full object-cover object-center scale-[1.8]"
        />
      </span>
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
