import { icon } from './icons.js';
import {
  CLASS_OPTIONS,
  HOME_FAQS,
  HOW_IT_WORKS_STEPS,
  INTEREST_OPTIONS,
  SITE_INFO,
  STUDENT_BUILD_ITEMS,
  TRUST_STATS,
} from './site-data.js';
import { loadPublicData } from './db.js';
import {
  buildEnrolUrl,
  buildWhatsAppUrl,
  escapeHtml,
  getAgeGroupLabel,
  isCourseGalleryItem,
  setPageSeo,
} from './utils.js';
import {
  attachImageFallbacks,
  createLightbox,
  initAnimatedStats,
  mountEnquiryForm,
  mountHeroVideo,
  mountPublicShell,
  renderAssetSlot,
  renderCourseCard,
  renderCourseVisual,
  renderLatestVideos,
  renderWaveDivider,
  renderWhatStudentsBuildSection,
} from './components.js';

const STEP_ICON_NAMES = ['compass', 'calendar-check', 'play-circle', 'award'];

const CLASS_TABS = [
  { id: 'all', label: 'All Classes', classes: [] },
  { id: '3-5', label: 'Classes 3–5', classes: [3, 4, 5] },
  { id: '6-8', label: 'Classes 6–8', classes: [6, 7, 8] },
  { id: '9-10', label: 'Classes 9–10', classes: [9, 10] },
  { id: '11-12', label: 'Classes 11–12', classes: [11, 12] },
];

const CLASS_GROUPS = [
  { id: '3-5', label: 'Classes 3–5', classes: [3, 4, 5], defaultClass: '3' },
  { id: '6-8', label: 'Classes 6–8', classes: [6, 7, 8], defaultClass: '6' },
  { id: '9-10', label: 'Classes 9–10', classes: [9, 10], defaultClass: '9' },
  { id: '11-12', label: 'Classes 11–12', classes: [11, 12], defaultClass: '11' },
];

const state = {
  courses: [],
  gallery: [],
  testimonials: [],
  videos: [],
  loading: true,
  error: null,
  selectedClass: '',
  selectedInterest: '',
  activeClassTab: 'all',
  activeClassGroupId: '3-5',
  reviewIndex: 0,
  openFaqIndex: 0,
  finalFormType: 'General',
};

setPageSeo({
  title: 'Topper Shiksha – Empowering Young Minds',
  description:
    'We are a leading skill training institute with interactive teaching methods and skill-focused approach that ensures every student excels in academics and beyond.',
});

mountPublicShell({
  currentPath: '/',
  onBookTrial: () => {
    window.location.href = buildEnrolUrl({ type: 'free-trial' });
  },
});

const main = document.getElementById('main-content');
const lightbox = createLightbox();
let enquiryController = null;

