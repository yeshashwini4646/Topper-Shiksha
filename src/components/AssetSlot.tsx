import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface AssetSlotProps {
  src: string;
  alt: string;
  label: string;
  aspectClassName?: string;
  fit?: 'cover' | 'contain';
  loading?: 'lazy' | 'eager';
  className?: string;
  darkSurface?: boolean;
}

export function AssetSlot({
  src,
  alt,
  label,
  aspectClassName = 'aspect-[4/3]',
  fit = 'cover',
  loading = 'lazy',
  className = '',
  darkSurface = false,
}: AssetSlotProps) {
  const [missing, setMissing] = useState(false);
  const expectedPath = `public${src}`;

  if (missing) {
    return (
      <div
        role="img"
        aria-label={`${label} (missing file: ${expectedPath})`}
        className={`flex flex-col items-center justify-center text-center px-6 py-8 border border-dashed ${
          darkSurface
            ? 'bg-white/10 border-white/30 text-white'
            : 'bg-tint border-ink/25 text-ink'
        } ${aspectClassName} ${className}`}
      >
        <ImageOff
          className={`h-8 w-8 mb-3 shrink-0 ${darkSurface ? 'text-white/80' : 'text-ink-muted'}`}
          aria-hidden="true"
        />
        <p className="font-[var(--font-heading)] text-lg font-bold leading-snug">
          {label}
        </p>
        <p className={`mt-1 text-sm leading-snug ${darkSurface ? 'text-white/85' : 'text-ink-muted'}`}>
          Image placeholder — add file at
        </p>
        <code
          className={`mt-2 px-3 py-1 rounded-lg text-xs font-medium break-all ${
            darkSurface ? 'bg-white/15 text-white' : 'bg-surface border border-rule text-ink'
          }`}
        >
          {expectedPath}
        </code>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden ${
        darkSurface
          ? 'bg-ink'
          : fit === 'contain'
          ? 'bg-surface'
          : 'bg-tint'
      } ${aspectClassName} ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading={loading}
        onError={() => setMissing(true)}
        className={`w-full h-full ${
          fit === 'contain' ? 'object-contain' : 'object-cover'
        }`}
      />
    </div>
  );
}
