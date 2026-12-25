import { useEffect, useRef, useState } from 'react';

interface AnimatedStatProps {
  value: string;
  className?: string;
}

function parseStatValue(raw: string): { target: number; suffix: string; prefix: string } | null {
  const match = raw.trim().match(/^([^\d]*)(\d+)(.*)$/);
  if (!match) return null;
  const target = Number(match[2]);
  if (!Number.isFinite(target)) return null;
  return {
    prefix: match[1] || '',
    target,
    suffix: match[3] || '',
  };
}

/**
 * Counts up numeric stat values once when scrolled into view.
 * Respects prefers-reduced-motion by showing the final value immediately.
 */
export function AnimatedStat({ value, className = '' }: AnimatedStatProps) {
  const parsed = parseStatValue(value);
  const ref = useRef<HTMLSpanElement | null>(null);
  const hasAnimatedRef = useRef(false);
  const [displayValue, setDisplayValue] = useState<string>(value);

  useEffect(() => {
    if (!parsed) {
      setDisplayValue(value);
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setDisplayValue(value);
      return;
    }

    const el = ref.current;
    if (!el || hasAnimatedRef.current) return;

    let rafId: number | null = null;

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        if (!isVisible || hasAnimatedRef.current) return;
        hasAnimatedRef.current = true;
        observer.disconnect();

        const durationMs = 1100;
        const startTime = performance.now();

        const tick = (now: number) => {
          const progress = Math.min(1, (now - startTime) / durationMs);
          // Smooth ease-out cubic
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.round(eased * parsed.target);
          setDisplayValue(`${parsed.prefix}${current}${parsed.suffix}`);

          if (progress < 1) {
            rafId = requestAnimationFrame(tick);
          } else {
            setDisplayValue(value);
          }
        };

        setDisplayValue(`${parsed.prefix}0${parsed.suffix}`);
        rafId = requestAnimationFrame(tick);
      },
      { threshold: 0.35 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [parsed?.prefix, parsed?.target, parsed?.suffix, value]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {displayValue}
    </span>
  );
}