function renderStaticHomeLayout() {
  main.innerHTML = `
    <!-- 1. HERO (DARK) — Soft ambient glows, yellow-underlined headline word, tilted video frame & floating Robot + Maths badges -->
    <section class="relative overflow-hidden bg-background text-ink">
      <div aria-hidden="true" class="pointer-events-none absolute -top-28 -right-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl"></div>
      <div aria-hidden="true" class="pointer-events-none absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-accent/10 blur-3xl"></div>

      <div class="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-12 sm:pt-16 sm:pb-14 lg:pt-20 lg:pb-16">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div class="lg:col-span-6 flex flex-col">
            <p class="text-sm sm:text-base font-semibold text-accent tracking-wide">
              Skill Training Institute · Classes 3 to 12 · Ages 8–18 yrs
            </p>

            <h1 class="mt-3 text-[clamp(2.75rem,6vw,4.6rem)] font-bold leading-[1.03] tracking-tight text-ink">
              Empowering Young
              <span class="relative inline-block text-ink">
                <span class="relative z-10">Minds</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 18"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  preserveAspectRatio="none"
                  class="absolute left-0 -bottom-1.5 w-full h-3.5 sm:h-4 text-primary pointer-events-none"
                >
                  <path
                    d="M3 13C55 4 140 2 217 11"
                    stroke="currentColor"
                    stroke-width="6"
                    stroke-linecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p class="mt-5 text-base sm:text-lg text-ink-muted leading-relaxed max-w-[52ch]">
              Hands-on live classes that help school students build real projects and confidence.
            </p>

            <div class="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
              <a href="${escapeHtml(buildEnrolUrl({ type: 'free-trial' }))}" class="btn-primary min-h-[50px] px-7 text-base">
                ${icon('calendar-check', 'h-4 w-4 shrink-0')}
                <span>Book a free trial</span>
              </a>

              <button type="button" data-scroll-courses class="btn-secondary min-h-[50px] px-6 text-base">
                <span>Find a course</span>
                ${icon('arrow-right', 'h-4 w-4 shrink-0')}
              </button>

              <a
                href="/contact"
                class="inline-flex items-center justify-center gap-2 min-h-[50px] px-5 rounded-lg border border-rule bg-transparent text-ink font-semibold text-base leading-tight whitespace-nowrap hover:border-primary/60 hover:text-primary active:scale-[0.98] transition-all duration-150 cursor-pointer"
              >
                ${icon('phone', 'h-4 w-4 shrink-0')}
                <span>Contact Us</span>
              </a>
            </div>

            <p class="mt-6 text-sm text-ink-muted">
              Live online &amp; campus batches · Project-based certificate on completion
            </p>
          </div>

          <!-- Right column: Tilted rounded video frame with Robot & Maths floating badges only (no Code badge) -->
          <div class="lg:col-span-6 relative px-2 sm:px-6 lg:px-4 pt-6 pb-8 lg:py-8">
            <div
              aria-hidden="true"
              class="badge-float-1 absolute top-0 left-2 sm:left-3 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-surface text-ink shadow-soft border border-rule"
            >
              <span class="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-accent-tint border border-accent-border text-accent shrink-0">
                ${icon('bot', 'h-4 w-4')}
              </span>
              <span class="text-sm font-bold leading-none">Robot</span>
            </div>

            <div
              aria-hidden="true"
              class="badge-float-2 absolute top-2 sm:-top-1 right-2 sm:right-3 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-surface text-ink shadow-soft border border-rule"
            >
              <span class="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary-tint border border-primary/35 text-primary shrink-0">
                ${icon('calculator', 'h-4 w-4')}
              </span>
              <span class="text-sm font-bold leading-none">Maths</span>
            </div>

            <div class="relative z-10 w-full rounded-[28px] p-2 sm:p-2.5 bg-surface border border-rule glow-accent transition-transform duration-300 lg:rotate-[2.5deg] lg:hover:rotate-0 motion-reduce:rotate-0">
              <div class="rounded-[20px] overflow-hidden" id="home-hero-video"></div>
            </div>

            <p class="mt-4 text-sm text-ink-muted text-center">
              Inside our live interactive student sessions
            </p>
          </div>
        </div>

        <!-- Quick course finder -->
        <div class="mt-10 lg:mt-12 rounded-2xl bg-surface text-ink border border-rule p-5 sm:p-6 shadow-soft">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-end">
            <div class="lg:col-span-3">
              <h2 class="text-xl font-bold text-ink leading-tight">Quick course finder</h2>
              <p class="mt-1 text-sm text-ink-muted">Filter by class and interest</p>
            </div>

            <div class="lg:col-span-4">
              <label for="hero-class-picker" class="block text-sm font-semibold text-ink mb-1.5">
                Child’s class
              </label>
              <select
                id="hero-class-picker"
                class="w-full min-h-[48px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium"
              >
                <option value="">Any class (3–12)</option>
                ${CLASS_OPTIONS.map(
                  (cls) => `<option value="${escapeHtml(cls.value)}">${escapeHtml(cls.label)}</option>`
                ).join('')}
              </select>
            </div>

            <div class="lg:col-span-4">
              <label for="hero-interest-picker" class="block text-sm font-semibold text-ink mb-1.5">
                Interest area
              </label>
              <select
                id="hero-interest-picker"
                class="w-full min-h-[48px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium"
              >
                <option value="">Any interest</option>
                ${INTEREST_OPTIONS.map(
                  (interest) => `<option value="${escapeHtml(interest)}">${escapeHtml(interest)}</option>`
                ).join('')}
              </select>
            </div>

            <div class="lg:col-span-1 flex lg:justify-end" id="hero-picker-action"></div>
          </div>

          <div id="hero-picker-results" aria-live="polite"></div>
        </div>
      </div>
    </section>

    <!-- CLASSES SECTION -->
    <section id="classes" class="py-14 lg:py-20 bg-background text-ink border-t border-rule scroll-mt-20">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div class="max-w-2xl">
            <p class="text-sm font-semibold text-accent uppercase tracking-wide">Classes</p>
            <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">Courses by class group</h2>
          </div>
          <div id="home-classes-tabs" role="tablist" aria-label="Choose a class group" class="flex flex-wrap items-center gap-2"></div>
        </div>
        <div id="home-classes-panel" class="mt-8"></div>
      </div>
    </section>

    <!-- 2. STATS BAND -->
    <section aria-label="Institute reach" class="bg-tint text-ink border-y border-rule">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 text-center">
          ${TRUST_STATS.map(
            (stat, idx) => `
            <div class="${
              idx > 0
                ? 'sm:border-l sm:border-rule pt-6 sm:pt-0 border-t sm:border-t-0 border-rule'
                : ''
            }">
              <p class="font-[var(--font-heading)] text-4xl sm:text-5xl lg:text-6xl font-bold text-primary leading-none">
                <span data-animated-stat="${escapeHtml(stat.value)}" class="tabular-nums">${escapeHtml(stat.value)}</span>
              </p>
              <p class="mt-2 text-base sm:text-lg font-semibold text-ink">${escapeHtml(stat.label)}</p>
              ${stat.note ? `<p class="text-sm text-ink-muted">${escapeHtml(stat.note)}</p>` : ''}
            </div>
          `
          ).join('')}
        </div>
      </div>
    </section>

    ${renderWaveDivider('#121219', '#F4F5F9')}

    <!-- 3. ENROLL YOUR CHILD (LIGHT VARIETY SECTION) -->
    <section class="py-16 lg:py-20 bg-light-bg text-light-ink">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div class="lg:col-span-6">
            <p class="text-sm font-semibold text-light-muted uppercase tracking-wide">Start Learning</p>
            <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-light-ink leading-tight">Enroll Your Child</h2>
            <p class="mt-4 text-base sm:text-lg text-light-muted leading-relaxed max-w-[46ch]">
              Fun, guided live sessions for Classes 3 to 12.
            </p>

            <ul class="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-[520px]">
              <li class="flex items-center gap-2.5 rounded-xl bg-light-surface border border-light-rule px-3.5 py-2.5 text-sm font-semibold text-light-ink">
                ${icon('users', 'h-4 w-4 text-light-ink shrink-0')}
                <span>Live classes</span>
              </li>
              <li class="flex items-center gap-2.5 rounded-xl bg-light-surface border border-light-rule px-3.5 py-2.5 text-sm font-semibold text-light-ink">
                ${icon('wrench', 'h-4 w-4 text-light-ink shrink-0')}
                <span>Hands-on builds</span>
              </li>
              <li class="flex items-center gap-2.5 rounded-xl bg-light-surface border border-light-rule px-3.5 py-2.5 text-sm font-semibold text-light-ink">
                ${icon('award', 'h-4 w-4 text-light-ink shrink-0')}
                <span>Certified</span>
              </li>
            </ul>

            <div class="mt-8 flex flex-wrap items-center gap-4">
              <a href="/enroll" class="btn-primary min-h-[48px] focus-visible:outline-light-ink">
                <span>Enroll now</span>
                ${icon('arrow-right', 'h-4 w-4')}
              </a>
            </div>
          </div>

          <div class="lg:col-span-6 flex items-center justify-center">
            <div class="rounded-2xl bg-light-surface border border-light-rule p-3 shadow-sm">
              <img
                src="/images/home-illustration.svg"
                alt="A friendly robot with books, code and maths symbols"
                width="800"
                height="600"
                loading="lazy"
                class="w-full max-w-[520px] h-auto rounded-xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    ${renderWaveDivider('#F4F5F9', '#0B0B0F', true)}

    <!-- 4. COURSES WITH "CHOOSE YOUR CLASS" TABS (DARK) -->
    <section id="courses" class="py-16 lg:py-24 bg-background scroll-mt-20">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div class="max-w-2xl">
            <p class="text-sm font-semibold text-accent uppercase tracking-wide">Curriculum</p>
            <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
              Skill courses built for school students
            </h2>
            <p class="mt-2 text-base text-ink-muted leading-relaxed">
              Pick a class below to explore matching skill tracks.
            </p>
          </div>
          <a
            href="/courses"
            class="inline-flex items-center gap-2 min-h-[44px] text-base font-semibold text-ink underline underline-offset-4 hover:text-ink-soft shrink-0 self-start sm:self-end"
          >
            <span>Filter all courses</span>
            ${icon('arrow-right', 'h-4 w-4')}
          </a>
        </div>

        <div class="mb-10">
          <p class="text-sm font-bold text-ink mb-3">Choose your class</p>
          <div
            role="tablist"
            aria-label="Filter courses by school class"
            id="home-class-tabs"
            class="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-tint border border-rule w-fit max-w-full"
          ></div>
          <p id="home-courses-count" class="mt-3 text-sm font-semibold text-ink-muted tabular-nums" aria-live="polite"></p>
        </div>

        <div id="home-courses-grid"></div>

        <div class="mt-12 rounded-2xl bg-surface border border-rule p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div class="flex items-start gap-4">
            ${icon('sun', 'h-6 w-6 text-accent shrink-0 mt-1')}
            <div>
              <h3 class="text-2xl font-bold text-ink leading-snug">School-holiday Summer Camp</h3>
              <p class="mt-1 text-base text-ink-muted">
                Short 10–12 day holiday workshops packed with fun projects.
              </p>
            </div>
          </div>
          <a href="/summer-camp" class="btn-primary min-h-[48px] shrink-0">
            <span>View Summer Camp</span>
            ${icon('arrow-right', 'h-4 w-4')}
          </a>
        </div>
      </div>
    </section>

    ${renderWaveDivider('#0B0B0F', '#121219')}

    <!-- 5. WHAT STUDENTS BUILD (DARK TINT) -->
    ${renderWhatStudentsBuildSection()}

    ${renderWaveDivider('#121219', '#F4F5F9', true)}

    <!-- 6. SIMPLIFIED CERTIFICATE SECTION (LIGHT VARIETY SECTION) -->
    <section id="why-us" class="py-16 lg:py-24 bg-light-bg text-light-ink scroll-mt-20">
      <span id="certificate" class="sr-only" aria-hidden="true"></span>
      <div class="max-w-[1080px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div class="lg:col-span-6 order-2 lg:order-1">
            <div class="rounded-2xl overflow-hidden border border-light-rule bg-light-surface shadow-sm">
              ${renderAssetSlot({
                src: SITE_INFO.certificateImage,
                alt: SITE_INFO.certificateImageAlt,
                label: 'Course Certificate',
                aspectClassName: 'aspect-[828/585]',
                fit: 'contain',
              })}
            </div>
          </div>

          <div class="lg:col-span-6 order-1 lg:order-2">
            <div class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-light-surface border border-light-rule text-light-ink mb-4">
              ${icon('award', 'h-6 w-6')}
            </div>
            <h2 class="text-3xl sm:text-4xl font-bold text-light-ink leading-tight">
              Verified Completion Certificate
            </h2>
            <p class="mt-3 text-base sm:text-lg text-light-muted leading-relaxed max-w-[42ch]">
              Every student earns a certificate after completing their final project.
            </p>
          </div>
        </div>
      </div>
    </section>

    ${renderWaveDivider('#F4F5F9', '#121219')}

    <!-- 7. 4-STEP TIMELINE (DARK TINT) -->
    <section class="py-16 lg:py-24 bg-tint text-ink">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="max-w-2xl mb-12">
          <p class="text-sm font-semibold text-accent uppercase tracking-wide">How it works</p>
          <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
            Four simple steps from enquiry to certificate
          </h2>
        </div>

        <div class="relative">
          <div aria-hidden="true" class="hidden lg:block absolute top-6 left-6 right-6 h-0.5 bg-rule"></div>
          <div aria-hidden="true" class="lg:hidden absolute top-6 bottom-6 left-6 w-0.5 bg-rule"></div>

          <ol class="relative grid grid-cols-1 lg:grid-cols-4 gap-8">
            ${HOW_IT_WORKS_STEPS.map(
              (step, idx) => `
              <li class="relative flex lg:flex-col gap-5 lg:gap-4">
                <div class="relative z-10 inline-flex items-center gap-2 shrink-0">
                  <span class="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-primary text-on-accent font-[var(--font-heading)] text-lg font-bold tabular-nums shadow-soft">
                    ${escapeHtml(step.number)}
                  </span>
                  <span class="hidden lg:inline-flex items-center justify-center h-10 w-10 rounded-xl bg-accent-tint border border-accent-border text-accent">
                    ${icon(STEP_ICON_NAMES[idx % STEP_ICON_NAMES.length], 'h-5 w-5')}
                  </span>
                </div>
                <div>
                  <h3 class="text-xl font-bold text-ink leading-snug">${escapeHtml(step.title)}</h3>
                  <p class="mt-1.5 text-sm sm:text-base text-ink-muted leading-relaxed line-clamp-2">
                    ${escapeHtml(step.description)}
                  </p>
                </div>
              </li>
            `
            ).join('')}
          </ol>
        </div>
      </div>
    </section>

    ${renderWaveDivider('#121219', '#0B0B0F', true)}

    <!-- 8. REVIEWS SLIDER (DARK) — Approved Firestore reviews only -->
    <section id="reviews" class="py-16 lg:py-24 bg-background scroll-mt-20">
      <div class="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div class="max-w-2xl">
            <p class="text-sm font-semibold text-accent uppercase tracking-wide">Students Feedback</p>
            <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
              Hear From Our Students
            </h2>
            <p class="mt-3 text-base sm:text-lg text-ink-muted leading-relaxed">
              Real stories and growth from our young learners.
            </p>
          </div>

          <div class="rounded-2xl bg-surface border border-primary/35 px-6 py-5 glow-primary shrink-0 md:text-right">
            <p class="font-[var(--font-heading)] text-5xl sm:text-6xl font-bold text-primary leading-none">
              <span data-animated-stat="99%" class="tabular-nums">99%</span>
            </p>
            <p class="mt-2 text-sm sm:text-base font-semibold text-ink-muted max-w-[200px]">
              Students complete the course successfully
            </p>
          </div>
        </div>

        <div id="home-reviews-area"></div>
      </div>
    </section>

    ${renderWaveDivider('#0B0B0F', '#121219')}

    <!-- 9. GALLERY (DARK TINT) -->
    <section id="gallery" class="py-16 lg:py-24 bg-tint text-ink scroll-mt-20">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="max-w-2xl mb-12">
          <p class="text-sm font-semibold text-accent uppercase tracking-wide">Gallery</p>
          <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
            Student Certificates &amp; Moments
          </h2>
          <p class="mt-2 text-base text-ink-muted">Tap any photo to view it full screen.</p>
        </div>

        <div id="home-gallery-area"></div>
      </div>
    </section>

    ${renderWaveDivider('#121219', '#0B0B0F', true)}

    <!-- 10. LATEST VIDEOS (DARK) -->
    <section id="videos" class="py-16 lg:py-24 bg-background scroll-mt-20"></section>

    ${renderWaveDivider('#0B0B0F', '#121219')}

    <!-- 11. FAQ (DARK TINT) -->
    <section id="faq" class="py-16 lg:py-24 bg-tint text-ink scroll-mt-20">
      <div class="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="mb-12">
          <p class="text-sm font-semibold text-accent uppercase tracking-wide">FAQ</p>
          <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
            Frequently asked questions
          </h2>
        </div>

        <div id="home-faq-list" class="bg-surface text-ink rounded-2xl border border-rule divide-y divide-rule shadow-soft"></div>
      </div>
    </section>

    ${renderWaveDivider('#121219', '#0B0B0F', true)}

    <!-- 12. FINAL ENQUIRY FORM (DARK) -->
    <section id="enquire" class="py-16 lg:py-24 bg-background scroll-mt-20">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div class="lg:col-span-5">
            <p class="text-sm font-semibold text-accent uppercase tracking-wide">Get started</p>
            <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
              Book a quick parent enquiry call
            </h2>
            <p class="mt-3 text-base text-ink-muted leading-relaxed">
              Pick a preferred time for a quick call or a free live trial class.
            </p>

            <div class="mt-6 flex flex-wrap items-center gap-3">
              <button type="button" data-final-trial class="btn-primary min-h-[48px]">
                ${icon('calendar-check', 'h-4 w-4 shrink-0')}
                <span>Book a free trial</span>
              </button>
              <button
                type="button"
                data-final-general
                class="hidden min-h-[44px] px-2 text-sm font-semibold text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
              >
                Switch to general enquiry
              </button>
            </div>

            <div class="mt-8 space-y-4 border-t border-rule pt-6">
              <a
                href="${escapeHtml(SITE_INFO.phoneHref)}"
                class="flex items-center gap-4 text-ink hover:text-primary min-h-[48px] transition-colors"
              >
                <span class="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-surface border border-rule text-accent shrink-0">
                  ${icon('phone', 'h-5 w-5')}
                </span>
                <div>
                  <p class="text-sm text-ink-muted">Call admissions</p>
                  <p class="text-base font-bold tabular-nums">${escapeHtml(SITE_INFO.phoneDisplay)}</p>
                </div>
              </a>

              <a
                href="${escapeHtml(buildWhatsAppUrl())}"
                target="_blank"
                rel="noopener noreferrer"
                class="flex items-center gap-4 text-ink hover:text-success min-h-[48px] transition-colors"
              >
                <span class="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-success-tint border border-success/30 text-success shrink-0">
                  ${icon('message-circle', 'h-5 w-5')}
                </span>
                <div>
                  <p class="text-sm text-ink-muted">Prefer WhatsApp?</p>
                  <p class="text-base font-bold">Start a WhatsApp chat</p>
                </div>
              </a>
            </div>
          </div>

          <div id="enquire-form-wrap" class="lg:col-span-7"></div>
        </div>
      </div>
    </section>
  `;

  mountHeroVideo(document.getElementById('home-hero-video'));
  initAnimatedStats(main);
  attachImageFallbacks(main);

  // Scroll to courses button
  main.querySelector('[data-scroll-courses]')?.addEventListener('click', () => {
    const el = document.getElementById('courses');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.location.href = '/courses';
  });

  // Student build showcase lightbox
  main.querySelectorAll('[data-build-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.buildIndex || 0);
      lightbox.open(STUDENT_BUILD_ITEMS, idx);
    });
  });

  // Quick finder controls
  const classPicker = document.getElementById('hero-class-picker');
  const interestPicker = document.getElementById('hero-interest-picker');
  classPicker?.addEventListener('change', () => {
    state.selectedClass = classPicker.value;
    renderQuickFinder();
  });
  interestPicker?.addEventListener('change', () => {
    state.selectedInterest = interestPicker.value;
    renderQuickFinder();
  });

  // Final enquiry toggle
  const finalTrialBtn = main.querySelector('[data-final-trial]');
  const finalGeneralBtn = main.querySelector('[data-final-general]');
  finalTrialBtn?.addEventListener('click', () => {
    state.finalFormType = 'Free trial';
    finalGeneralBtn?.classList.remove('hidden');
    enquiryController?.setEnquiryType(
      'Free trial',
      'Book a free trial class',
      'Two quick steps to request a free live trial slot.',
      'Book a free trial'
    );
    document.getElementById('enquire-form-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  finalGeneralBtn?.addEventListener('click', () => {
    state.finalFormType = 'General';
    finalGeneralBtn.classList.add('hidden');
    enquiryController?.setEnquiryType(
      'General',
      'Send a quick enquiry',
      'Two quick steps to get matching batch timings.',
      'Submit enquiry'
    );
  });

  enquiryController = mountEnquiryForm(document.getElementById('enquire-form-wrap'), {
    courses: state.courses,
    enquiryType: 'General',
    heading: 'Send a quick enquiry',
    subtext: 'Two quick steps to get matching batch timings.',
    submitLabel: 'Submit enquiry',
  });

  renderQuickFinder();
  renderClassesSection();
  renderCoursesSection();
  renderReviewsSection();
  renderGallerySection();
  renderLatestVideos(document.getElementById('videos'), state);
  renderFaqs();
}

