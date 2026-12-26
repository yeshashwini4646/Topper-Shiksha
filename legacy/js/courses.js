import { icon } from './icons.js';
import { CLASS_OPTIONS, INTEREST_OPTIONS } from './site-data.js';
import { fetchPublicCourses } from './db.js';
import { buildEnrolUrl, escapeHtml, setPageSeo } from './utils.js';
import { attachImageFallbacks, mountPublicShell, renderCourseCard } from './components.js';
import { formatReadableError } from './firebase.js';

setPageSeo({
  title: 'All Courses – Topper Shiksha Skill Programs for Students',
  description:
    'Filter skill courses by class and interest: Robotics, STEM, Vedic Maths, Python Coding, Design & Animation, and Web Development.',
});

mountPublicShell({
  currentPath: '/courses',
  onBookTrial: () => {
    window.location.href = buildEnrolUrl({ type: 'free-trial' });
  },
});

const main = document.getElementById('main-content');

const state = {
  courses: [],
  loading: true,
  error: null,
  selectedInterest: 'All',
  selectedClass: '',
  query: '',
};

function renderLayout() {
  main.innerHTML = `
    <div class="bg-background min-h-[70vh]">
      <section class="bg-tint border-b border-rule py-16">
        <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <p class="text-sm font-semibold text-accent uppercase tracking-wide">All Courses</p>
          <h1 class="mt-2 text-3xl sm:text-5xl font-bold text-ink leading-tight">
            Find the right skill track
          </h1>
          <p class="mt-4 text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed">
            Pick a class or interest to explore matching skill tracks.
          </p>

          <div class="mt-8 rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft">
            <div class="flex flex-col lg:flex-row lg:items-center gap-4">
              <div class="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0" id="courses-interest-chips"></div>

              <div class="flex flex-col sm:flex-row gap-4 lg:ml-auto">
                <label class="sr-only" for="filter-class">Filter by class</label>
                <select
                  id="filter-class"
                  class="min-h-[44px] px-4 rounded-lg border border-rule bg-background text-ink text-base font-medium sm:w-44"
                >
                  <option value="">All classes</option>
                  ${CLASS_OPTIONS.map(
                    (cls) => `<option value="${escapeHtml(cls.value)}">${escapeHtml(cls.label)}</option>`
                  ).join('')}
                </select>

                <div class="relative sm:w-52">
                  ${icon('search', 'h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none')}
                  <label class="sr-only" for="filter-search">Search courses</label>
                  <input
                    id="filter-search"
                    type="search"
                    placeholder="Search skill..."
                    class="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-rule bg-background text-ink placeholder:text-ink-muted/75 text-base"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="py-16">
        <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex items-center justify-between gap-4 mb-8">
            <p id="courses-result-count" class="text-base font-semibold text-ink-muted tabular-nums"></p>
            <button
              type="button"
              id="courses-reset-btn"
              class="hidden text-base font-semibold text-ink underline underline-offset-4 hover:text-ink-soft min-h-[44px]"
            >
              Reset filters
            </button>
          </div>
          <div id="courses-grid-area"></div>
        </div>
      </section>
    </div>
  `;

  document.getElementById('filter-class')?.addEventListener('change', (e) => {
    state.selectedClass = e.target.value;
    renderResults();
  });

  document.getElementById('filter-search')?.addEventListener('input', (e) => {
    state.query = e.target.value;
    renderResults();
  });

  document.getElementById('courses-reset-btn')?.addEventListener('click', resetFilters);
  renderChips();
  renderResults();
}

function resetFilters() {
  state.selectedInterest = 'All';
  state.selectedClass = '';
  state.query = '';
  const clsEl = document.getElementById('filter-class');
  const searchEl = document.getElementById('filter-search');
  if (clsEl) clsEl.value = '';
  if (searchEl) searchEl.value = '';
  renderChips();
  renderResults();
}

function renderChips() {
  const chipsEl = document.getElementById('courses-interest-chips');
  if (!chipsEl) return;

  chipsEl.innerHTML = `
    ${icon('sliders-horizontal', 'h-4 w-4 text-ink-muted shrink-0')}
    ${['All', ...INTEREST_OPTIONS]
      .map((interest) => {
        const isActive = state.selectedInterest === interest;
        return `
          <button
            type="button"
            data-interest-chip="${escapeHtml(interest)}"
            class="min-h-[44px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-all active:scale-[0.98] ${
              isActive
                ? 'bg-primary text-on-accent'
                : 'bg-tint border border-rule text-ink hover:border-primary/40'
            }"
          >
            ${escapeHtml(interest)}
          </button>
        `;
      })
      .join('')}
  `;

  chipsEl.querySelectorAll('[data-interest-chip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedInterest = btn.dataset.interestChip || 'All';
      renderChips();
      renderResults();
    });
  });
}

function renderResults() {
  const countEl = document.getElementById('courses-result-count');
  const resetBtn = document.getElementById('courses-reset-btn');
  const gridArea = document.getElementById('courses-grid-area');
  if (!countEl || !resetBtn || !gridArea) return;

  const clsNum = state.selectedClass ? Number(state.selectedClass) : null;
  const normalized = state.query.trim().toLowerCase();
  const filtered = state.courses.filter((course) => {
    const interestOk = state.selectedInterest === 'All' || course.interest === state.selectedInterest;
    const classOk = !clsNum || (course.classes || []).map(Number).includes(clsNum);
    const queryOk =
      !normalized ||
      (course.title || '').toLowerCase().includes(normalized) ||
      (course.outcomeSummary || '').toLowerCase().includes(normalized) ||
      (course.interest || '').toLowerCase().includes(normalized);
    return interestOk && classOk && queryOk;
  });

  const hasFilters =
    state.selectedInterest !== 'All' || Boolean(state.selectedClass) || Boolean(state.query.trim());

  countEl.textContent = state.loading
    ? 'Loading courses...'
    : `Showing ${filtered.length} of ${state.courses.length} courses`;
  resetBtn.classList.toggle('hidden', !hasFilters);

  if (state.error) {
    gridArea.innerHTML = `<div class="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error">${escapeHtml(state.error)}</div>`;
  } else if (state.loading) {
    gridArea.innerHTML = `<div class="rounded-2xl bg-surface border border-rule p-12 text-center text-ink-muted">Loading skill courses...</div>`;
  } else if (filtered.length > 0) {
    gridArea.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">${filtered.map(renderCourseCard).join('')}</div>`;
    attachImageFallbacks(gridArea);
  } else {
    gridArea.innerHTML = `
      <div class="rounded-2xl bg-surface border border-rule p-12 text-center shadow-soft">
        <h2 class="text-2xl font-bold text-ink">
          ${state.courses.length === 0 ? 'Courses coming soon' : 'No courses match those filters'}
        </h2>
        <p class="mt-2 text-base text-ink-muted">
          ${
            state.courses.length === 0
              ? 'We are updating our course catalogue. Please check back shortly or message us on WhatsApp.'
              : 'Try picking another class range or clearing your search term.'
          }
        </p>
        ${
          hasFilters
            ? `<button type="button" data-empty-reset class="mt-6 btn-primary min-h-[48px]">Show all courses</button>`
            : ''
        }
      </div>
    `;
    gridArea.querySelector('[data-empty-reset]')?.addEventListener('click', resetFilters);
  }
}

async function init() {
  renderLayout();
  try {
    state.courses = await fetchPublicCourses();
    state.error = null;
  } catch (err) {
    state.error = formatReadableError(err);
  } finally {
    state.loading = false;
    renderResults();
  }
}

init();
