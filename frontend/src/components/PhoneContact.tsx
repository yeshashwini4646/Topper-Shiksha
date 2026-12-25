import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Phone } from 'lucide-react';
import { SITE_INFO } from '../data/siteData';

interface PhoneContactProps {
  /** Layout variant matching the existing site sections */
  variant?: 'inline' | 'card-row';
  label?: string;
}

function copyTextFallback(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function PhoneContact({ variant = 'inline', label }: PhoneContactProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    let success = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(SITE_INFO.phoneDisplay);
        success = true;
      } catch {
        success = copyTextFallback(SITE_INFO.phoneDisplay);
      }
    } else {
      success = copyTextFallback(SITE_INFO.phoneDisplay);
    }

    if (success) {
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2200);
    }
  };

  if (variant === 'card-row') {
    return (
      <div>
        {/* Mobile: opens phone dialer with tel:+91... */}
        <a
          href={SITE_INFO.phoneHref}
          className="md:hidden flex items-center gap-4 text-ink hover:text-primary min-h-[48px] transition-colors"
        >
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-tint border border-rule text-primary shrink-0">
            <Phone className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm text-ink-muted">{label || 'Call admissions'}</p>
            <p className="text-base font-bold tabular-nums">{SITE_INFO.phoneDisplay}</p>
          </div>
        </a>

        {/* Desktop: plain text phone number + Copy number button */}
        <div className="hidden md:flex items-center gap-4 text-ink min-h-[48px]">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-tint border border-rule text-primary shrink-0">
            <Phone className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <div>
              <p className="text-sm text-ink-muted">{label || 'Phone number'}</p>
              <p className="text-base font-bold tabular-nums select-all">
                {SITE_INFO.phoneDisplay}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              aria-live="polite"
              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full border border-rule bg-surface text-xs font-bold text-primary hover:bg-tint transition-colors cursor-pointer focus-visible:outline-primary"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-success-dark" aria-hidden="true" />
                  <span className="text-success-dark">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy number</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <span className="inline-flex items-center flex-wrap gap-x-2.5 gap-y-1">
      {/* Mobile: opens phone dialer with tel:+91... */}
      <a
        href={SITE_INFO.phoneHref}
        className="md:hidden text-ink hover:text-primary underline-offset-4 hover:underline tabular-nums font-bold"
      >
        {SITE_INFO.phoneDisplay}
      </a>

      {/* Desktop: plain text phone number + Copy number button */}
      <span className="hidden md:inline-flex items-center gap-2.5">
        <span className="text-ink font-bold tabular-nums select-all">
          {SITE_INFO.phoneDisplay}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-live="polite"
          className="inline-flex items-center gap-1.5 min-h-[30px] px-2.5 rounded-full border border-rule bg-surface text-xs font-bold text-primary hover:bg-tint transition-colors cursor-pointer focus-visible:outline-primary"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-success-dark" aria-hidden="true" />
              <span className="text-success-dark">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy number</span>
            </>
          )}
        </button>
      </span>
    </span>
  );
}
