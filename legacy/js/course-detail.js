import { icon } from './icons.js';
import { HOME_FAQS } from './site-data.js';
import { fetchPublicCourses } from './db.js';
import {
  buildEnrolUrl,
  buildWhatsAppUrl,
  escapeHtml,
  getAgeGroupLabel,
  getCourseHeroTintClasses,
  getCourseSlugFromPath,
  getCourseWhatsAppMessage,
  safeUrl,
  setPageSeo,
} from './utils.js';
import {
  attachImageFallbacks,
  mountFloatingWhatsApp,
  mountMobileBottomBar,
  mountPublicShell,
  renderCourseVisual,
} from './components.js';
import { formatReadableError } from './firebase.js';

const params = new URLSearchParams(window.location.search);
const slug = getCourseSlugFromPath(window.location.pathname) || params.get('slug') || '';
const currentPath = slug ? `/courses/${slug}` : '/courses';

mountPublicShell({
  currentPath,
  onBookTrial: () => {
    window.location.href = buildEnrolUrl({
      type: 'free-trial',
      courseSlug: slug || undefined,
    });
  },
});

const main = document.getElementById('main-content');
let openFaq = 0;

function renderLoading() {
  main.innerHTML = `
    <section class="py-24 bg-background">
      <div class="max-w-lg mx-auto px-4 text-center">
        <div class="rounded-2xl bg-surface border border-rule p-10 text-ink-muted shadow-soft">
          Loading course details...
        </div>
      </div>
    </section>
  `;
}

function renderNotFound(errorMsg = null) {
  setPageSeo({
    title: 'Course not found – Topper Shiksha',
    description: 'This course may have been hidden or moved. Browse all Topper Shiksha skill courses.',
  });
  main.innerHTML = `
    <section class="py-24 bg-background">
      <div class="max-w-lg mx-auto px-4 text-center">
        <div class="rounded-2xl bg-surface border border-rule p-10 shadow-soft">
          <h1 class="text-2xl font-bold text-ink">
            ${errorMsg ? 'Unable to load course' : 'Course not found'}
          </h1>
          <p class="mt-2 text-base text-ink-muted">
            ${
              errorMsg
                ? escapeHtml(errorMsg)
                : 'This course may have been hidden or moved. Browse all available courses below.'
            }
          </p>
          <a href="/courses" class="mt-6 btn-primary min-h-[48px] inline-flex">
            Browse all courses
          </a>
        </div>
      </div>
    </section>
  `;
}

