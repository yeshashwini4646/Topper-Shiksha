import { icon } from './icons.js';
import { SITE_INFO, SUMMER_CAMP_TRACKS } from './site-data.js';
import { fetchPublicCourses } from './db.js';
import { buildEnrolUrl, escapeHtml, setPageSeo } from './utils.js';
import {
  attachImageFallbacks,
  mountEnquiryForm,
  mountPublicShell,
  renderAssetSlot,
} from './components.js';

setPageSeo({
  title: 'Summer Camp Workshops – Topper Shiksha',
  description:
    'Holiday skill workshops for Classes 3 to 11 combining solar science builds, robotics sprints, Vedic maths games, and digital design.',
});

mountPublicShell({
  currentPath: '/summer-camp',
  onBookTrial: () => {
    window.location.href = buildEnrolUrl({ courseSlug: 'summer-camp', type: 'free-trial' });
  },
});

const main = document.getElementById('main-content');
main.innerHTML = `
  <div class="bg-background">
    <section class="bg-tint border-b border-rule py-16">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div class="lg:col-span-6">
            <p class="inline-flex items-center gap-2 text-sm font-semibold text-accent uppercase tracking-wide">
              ${icon('sun', 'h-4 w-4')}
              <span>School Holiday Program</span>
            </p>
            <h1 class="mt-2 text-4xl sm:text-5xl font-bold text-ink leading-tight">
              Summer Camp where students build every morning
            </h1>
            <p class="mt-4 text-base sm:text-lg text-ink-muted leading-relaxed">
              Short 10–12 day holiday batches packed with hands-on projects.
            </p>
            <div class="mt-8 flex flex-wrap gap-4">
              <a href="${escapeHtml(buildEnrolUrl({ courseSlug: 'summer-camp' }))}" class="btn-primary min-h-[48px]">
                <span>Reserve camp enquiry</span>
                ${icon('arrow-right', 'h-4 w-4')}
              </a>
              <a href="/courses" class="btn-secondary min-h-[48px]">Regular courses</a>
            </div>
          </div>

          <div class="lg:col-span-6">
            <div class="rounded-2xl overflow-hidden border border-rule bg-surface shadow-soft">
              ${renderAssetSlot({
                src: SITE_INFO.summerCampImage,
                alt: SITE_INFO.summerCampImageAlt,
                label: 'Summer Camp Feature Image',
                aspectClassName: 'aspect-[16/10]',
                fit: 'cover',
              })}
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="py-16">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <h2 class="text-3xl font-bold text-ink">Camp tracks by class group</h2>
        <p class="mt-2 text-base text-ink-muted">Sample dates and durations below are placeholders.</p>

        <div class="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          ${SUMMER_CAMP_TRACKS.map(
            (track) => `
            <div class="h-full flex flex-col rounded-2xl bg-surface border border-rule p-6 shadow-soft">
              <p class="text-sm font-semibold text-success-dark tabular-nums">
                ${escapeHtml(track.classRange)} · ${escapeHtml(track.duration)}
              </p>
              <h3 class="mt-2 text-2xl font-bold text-ink">${escapeHtml(track.title)}</h3>
              <p class="mt-2 text-base text-ink-muted leading-relaxed flex-1">${escapeHtml(track.outcome)}</p>
              <div class="mt-6 pt-4 border-t border-rule flex items-center justify-between gap-4">
                <a href="${escapeHtml(buildEnrolUrl({ courseSlug: 'summer-camp' }))}" class="btn-primary">Enquire</a>
                <a
                  href="${escapeHtml(`/courses/${encodeURIComponent(track.linkedCourseSlug)}`)}"
                  class="inline-flex items-center min-h-[44px] text-base font-semibold text-ink underline underline-offset-4 hover:text-ink-soft"
                >
                  Details
                </a>
              </div>
            </div>
          `
          ).join('')}
        </div>
      </div>
    </section>

    <section class="py-16 bg-tint border-t border-rule">
      <div id="summer-camp-form-mount" class="max-w-[780px] mx-auto px-4 sm:px-6 lg:px-8"></div>
    </section>
  </div>
`;

attachImageFallbacks(main);

const formController = mountEnquiryForm(document.getElementById('summer-camp-form-mount'), {
  courses: [],
  preselectedCourseSlug: 'summer-camp',
  heading: 'Ask about Summer Camp dates',
  subtext: 'Share your child’s class and we will send the next holiday batch schedule.',
  submitLabel: 'Get camp details',
});

fetchPublicCourses()
  .then((courses) => formController?.setCourses(courses))
  .catch(() => {});