function renderClassesSection() {
  const tabsEl = document.getElementById('home-classes-tabs');
  const panelEl = document.getElementById('home-classes-panel');
  if (!tabsEl || !panelEl) return;

  const activeGroup =
    CLASS_GROUPS.find((group) => group.id === state.activeClassGroupId) || CLASS_GROUPS[0];

  tabsEl.innerHTML = CLASS_GROUPS.map((group) => {
    const isSelected = activeGroup.id === group.id;
    return `
      <button
        type="button"
        role="tab"
        id="classes-tab-${escapeHtml(group.id)}"
        data-class-group-tab="${escapeHtml(group.id)}"
        aria-selected="${String(isSelected)}"
        aria-controls="classes-panel-${escapeHtml(group.id)}"
        class="min-h-[44px] px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap border transition-all duration-150 cursor-pointer ${
          isSelected
            ? 'bg-primary text-on-accent border-primary shadow-soft'
            : 'bg-surface text-ink border-rule hover:border-primary/50 hover:text-primary'
        }"
      >
        ${escapeHtml(group.label)}
      </button>
    `;
  }).join('');

  tabsEl.querySelectorAll('[data-class-group-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeClassGroupId = btn.dataset.classGroupTab;
      renderClassesSection();
    });
  });

  const groupCourses = state.courses.filter(
    (course) => Array.isArray(course.classes) && course.classes.some((cls) => activeGroup.classes.includes(cls))
  );

  if (state.loading) {
    panelEl.innerHTML = `
      <div role="tabpanel" id="classes-panel-${escapeHtml(activeGroup.id)}" aria-labelledby="classes-tab-${escapeHtml(activeGroup.id)}" class="menu-open-anim rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
        Loading courses...
      </div>
    `;
    return;
  }

  if (groupCourses.length === 0) {
    panelEl.innerHTML = `
      <div role="tabpanel" id="classes-panel-${escapeHtml(activeGroup.id)}" aria-labelledby="classes-tab-${escapeHtml(activeGroup.id)}" class="menu-open-anim rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
        No courses available for ${escapeHtml(activeGroup.label)} right now.
      </div>
    `;
    return;
  }

  panelEl.innerHTML = `
    <div role="tabpanel" id="classes-panel-${escapeHtml(activeGroup.id)}" aria-labelledby="classes-tab-${escapeHtml(activeGroup.id)}" class="menu-open-anim grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
      ${groupCourses
        .map((course) => {
          const detailHref = `/courses/${encodeURIComponent(course.slug)}`;
          const registerHref = buildEnrolUrl({
            courseSlug: course.slug,
            childClass: activeGroup.defaultClass,
          });
          const shortDescription = (course.outcomeSummary || course.overview || '').trim();
          const ageLabel = getAgeGroupLabel(course.classes, course.classRange);

          return `
            <article class="group flex flex-col h-full rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/50 hover:shadow-soft-hover motion-reduce:hover:translate-y-0">
              <a
                href="${escapeHtml(detailHref)}"
                class="block w-full text-left overflow-hidden bg-tint"
                aria-label="${escapeHtml(`View ${course.title} details`)}"
              >
                <div class="transition-transform duration-300 ease-out group-hover:scale-[1.05] motion-reduce:group-hover:scale-100">
                  ${renderCourseVisual(course, 'aspect-[4/3]')}
                </div>
              </a>
              <div class="flex flex-1 flex-col p-6">
                <p class="text-sm font-semibold text-accent tabular-nums">
                  <span>${escapeHtml(course.classRange || '')}</span>
                  ${
                    ageLabel
                      ? `<span aria-hidden="true" class="mx-1.5 text-ink-muted">·</span><span class="text-ink-muted">${escapeHtml(ageLabel)}</span>`
                      : ''
                  }
                </p>
                <h3 class="mt-2 text-2xl font-bold text-ink leading-snug">${escapeHtml(course.title)}</h3>
                ${
                  shortDescription
                    ? `<p class="mt-2 text-sm sm:text-[15px] text-ink-muted leading-relaxed line-clamp-2 flex-1">${escapeHtml(shortDescription)}</p>`
                    : '<div class="flex-1"></div>'
                }
                <div class="mt-6 pt-4 border-t border-rule flex items-center gap-2.5">
                  <a href="${escapeHtml(detailHref)}" class="btn-secondary flex-1 min-h-[44px] px-3.5 text-sm">
                    <span>View details</span>
                    ${icon('arrow-right', 'h-4 w-4 shrink-0')}
                  </a>
                  <a href="${escapeHtml(registerHref)}" class="btn-primary flex-1 min-h-[44px] px-3.5 text-sm">
                    Register
                  </a>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  attachImageFallbacks(panelEl);
}