function renderCourseDetail(course) {
  setPageSeo({
    title: `${course.title} (${course.classRange || ''}) – Topper Shiksha`,
    description: `${course.outcomeSummary || ''} View session plan, sample projects, and batch timings.`,
  });

  // Update floating WhatsApp button and mobile bottom bar with course-specific context
  mountFloatingWhatsApp(document.getElementById('site-whatsapp'), currentPath, course);
  mountMobileBottomBar(document.getElementById('site-mobile-bar'), currentPath, course);

  const heroTint = getCourseHeroTintClasses(course.slug);
  const ageGroup = getAgeGroupLabel(course.classes, course.classRange);
  const combinedFaqs = [...(Array.isArray(course.faqs) ? course.faqs : []), HOME_FAQS[4]];
  const sessionPlan = Array.isArray(course.sessionPlan) ? course.sessionPlan : [];
  const sampleProjects = Array.isArray(course.sampleProjects) ? course.sampleProjects : [];
  const batchTimings = Array.isArray(course.batchTimings) ? course.batchTimings : [];

  const trialHref = buildEnrolUrl({ courseSlug: course.slug, type: 'free-trial' });
  const enrolHref = buildEnrolUrl({ courseSlug: course.slug });
  const waHref = buildWhatsAppUrl(getCourseWhatsAppMessage(course.title));

  main.innerHTML = `
    <div class="bg-background pb-20 md:pb-0">
      <section class="border-b py-12 sm:py-16 ${heroTint}">
        <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <a
            href="/courses"
            class="inline-flex items-center gap-2 min-h-[44px] text-base font-semibold text-ink-muted hover:text-ink mb-6"
          >
            ${icon('arrow-left', 'h-4 w-4')}
            <span>Back to all courses</span>
          </a>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div class="lg:col-span-7">
              <p class="text-base font-semibold text-success-dark tabular-nums">
                ${escapeHtml(course.interest || '')} · ${escapeHtml(course.classRange || '')}${ageGroup ? ` · ${escapeHtml(ageGroup)}` : ''} · ${escapeHtml(course.modeLabel || '')}
              </p>
              <h1 class="mt-2 text-4xl sm:text-5xl font-bold text-ink leading-tight">
                ${escapeHtml(course.title || '')}
              </h1>
              <p class="mt-4 text-base sm:text-lg text-ink-muted leading-relaxed max-w-[56ch] line-clamp-2">
                ${escapeHtml(course.outcomeSummary || course.overview || '')}
              </p>

              <dl class="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-6 border-t border-rule pt-6">
                <div class="flex items-start gap-2.5">
                  ${icon('layers', 'h-5 w-5 text-accent shrink-0 mt-0.5')}
                  <div>
                    <dt class="text-sm font-medium text-ink-muted">Sessions</dt>
                    <dd class="mt-0.5 text-base font-bold text-ink tabular-nums">${escapeHtml(course.sessionsLabel || '')}</dd>
                  </div>
                </div>
                <div class="flex items-start gap-2.5">
                  ${icon('clock', 'h-5 w-5 text-accent shrink-0 mt-0.5')}
                  <div>
                    <dt class="text-sm font-medium text-ink-muted">Class length</dt>
                    <dd class="mt-0.5 text-base font-bold text-ink tabular-nums">${escapeHtml(course.durationLabel || '')}</dd>
                  </div>
                </div>
                <div class="col-span-2 sm:col-span-1 flex items-start gap-2.5">
                  ${icon('monitor-smartphone', 'h-5 w-5 text-accent shrink-0 mt-0.5')}
                  <div>
                    <dt class="text-sm font-medium text-ink-muted">Mode</dt>
                    <dd class="mt-0.5 text-base font-bold text-ink">${escapeHtml(course.modeLabel || '')}</dd>
                  </div>
                </div>
              </dl>

              <div class="mt-8 flex flex-wrap gap-3 sm:gap-4">
                <a href="${escapeHtml(trialHref)}" class="btn-primary min-h-[48px]">
                  ${icon('calendar-check', 'h-4 w-4 shrink-0')}
                  <span>Book a free trial</span>
                </a>
                <a href="${escapeHtml(enrolHref)}" class="btn-secondary min-h-[48px]">
                  <span>Enroll or enquire</span>
                  ${icon('arrow-right', 'h-4 w-4')}
                </a>
                <a href="${escapeHtml(safeUrl(waHref))}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp min-h-[48px]">
                  ${icon('message-circle', 'h-4 w-4')}
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div class="lg:col-span-5">
              <div class="rounded-2xl overflow-hidden border border-rule bg-surface shadow-soft">
                ${renderCourseVisual(course, 'aspect-[3/2]')}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="py-16">
        <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div class="lg:col-span-8 space-y-12">
            <div>
              <h2 class="text-2xl sm:text-3xl font-bold text-ink">Session-by-session plan</h2>
              <p class="mt-2 text-base text-ink-muted">Outline adapts to the student group pace.</p>
              <ol class="mt-6 divide-y divide-rule rounded-2xl bg-surface border border-rule shadow-soft">
                ${sessionPlan
                  .map(
                    (mod) => `
                    <li class="p-6 flex flex-col sm:flex-row sm:gap-6">
                      <span class="text-base font-bold text-highlight-text tabular-nums shrink-0 sm:w-32">
                        Sessions ${escapeHtml(mod.sessionNumber || '')}
                      </span>
                      <div>
                        <h3 class="text-lg font-bold text-ink leading-snug">${escapeHtml(mod.title || '')}</h3>
                        <p class="mt-2 text-base text-ink-muted leading-relaxed">${escapeHtml(mod.summary || '')}</p>
                      </div>
                    </li>
                  `
                  )
                  .join('')}
              </ol>
            </div>

            <div>
              <h2 class="text-2xl sm:text-3xl font-bold text-ink">Sample student projects</h2>
              <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                ${sampleProjects
                  .map(
                    (project) => `
                    <div class="p-6 rounded-2xl bg-tint border border-rule">
                      <h3 class="text-xl font-bold text-ink">${escapeHtml(project.title || '')}</h3>
                      <p class="mt-2 text-base text-ink-muted leading-relaxed">${escapeHtml(project.description || '')}</p>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            </div>

            <div>
              <h2 class="text-2xl sm:text-3xl font-bold text-ink">Course questions</h2>
              <div id="course-faq-list" class="mt-6 rounded-2xl bg-surface border border-rule divide-y divide-rule shadow-soft"></div>
            </div>
          </div>

          <aside class="lg:col-span-4 lg:sticky lg:top-24">
            <div class="rounded-2xl bg-surface border border-rule p-6 shadow-soft">
              <p class="text-sm font-semibold text-success-dark tabular-nums">
                ${escapeHtml(course.classRange || '')}${ageGroup ? ` · ${escapeHtml(ageGroup)}` : ''}
              </p>
              <p class="mt-1 font-[var(--font-heading)] text-2xl font-bold text-ink leading-tight">
                ${escapeHtml(course.title || '')}
              </p>
              <p class="mt-1 text-sm text-ink-muted tabular-nums">
                ${escapeHtml(course.sessionsLabel || '')} · ${escapeHtml(course.durationLabel || '')}
              </p>

              <div class="mt-6 pt-6 border-t border-rule">
                <h3 class="text-lg font-bold text-ink flex items-center gap-2">
                  ${icon('calendar', 'h-5 w-5 text-success')}
                  <span>Sample batch timings</span>
                </h3>
                <ul class="mt-4 space-y-4">
                  ${batchTimings
                    .map(
                      (batch) => `
                      <li class="text-base">
                        <p class="font-bold text-ink">${escapeHtml(batch.label || '')}</p>
                        <p class="text-ink-muted">${escapeHtml(batch.schedule || '')}</p>
                        <p class="text-sm text-success-dark font-semibold">${escapeHtml(batch.mode || '')}</p>
                      </li>
                    `
                    )
                    .join('')}
                </ul>
              </div>

              <div class="mt-6 flex flex-col gap-3">
                <a href="${escapeHtml(trialHref)}" class="w-full btn-primary min-h-[48px]">
                  ${icon('calendar-check', 'h-4 w-4 shrink-0')}
                  <span>Book a free trial</span>
                </a>
                <a href="${escapeHtml(enrolHref)}" class="w-full btn-secondary min-h-[48px]">
                  <span>Enroll in ${escapeHtml(course.title || '')}</span>
                  ${icon('arrow-right', 'h-4 w-4')}
                </a>
                <a href="${escapeHtml(safeUrl(waHref))}" target="_blank" rel="noopener noreferrer" class="w-full btn-whatsapp min-h-[48px]">
                  ${icon('message-circle', 'h-4 w-4')}
                  <span>Ask on WhatsApp</span>
                </a>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  `;

  attachImageFallbacks(main);

  function renderFaqs() {
    const faqList = document.getElementById('course-faq-list');
    if (!faqList) return;
    faqList.innerHTML = combinedFaqs
      .map((faq, idx) => {
        const isOpen = openFaq === idx;
        return `
          <div>
            <button
              type="button"
              data-course-faq="${idx}"
              aria-expanded="${String(isOpen)}"
              class="w-full min-h-[60px] px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-background"
            >
              <span class="font-[var(--font-heading)] text-lg font-bold text-ink leading-snug">
                ${escapeHtml(faq.question || '')}
              </span>
              ${icon('chevron-down', `h-5 w-5 text-ink-muted shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180 text-ink' : ''}`)}
            </button>
            ${
              isOpen
                ? `<p class="px-6 pb-6 text-base text-ink-muted leading-relaxed">${escapeHtml(faq.answer || '')}</p>`
                : ''
            }
          </div>
        `;
      })
      .join('');
    faqList.querySelectorAll('[data-course-faq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.courseFaq);
        openFaq = openFaq === idx ? null : idx;
        renderFaqs();
      });
    });
  }

  renderFaqs();
}

async function init() {
  if (!slug) {
    renderNotFound();
    return;
  }
  renderLoading();
  try {
    const courses = await fetchPublicCourses();
    const found = courses.find((c) => c.slug === slug);
    if (!found) {
      renderNotFound();
      return;
    }
    renderCourseDetail(found);
  } catch (err) {
    renderNotFound(formatReadableError(err));
  }
}

init();
