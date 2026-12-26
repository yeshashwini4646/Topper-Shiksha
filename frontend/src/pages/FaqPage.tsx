import { useState } from 'react';
import { ArrowRight, ArrowUpRight, MessageCircle, Minus, Plus } from 'lucide-react';
import { buildWhatsAppUrl, HOME_FAQS, SITE_INFO } from '../data/siteData';
import { PageBanner } from '../components/PageBanner';
import { PhoneContact } from '../components/PhoneContact';
import { usePageSeo } from '../utils/seo';

interface FaqPageProps {
  onNavigate: (path: string) => void;
  onBookTrial: () => void;
}

export function FaqPage({ onNavigate }: FaqPageProps) {
  usePageSeo({
    title: 'FAQ – Frequently Asked Questions | Topper Shiksha',
    description:
      'Find answers to common questions about Topper Shiksha classes, online and offline modes, kits, batch timings, and certificates.',
  });

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="bg-background text-ink min-h-[70vh]">
      <PageBanner title="FAQ" breadcrumbLabel="FAQ" onNavigate={onNavigate} />

      <section className="bg-tint py-14 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-bold text-primary leading-tight">
              Frequently asked questions
            </h2>
            <p className="mt-3 body-copy">
              Quick answers for parents and students exploring Topper Shiksha courses.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left column: Accordion list */}
            <div className="lg:col-span-8 bg-surface text-ink rounded-2xl border border-rule divide-y divide-rule shadow-soft overflow-hidden">
              {HOME_FAQS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                const triggerId = `faq-trigger-${idx}`;
                const panelId = `faq-panel-${idx}`;

                return (
                  <div key={faq.question}>
                    <h3>
                      <button
                        id={triggerId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full min-h-[64px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-tint/60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                      >
                        <span className="font-[var(--font-heading)] text-base sm:text-lg font-bold text-ink leading-snug">
                          {faq.question}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-200 motion-reduce:transition-none ${
                            isOpen
                              ? 'bg-primary text-white border-primary'
                              : 'bg-tint text-primary border-rule'
                          }`}
                        >
                          {isOpen ? (
                            <Minus className="h-4 w-4" />
                          ) : (
                            <Plus className="h-4 w-4" />
                          )}
                        </span>
                      </button>
                    </h3>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      aria-hidden={!isOpen}
                      className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out motion-reduce:transition-none ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-5 sm:px-6 pb-6 pt-1 body-copy">
                          {faq.answer}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right column: Sticky Still have a question? card */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24">
              <div className="rounded-2xl bg-surface border border-rule p-6 shadow-soft space-y-5">
                <div>
                  <h2 className="text-2xl font-bold text-primary leading-tight">
                    Still have a question?
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-ink-muted leading-relaxed">
                    Reach out to our team directly using the contact details below.
                  </p>
                </div>

                <div className="space-y-4 border-t border-rule pt-5">
                  <PhoneContact variant="card-row" label="Call us" />

                  <a
                    href={buildWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-4 text-ink hover:text-success-dark min-h-[48px] transition-colors rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-success-tint border border-accent-border text-success-dark shrink-0">
                      <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm text-ink-muted">WhatsApp</p>
                      <p className="text-base font-bold text-success-dark group-hover:underline tabular-nums flex items-center gap-1">
                        <span>{SITE_INFO.phoneDisplay}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </p>
                    </div>
                  </a>
                </div>

                <div className="border-t border-rule pt-5">
                  <button
                    type="button"
                    onClick={() => onNavigate('/contact')}
                    className="btn-primary w-full min-h-[48px]"
                  >
                    <span>Contact Us</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