function renderQuickFinder() {
  const actionEl = document.getElementById('hero-picker-action');
  const resultsEl = document.getElementById('hero-picker-results');
  if (!actionEl || !resultsEl) return;

  const hasPickerInput = Boolean(state.selectedClass || state.selectedInterest);
  if (hasPickerInput) {
    actionEl.innerHTML = `
      <button type="button" data-picker-reset class="min-h-[48px] px-3 text-sm font-semibold text-ink-muted hover:text-ink underline underline-offset-4 whitespace-nowrap">
        Reset
      </button>
    `;
    actionEl.querySelector('[data-picker-reset]')?.addEventListener('click', () => {
      state.selectedClass = '';
      state.selectedInterest = '';
      const cp = document.getElementById('hero-class-picker');
      const ip = document.getElementById('hero-interest-picker');
      if (cp) cp.value = '';
      if (ip) ip.value = '';
      renderQuickFinder();
    });
  } else {
    actionEl.innerHTML = `
      <a href="/courses" class="inline-flex items-center min-h-[48px] px-3 text-sm font-semibold text-primary hover:text-primary-hover underline underline-offset-4 whitespace-nowrap">
        All
      </a>
    `;
    resultsEl.innerHTML = '';
    return;
  }

  const clsNum = state.selectedClass ? Number(state.selectedClass) : null;
  const matching = state.courses.filter((course) => {
    const classOk = clsNum ? (course.classes || []).includes(clsNum) : true;
    const interestOk = state.selectedInterest ? course.interest === state.selectedInterest : true;
    return classOk && interestOk;
  });

  if (matching.length > 0) {
    resultsEl.innerHTML = `
      <div class="mt-5 pt-4 border-t border-rule">
        <p class="text-sm font-semibold text-success-dark mb-3 tabular-nums">
          ${matching.length} matching ${matching.length === 1 ? 'course' : 'courses'} found
        </p>
        <ul class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${matching
            .map((course) => {
              const age = getAgeGroupLabel(course.classes, course.classRange);
              const detailHref = `/courses/${encodeURIComponent(course.slug)}`;
              const enrolHref = buildEnrolUrl({
                courseSlug: course.slug,
                childClass: state.selectedClass || undefined,
              });
              return `
                <li class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3.5 rounded-xl bg-tint border border-rule">
                  <div class="min-w-0">
                    <p class="text-base font-bold text-ink truncate">${escapeHtml(course.title)}</p>
                    <p class="text-sm text-ink-muted tabular-nums">
                      ${escapeHtml(course.classRange || '')}${age ? ` · ${escapeHtml(age)}` : ''} · ${escapeHtml(course.sessionsLabel || '')}
                    </p>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <a href="${escapeHtml(detailHref)}" class="inline-flex items-center min-h-[40px] px-2 text-sm font-semibold text-ink underline underline-offset-4 whitespace-nowrap">
                      View Details
                    </a>
                    <a href="${escapeHtml(enrolHref)}" class="btn-primary min-h-[40px] px-3.5 text-sm">
                      Enquire
                    </a>
                  </div>
                </li>
              `;
            })
            .join('')}
        </ul>
      </div>
    `;
  } else {
    resultsEl.innerHTML = `
      <div class="mt-5 pt-4 border-t border-rule">
        <p class="text-base text-ink-muted">
          No exact match. <a href="/courses" class="font-semibold text-ink underline underline-offset-4">Browse all courses</a>.
        </p>
      </div>
    `;
  }
}

