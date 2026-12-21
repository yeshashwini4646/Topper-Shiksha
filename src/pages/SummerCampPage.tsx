import { ArrowRight, Sun } from 'lucide-react';
import { SITE_INFO, SUMMER_CAMP_TRACKS } from '../data/siteData';
import { AssetSlot } from '../components/AssetSlot';
import { EnquiryForm } from '../components/EnquiryForm';
import { usePageSeo } from '../utils/seo';

interface SummerCampPageProps {
  onNavigate: (path: string) => void;
  onEnrol: (courseSlug: string) => void;
}

export function SummerCampPage({ onNavigate, onEnrol }: SummerCampPageProps) {
  usePageSeo({
    title: 'Summer Camp Workshops – Topper Shiksha',
    description:
      'Holiday skill workshops for Classes 3 to 11 combining solar science builds, robotics sprints, Vedic maths games, and digital design.',
  });

  return (
    <div className="bg-background">
      <section className="bg-tint border-b border-rule py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <p className="inline-flex items-center gap-2 text-base font-semibold text-highlight-text">
                <Sun className="h-5 w-5" aria-hidden="true" />
                <span>School Holiday Program</span>
              </p>
              <h1 className="mt-2 text-4xl sm:text-5xl font-bold text-ink leading-tight">
                Summer Camp where students build every morning
              </h1>
              <p className="mt-4 text-base sm:text-lg text-ink-muted leading-relaxed">
                Short, energetic 10–12 day batches designed to turn vacation time into hands-on science models, coding games, and design projects.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <button
                  type="button"
                  onClick={() => onEnrol('summer-camp')}
                  className="btn-primary min-h-[48px]"
                >
                  <span>Reserve camp enquiry</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/courses')}
                  className="btn-secondary min-h-[48px]"
                >
                  Regular courses
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-rule bg-surface shadow-soft">
                <AssetSlot
                  src={SITE_INFO.summerCampImage}
                  alt={SITE_INFO.summerCampImageAlt}
                  label="Summer Camp Feature Image"
                  aspectClassName="aspect-[16/10]"
                  fit="cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-ink">
            Camp tracks by class group
          </h2>
          <p className="mt-2 text-base text-ink-muted">
            Sample dates and durations below are placeholders.
          </p>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
            {SUMMER_CAMP_TRACKS.map((track) => (
              <div
                key={track.id}
                className="h-full flex flex-col rounded-2xl bg-surface border border-rule p-6 shadow-soft"
              >
                <p className="text-sm font-semibold text-success-dark tabular-nums">
                  {track.classRange} · {track.duration}
                </p>
                <h3 className="mt-2 text-2xl font-bold text-ink">
                  {track.title}
                </h3>
                <p className="mt-2 text-base text-ink-muted leading-relaxed flex-1">
                  {track.outcome}
                </p>
                <div className="mt-6 pt-4 border-t border-rule flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onEnrol('summer-camp')}
                    className="btn-primary"
                  >
                    Enquire
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/courses/${track.linkedCourseSlug}`)}
                    className="min-h-[44px] text-base font-semibold text-ink underline underline-offset-4 hover:text-ink-soft"
                  >
                    Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-tint border-t border-rule">
        <div className="max-w-[780px] mx-auto px-4 sm:px-6 lg:px-8">
          <EnquiryForm
            preselectedCourseSlug="summer-camp"
            heading="Ask about Summer Camp dates"
            subtext="Share your child’s class and we will send the next holiday batch schedule."
            submitLabel="Get camp details"
          />
        </div>
      </section>
    </div>
  );
}
