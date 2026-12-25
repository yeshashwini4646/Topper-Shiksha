import { useState } from 'react';
import { ArrowRight, CalendarCheck, ChevronDown } from 'lucide-react';
import { HOME_FAQS } from '../data/siteData';
import { usePageSeo } from '../utils/seo';

interface FaqPageProps {
  onNavigate: (path: string) => void;
  onBookTrial: () => void;
}

export function FaqPage({ onNavigate, onBookTrial }: FaqPageProps) {
  usePageSeo({
    title: 'FAQ – Frequently Asked Questions | Topper Shiksha',
    description:
      'Find answers to common questions about Topper Shiksha classes, online and offline modes, kits, batch timings, and certificates.',
  });

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="bg-tint text-ink min-h-[70vh] py-14 sm:py-20">
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-sm font-bold text-accent-text uppercase tracking-wide">FAQ</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-bold text-primary leading-tight">
            Frequently asked questions
          </h1>
          <p className="mt-6 section-intro">
            Quick answers for parents and students exploring Topper Shiksha courses.
          </p>
        </div>

        <div className="bg-surface text-ink rounded-2xl border border-rule divide-y divide-rule shadow-soft">
          {HOME_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full min-h-[60px] px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-background/60 transition-colors cursor-pointer"
                >
                  <span className="font-[var(--font-heading)] text-lg font-bold text-ink leading-snug">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 text-ink-muted shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-primary' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-6 body-copy">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-2xl bg-surface border border-rule p-6 sm:p-8 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-primary">Still have a question?</h2>
            <p className="mt-1 body-copy">
              Reach out to our team or book a demo session to speak with us directly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="btn-secondary min-h-[46px]"
            >
              <span>Contact Us</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onBookTrial}
              className="btn-primary min-h-[46px]"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Book a Demo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
