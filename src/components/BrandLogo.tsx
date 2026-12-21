import { useState } from 'react';
import { SITE_INFO } from '../data/siteData';

interface BrandLogoProps {
  variant: 'light' | 'dark';
  size?: 'sm' | 'lg';
}

/**
 * Renders logo-white.svg on dark surfaces and logo2.svg on light surfaces.
 * Never recolours or applies CSS filters to the logo asset.
 */
export function BrandLogo({ variant, size = 'sm' }: BrandLogoProps) {
  const [missing, setMissing] = useState(false);
  const src = variant === 'light' ? SITE_INFO.logoLight : SITE_INFO.logoDark;
  const fileLabel = variant === 'light' ? 'logo2.svg' : 'logo-white.svg';

  if (missing) {
    return (
      <span
        className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
          variant === 'light' ? 'text-ink' : 'text-white'
        }`}
      >
        <span
          className={`inline-flex items-center justify-center px-2 py-1 rounded-lg border border-dashed text-xs font-semibold ${
            variant === 'light'
              ? 'border-ink/30 bg-tint text-ink'
              : 'border-white/40 bg-white/10 text-white'
          }`}
          title={`Missing file: public/images/${fileLabel}`}
        >
          {fileLabel}
        </span>
        <span className="font-[var(--font-heading)] text-lg sm:text-xl font-bold leading-none">
          {SITE_INFO.brandName}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 sm:gap-3 whitespace-nowrap shrink-0">
      <img
        src={src}
        alt=""
        aria-hidden="true"
        onError={() => setMissing(true)}
        className={
          size === 'lg'
            ? 'h-48 sm:h-60 lg:h-64 w-auto object-contain mx-auto'
            : 'h-9 sm:h-10 w-auto max-w-[120px] object-contain shrink-0'
        }
      />
      {size !== 'lg' && (
        <span
          className={`font-[var(--font-heading)] text-base sm:text-lg lg:text-xl font-bold tracking-wide uppercase leading-none ${
            variant === 'light' ? 'text-ink' : 'text-white'
          }`}
        >
          TOPPER SHIKSHA
        </span>
      )}
    </span>
  );
}