function renderCoursesSection() {
  const tabsEl = document.getElementById('home-class-tabs');
  const countEl = document.getElementById('home-courses-count');
  const gridEl = document.getElementById('home-courses-grid');
  if (!tabsEl || !countEl || !gridEl) return;

  const activeTabObj = CLASS_TABS.find((t) => t.id === state.activeClassTab) || CLASS_TABS[0];
  tabsEl.innerHTML = CLASS_TABS.map((tab) => {
    const isActive = tab.id === state.activeClassTab;
    return `
      <button
        type="button"
        role="tab"
        data-class-tab="${escapeHtml(tab.id)}"
        aria-selected="${String(isActive)}"
        class="min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all duration-150 cursor-pointer ${
          isActive ? 'bg-primary text-on-accent shadow-soft' : 'text-ink hover:bg-surface'
        }"
      >
        ${escapeHtml(tab.label)}
      </button>
    `;
  }).join('');

  tabsEl.querySelectorAll('[data-class-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeClassTab = btn.dataset.classTab || 'all';
      renderCoursesSection();
    });
  });

  const filtered =
    activeTabObj.id === 'all' || !activeTabObj.classes.length
      ? state.courses
      : state.courses.filter((c) => (c.classes || []).some((cls) => activeTabObj.classes.includes(Number(cls))));

  if (!state.loading && !state.error && state.courses.length > 0) {
    countEl.textContent =
      activeTabObj.id === 'all'
        ? `Showing all ${filtered.length} courses`
        : `Showing ${filtered.length} suitable ${filtered.length === 1 ? 'course' : 'courses'} for ${activeTabObj.label}`;
  } else {
    countEl.textContent = '';
  }

  if (state.error) {
    gridEl.innerHTML = `<div class="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error font-semibold">${escapeHtml(state.error)}</div>`;
  } else if (state.loading) {
    gridEl.innerHTML = `<div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">Loading courses...</div>`;
  } else if (filtered.length > 0) {
    gridEl.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">${filtered.map(renderCourseCard).join('')}</div>`;
    attachImageFallbacks(gridEl);
  } else if (state.courses.length > 0) {
    gridEl.innerHTML = `
      <div class="rounded-2xl bg-surface border border-rule p-10 text-center shadow-soft">
        <p class="text-lg font-bold text-ink">No courses listed specifically for ${escapeHtml(activeTabObj.label)}</p>
        <button type="button" data-reset-tab class="mt-4 btn-primary min-h-[44px]">Show all courses</button>
      </div>
    `;
    gridEl.querySelector('[data-reset-tab]')?.addEventListener('click', () => {
      state.activeClassTab = 'all';
      renderCoursesSection();
    });
  } else {
    gridEl.innerHTML = `<div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">Courses coming soon</div>`;
  }
}

