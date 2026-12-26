import { ArrowRight, Award, CalendarCheck, Sparkles, Users, Wrench } from 'lucide-react';
import { TRUST_STATS, WHY_US_POINTS } from '../data/siteData';
import { AnimatedStat } from '../components/AnimatedStat';
import { PageBanner } from '../components/PageBanner';
import { usePageSeo } from '../utils/seo';

interface AboutPageProps {
  onNavigate: (path: string) => void;
  onBookTrial: () => void;
}

const WHY_ICONS = [Users, Wrench, Award];
const WHY_VISUALS = [
  {
    src: '/images/gallery%202.png',
    alt: 'Students learning hands-on with a Topper Shiksha teacher in class',
  },
  {
    src: '/images/gallery%201.png',
    alt: 'Students building circuits and coding during a hands-on session',
  },
  {
    src: '/images/cert.png',
    alt: 'Sample Topper Shiksha course completion certificate',
  },
];

export function AboutPage({ onNavigate, onBookTrial }: AboutPageProps) {
  usePageSeo({
    title: 'About Us – Topper Shiksha Skill Training Institute',
    description:
      'Learn about Topper Shiksha, our hands-on teaching approach for Grades 1–9, and completion certificates.',
  });

  return (
    <div className="bg-background text-ink">
      <PageBanner title="About Us" breadcrumbLabel="About" onNavigate={onNavigate} />

      <section className="bg-background border-b border-rule py-14 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <p className="inline-flex items-center gap-2 text-sm font-bold text-accent-text uppercase tracking-wide">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Who we are</span>
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
                Empowering young minds with practical skills
              </h2>
              <p className="mt-4 body-copy max-w-[56ch]">
                Topper Shiksha is a skill training institute offering interactive online and offline classes for school students in Grades 1–9. Students learn by building real projects, practising problem solving, and earning recognised completion certificates.
              </p>
              <div className="mt-8 flex flex-wrap gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/courses')}
                  className="btn-primary min-h-[48px]"
                >
                  <span>Explore Courses</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onBookTrial}
                  className="btn-secondary min-h-[48px]"
                >
                  <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Book a Demo</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <div className="rounded-2xl bg-surface border border-rule p-3 shadow-soft">
                <img
                  src="/images/home-illustration.svg"
                  alt="A friendly robot with books, code and maths symbols"
                  width={800}
                  height={600}
                  className="w-full max-w-[460px] h-auto rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Institute reach" className="bg-tint border-b border-rule py-14 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 text-center">
            {TRUST_STATS.map((stat, idx) => (
              <div
                key={stat.label}
                className={
                  idx > 0
                    ? 'sm:border-l sm:border-rule pt-6 sm:pt-0 border-t sm:border-t-0 border-rule'
                    : ''
                }
              >
                <p className="font-[var(--font-heading)] text-4xl sm:text-5xl lg:text-6xl font-bold text-primary leading-none">
                  <AnimatedStat value={stat.value} />
                </p>
                <p className="mt-2 text-base sm:text-lg font-semibold text-ink">
                  {stat.label}
                </p>
                {stat.note && (
                  <p className="text-sm text-ink-muted">{stat.note}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 bg-background">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-bold text-accent-text uppercase tracking-wide">How we teach</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              Built for curiosity, focus and confidence
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {WHY_US_POINTS.map((point, idx) => {
              const Icon = WHY_ICONS[idx % WHY_ICONS.length];
              const visual = WHY_VISUALS[idx % WHY_VISUALS.length];
              return (
                <article
                  key={point.title}
                  className="rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft flex flex-col"
                >
                  <div className="aspect-[16/10] w-full bg-tint border-b border-rule overflow-hidden">
                    <img
                      src={visual.src}
                      alt={visual.alt}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex flex-1 flex-col">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-tint border border-accent-border text-accent-text shrink-0">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-xl font-bold text-primary leading-snug">
                      {point.title}
                    </h3>
                    <p className="mt-2 body-copy flex-1">
                      {point.description}
                    </p>
                    <p className="mt-4 pt-3 border-t border-rule text-sm font-semibold text-ink">
                      {point.detail}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
