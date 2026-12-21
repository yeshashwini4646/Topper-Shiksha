import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MessageCircle, X } from 'lucide-react';
import type { CourseItem } from '../types';
import { getWhatsAppContext } from '../utils/whatsapp';

interface FloatingWhatsAppButtonProps {
  currentPath: string;
  activeCourse?: CourseItem | null;
}

export function FloatingWhatsAppButton({
  currentPath,
  activeCourse,
}: FloatingWhatsAppButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const ctx = getWhatsAppContext(currentPath, activeCourse);

  // Close popover when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Reset popover when navigating between pages
  useEffect(() => {
    setOpen(false);
  }, [currentPath, activeCourse?.slug]);

  return (
    <div
      ref={containerRef}
      className="hidden md:flex fixed right-6 bottom-6 z-40 flex-col items-end gap-3"
    >
      {open && (
        <div
          id="whatsapp-quick-menu"
          role="dialog"
          aria-label="WhatsApp quick questions"
          className="w-[300px] rounded-2xl bg-surface border border-rule shadow-2xl overflow-hidden menu-open-anim"
        >
          <div className="bg-success-dark text-white px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight truncate">{ctx.heading}</p>
              <p className="text-xs text-white/85 mt-0.5">Quick reply on WhatsApp</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp options"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/15 transition-colors shrink-0 focus-visible:outline-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            <p className="text-xs font-semibold text-ink-muted">Choose a quick question</p>

            <ul className="space-y-1.5">
              {ctx.quickOptions.map((option) => (
                <li key={option.id}>
                  <a
                    href={option.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between gap-2 w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-rule bg-background text-sm font-semibold text-ink hover:bg-success-tint hover:border-success/40 hover:text-success-dark transition-colors"
                  >
                    <span>{option.label}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>

            <a
              href={ctx.defaultHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="btn-whatsapp w-full min-h-[44px] text-sm"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Start WhatsApp chat</span>
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="whatsapp-quick-menu"
        aria-label={open ? 'Close WhatsApp menu' : 'Ask us on WhatsApp'}
        className="inline-flex items-center gap-2.5 min-h-[52px] pl-4 pr-5 rounded-2xl bg-success-dark text-white shadow-soft-hover border border-white/20 hover:bg-success-hover hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-150 focus-visible:outline-primary cursor-pointer"
      >
        {open ? (
          <X className="h-5 w-5 shrink-0" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
        )}
        <span className="text-sm font-bold whitespace-nowrap">Ask us on WhatsApp</span>
      </button>
    </div>
  );
}