function renderReviewsSection() {
  const area = document.getElementById('home-reviews-area');
  if (!area) return;

  const list = state.testimonials || [];
  if (state.loading) {
    area.innerHTML = `<div class="rounded-2xl bg-surface border border-rule p-8 text-center text-ink-muted">Loading approved reviews...</div>`;
    return;
  }
  if (!list.length) {
    area.innerHTML = state.error
      ? `<div class="rounded-2xl bg-surface border border-error/40 p-8 text-center text-error font-semibold">${escapeHtml(state.error)}</div>`
      : `<div class="rounded-2xl bg-surface border border-rule p-8 text-center text-ink-muted">Reviews coming soon</div>`;
    return;
  }

  const safeIdx = state.reviewIndex % list.length;
  const activeReview = list[safeIdx];

  area.innerHTML = `
    ${
      list.length > 1
        ? `
        <div class="flex items-center justify-end gap-2 mb-4">
          <button
            type="button"
            data-review-prev
            aria-label="Previous review"
            class="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-rule bg-surface text-ink hover:bg-tint active:scale-[0.96] transition-all"
          >
            ${icon('chevron-left', 'h-5 w-5')}
          </button>
          <span class="min-w-[48px] text-center text-sm font-semibold text-ink tabular-nums">${safeIdx + 1} / ${list.length}</span>
          <button
            type="button"
            data-review-next
            aria-label="Next review"
            class="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-rule bg-surface text-ink hover:bg-tint active:scale-[0.96] transition-all"
          >
            ${icon('chevron-right', 'h-5 w-5')}
          </button>
        </div>
      `
        : ''
    }

    <div class="rounded-2xl bg-surface border border-rule p-6 sm:p-8 shadow-soft" aria-live="polite">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
        ${
          activeReview.image
            ? `
            <div class="md:col-span-5 lg:col-span-4 max-w-[280px] mx-auto md:mx-0 w-full">
              <div class="rounded-2xl overflow-hidden border border-rule bg-tint">
                ${renderAssetSlot({
                  src: activeReview.image,
                  alt: activeReview.imageAlt || activeReview.author,
                  label: activeReview.author,
                  aspectClassName: 'aspect-[4/5]',
                  fit: 'contain',
                })}
              </div>
            </div>
          `
            : ''
        }

        <div class="${activeReview.image ? 'md:col-span-7 lg:col-span-8' : 'md:col-span-12'}">
          <blockquote class="min-h-[120px] sm:min-h-[160px] flex flex-col justify-between">
            <p class="font-[var(--font-heading)] text-xl sm:text-2xl font-semibold text-ink leading-relaxed">
              “${escapeHtml(activeReview.quote || '')}”
            </p>
            <footer class="mt-6 pt-6 border-t border-rule flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p class="text-base font-bold text-ink">${escapeHtml(activeReview.author || '')}</p>
                <p class="text-base text-ink-muted">
                  ${escapeHtml([activeReview.role, activeReview.course, activeReview.city].filter(Boolean).join(' · '))}
                </p>
              </div>
            </footer>
          </blockquote>
        </div>
      </div>

      ${
        list.length > 1
          ? `
          <div class="mt-6 flex items-center gap-2" role="tablist" aria-label="Select review">
            ${list
              .map((_, idx) => {
                const isCurrent = idx === safeIdx;
                return `
                  <button
                    type="button"
                    role="tab"
                    data-review-dot="${idx}"
                    aria-selected="${String(isCurrent)}"
                    aria-label="Show review ${idx + 1} of ${list.length}"
                    class="h-2.5 rounded-lg transition-all duration-150 ${
                      isCurrent ? 'w-8 bg-primary' : 'w-2.5 bg-rule hover:bg-ink-muted'
                    }"
                  ></button>
                `;
              })
              .join('')}
          </div>
        `
          : ''
      }
    </div>
  `;

  attachImageFallbacks(area);
  area.querySelector('[data-review-prev]')?.addEventListener('click', () => {
    state.reviewIndex = (state.reviewIndex - 1 + list.length) % list.length;
    renderReviewsSection();
  });
  area.querySelector('[data-review-next]')?.addEventListener('click', () => {
    state.reviewIndex = (state.reviewIndex + 1) % list.length;
    renderReviewsSection();
  });
  area.querySelectorAll('[data-review-dot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.reviewIndex = Number(btn.dataset.reviewDot || 0);
      renderReviewsSection();
    });
  });
}

