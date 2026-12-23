import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, MessageCircle, Phone, X } from 'lucide-react';
import { SITE_INFO } from '../data/siteData';
import type { CourseItem } from '../types';
import { getWhatsAppContext } from '../utils/whatsapp';

interface MobileBottomBarProps {
  currentPath: string;
  onEnrol: (courseSlug?: string) => void;
  activeCourse?: CourseItem | null;
}

export function MobileBottomBar({
  currentPath,
  onEnrol,
  activeCourse,
}: MobileBottomBarProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const ctx = getWhatsAppContext(currentPath, activeCourse);

  useEffect(() => {
    setSheetOpen(false);
  }, [currentPath, activeCourse?.slug]);

  useEffect(() => {
    if (!sheetOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSheetOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [sheetOpen]);

  return (
    <>
      {/* Mobile WhatsApp Quick Options Sheet (opens cleanly on tap, never blocks content) */}
      {sheetOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            aria-hidden="true"
            onClick={() => setSheetOpen(false)}
            className="absolute inset-0 bg-tint/85 backdrop-blur-md"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="WhatsApp quick questions"
            className="relative z-10 mx-3 mb-16 rounded-2xl bg-surface border border-rule shadow-soft overflow-hidden menu-open-anim"
          >
            <div className="bg-success text-on-accent px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight truncate">
                  {ctx.heading === 'Ask us on WhatsApp' ? 'Ask us on WhatsApp' : ctx.heading}
                </p>
                <p className="text-xs text-on-accent/80 mt-0.5">Ask us on WhatsApp</p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close WhatsApp options"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-on-accent/10 shrink-0 focus-visible:outline-on-accent"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-xs font-semibold text-ink-muted">Choose a quick question</p>

              <ul className="grid grid-cols-2 gap-2">
                {ctx.quickOptions.map((option) => (
                  <li key={option.id}>
                    <a
                      href={option.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setSheetOpen(false)}
                      className="flex items-center justify-between gap-1.5 min-h-[44px] px-3 py-2 rounded-lg border border-rule bg-tint text-sm font-semibold text-ink hover:bg-success-tint hover:text-success-dark"
                    >
                      <span className="leading-tight">{option.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>

              <a
                href={ctx.defaultHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSheetOpen(false)}
                className="btn-whatsapp w-full min-h-[46px] text-sm"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Start WhatsApp chat</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {activeCourse ? (
        <div
          className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-rule shadow-[0_-4px_16px_rgba(29,95,209,0.08)] px-4 py-2"
          role="region"
          aria-label="Course enrollment bar"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink truncate">{activeCourse.title}</p>
              <p className="text-xs text-ink-muted tabular-nums truncate">{activeCourse.classRange}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSheetOpen((prev) => !prev)}
                aria-expanded={sheetOpen}
                aria-label={`Ask us on WhatsApp about ${activeCourse.title}`}
                className="inline-flex items-center justify-center h-11 w-11 rounded-lg bg-success text-on-accent hover:bg-success-hover active:scale-[0.96] transition-all"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onEnrol(activeCourse.slug)}
                className="btn-primary px-5 min-h-[44px]"
              >
                <span>Enroll</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-rule shadow-[0_-4px_16px_rgba(29,95,209,0.08)] grid grid-cols-3 h-14"
          role="region"
          aria-label="Quick contact actions"
        >
          <a
            href={SITE_INFO.phoneHref}
            className="flex items-center justify-center gap-2 min-h-[44px] text-ink font-bold text-base border-r border-rule active:bg-tint"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>Call</span>
          </a>
          <button
            type="button"
            onClick={() => setSheetOpen((prev) => !prev)}
            aria-expanded={sheetOpen}
            aria-label="Ask us on WhatsApp"
            className="flex items-center justify-center gap-2 min-h-[44px] bg-success text-on-accent font-semibold text-base active:bg-success-hover"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={() => onEnrol()}
            className="flex items-center justify-center gap-2 min-h-[44px] bg-button text-on-accent font-bold text-base active:bg-button-hover"
          >
            <span>Enroll</span>
          </button>
        </div>
      )}
    </>
  );
}