function renderGallerySection() {
  const area = document.getElementById('home-gallery-area');
  if (!area) return;

  const visibleGallery = state.gallery.filter((item) => !isCourseGalleryItem(item));

  if (state.loading) {
    area.innerHTML = `<div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">Loading gallery...</div>`;
    return;
  }
  if (visibleGallery.length > 0) {
    area.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        ${visibleGallery
          .map(
            (item, idx) => `
            <button
              type="button"
              data-gallery-idx="${idx}"
              class="group h-full flex flex-col rounded-2xl overflow-hidden bg-surface border border-rule text-left shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-soft-hover motion-reduce:hover:translate-y-0"
            >
              <div class="w-full overflow-hidden bg-ink-deep">
                <div class="transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100">
                  ${renderAssetSlot({
                    src: item.src || '',
                    alt: item.alt || item.title || '',
                    label: item.title || 'Photo',
                    aspectClassName: 'aspect-[5/4]',
                    fit: 'contain',
                    darkSurface: true,
                  })}
                </div>
              </div>
              <div class="p-4">
                <p class="text-sm font-medium text-accent">${escapeHtml(item.category || '')}</p>
                <p class="mt-1 text-base font-bold text-ink">${escapeHtml(item.title || '')}</p>
              </div>
            </button>
          `
          )
          .join('')}
      </div>
    `;
    attachImageFallbacks(area);
    area.querySelectorAll('[data-gallery-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        lightbox.open(visibleGallery, Number(btn.dataset.galleryIdx || 0));
      });
    });
  } else if (state.error) {
    area.innerHTML = `<div class="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error font-semibold">${escapeHtml(state.error)}</div>`;
  } else {
    area.innerHTML = `<div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">Gallery coming soon</div>`;
  }
}

function renderFaqs() {
  const listEl = document.getElementById('home-faq-list');
  if (!listEl) return;

  listEl.innerHTML = HOME_FAQS.map((faq, idx) => {
    const isOpen = state.openFaqIndex === idx;
    return `
      <div>
        <button
          type="button"
          data-faq-idx="${idx}"
          aria-expanded="${String(isOpen)}"
          class="w-full min-h-[60px] px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-background/60 transition-colors"
        >
          <span class="font-[var(--font-heading)] text-lg font-bold text-ink leading-snug">
            ${escapeHtml(faq.question)}
          </span>
          ${icon('chevron-down', `h-5 w-5 text-ink-muted shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180 text-primary' : ''}`)}
        </button>
        ${
          isOpen
            ? `<div class="px-6 pb-6 text-base text-ink-muted leading-relaxed">${escapeHtml(faq.answer)}</div>`
            : ''
        }
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('[data-faq-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.faqIdx);
      state.openFaqIndex = state.openFaqIndex === idx ? null : idx;
      renderFaqs();
    });
  });
}

async function init() {
  renderStaticHomeLayout();

  // Scroll to hash if user navigated directly to /#courses, /#why-us, /#reviews, /#gallery, etc.
  if (window.location.hash) {
    const hashId = window.location.hash.slice(1);
    requestAnimationFrame(() => {
      document.getElementById(hashId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  const data = await loadPublicData();
  state.courses = data.courses;
  state.gallery = data.gallery;
  state.testimonials = data.testimonials;
  state.videos = data.videos;
  state.loading = false;
  state.error = data.error;

  renderQuickFinder();
  renderClassesSection();
  renderCoursesSection();
  renderReviewsSection();
  renderGallerySection();
  renderLatestVideos(document.getElementById('videos'), state);
  enquiryController?.setCourses(state.courses);
}

init();
