import { icon } from './icons.js';
import {
  ADMIN_EMAIL,
  auth,
  formatAuthError,
  formatReadableError,
  isQuotaExceededError,
  isVerifiedAdmin,
  onAuthStateChanged,
  signInWithGooglePopup,
  signOutUser,
} from './firebase.js';
import {
  fetchAllCoursesAdmin,
  fetchAllEnquiriesAdmin,
  fetchAllRegistrationsAdmin,
  fetchAllTestimonialsAdmin,
  fetchPublicGallery,
  fetchPublicVideos,
} from './db.js';
import { escapeHtml, setPageSeo } from './utils.js';
import { renderAdminOverview } from './admin/overview.js';
import { renderAdminEnquiries } from './admin/enquiries.js';
import { renderAdminRegistrations } from './admin/registrations.js';
import { renderAdminCourses } from './admin/courses.js';
import { renderAdminGallery } from './admin/gallery.js';
import { renderAdminVideos } from './admin/videos.js';
import { renderAdminTestimonials } from './admin/testimonials.js';

setPageSeo({
  title: 'Admin Dashboard – Topper Shiksha',
  description:
    'Authorised admin console for managing Topper Shiksha enquiries, registrations, courses, gallery, and testimonials.',
});

const TABS = [
  { id: 'overview', label: 'Overview', iconName: 'layout-dashboard' },
  { id: 'enquiries', label: 'Enquiries', iconName: 'inbox' },
  { id: 'registrations', label: 'Registrations', iconName: 'clipboard-check' },
  { id: 'courses', label: 'Courses', iconName: 'book-open' },
  { id: 'gallery', label: 'Gallery', iconName: 'images' },
  { id: 'videos', label: 'Videos', iconName: 'video' },
  { id: 'testimonials', label: 'Testimonials', iconName: 'message-square-quote' },
];

const state = {
  authReady: false,
  user: null,
  authError: null,
  signingIn: false,
  tab: 'overview',
  loadingData: false,
  dataError: null,
  enquiries: [],
  registrations: [],
  courses: [],
  gallery: [],
  videos: [],
  testimonials: [],
};

const root = document.getElementById('admin-root');

async function loadAll() {
  if (!isVerifiedAdmin(state.user)) return;
  state.loadingData = true;
  state.dataError = null;
  render();
  try {
    const [enq, reg, crs, gal, vid, tst] = await Promise.all([
      fetchAllEnquiriesAdmin(),
      fetchAllRegistrationsAdmin(),
      fetchAllCoursesAdmin(),
      fetchPublicGallery(),
      fetchPublicVideos(),
      fetchAllTestimonialsAdmin(),
    ]);
    state.enquiries = enq;
    state.registrations = reg;
    state.courses = crs;
    state.gallery = gal;
    state.videos = vid;
    state.testimonials = tst;
  } catch (err) {
    state.dataError = isQuotaExceededError(err)
      ? `Firestore daily quota exceeded (${formatReadableError(err)}).`
      : formatReadableError(err);
  } finally {
    state.loadingData = false;
    render();
  }
}

async function handleSignIn() {
  state.signingIn = true;
  state.authError = null;
  render();
  try {
    await signInWithGooglePopup();
  } catch (err) {
    state.authError = formatAuthError(err);
  } finally {
    state.signingIn = false;
    render();
  }
}

async function handleSignOut() {
  await signOutUser();
  state.enquiries = [];
  state.registrations = [];
  state.courses = [];
  state.gallery = [];
  state.videos = [];
  state.testimonials = [];
  render();
}

function goToTab(tabId) {
  state.tab = tabId;
  render();
}

function renderActiveTab(container) {
  if (state.loadingData && state.enquiries.length === 0 && state.courses.length === 0) {
    container.innerHTML = `
      <div class="rounded-2xl bg-surface border border-rule p-12 text-center text-ink-muted">
        Loading admin dashboard...
      </div>
    `;
    return;
  }

  switch (state.tab) {
    case 'overview':
      renderAdminOverview(container, state, { onGoToTab: goToTab, onRefreshAll: loadAll });
      break;
    case 'enquiries':
      renderAdminEnquiries(container, state.enquiries, { onChanged: loadAll });
      break;
    case 'registrations':
      renderAdminRegistrations(container, state.registrations, state.courses, { onChanged: loadAll });
      break;
    case 'courses':
      renderAdminCourses(container, state.courses, { onChanged: loadAll });
      break;
    case 'gallery':
      renderAdminGallery(container, state.gallery, { onChanged: loadAll });
      break;
    case 'videos':
      renderAdminVideos(container, state.videos, { onChanged: loadAll });
      break;
    case 'testimonials':
      renderAdminTestimonials(container, state.testimonials, { onChanged: loadAll });
      break;
    default:
      renderAdminOverview(container, state, { onGoToTab: goToTab, onRefreshAll: loadAll });
  }
}

function render() {
  if (!state.authReady) {
    root.innerHTML = `
      <div class="min-h-screen bg-background flex items-center justify-center p-6">
        <p class="text-base font-semibold text-ink-muted">Checking sign-in status...</p>
      </div>
    `;
    return;
  }

  if (!state.user) {
    const inIframe = window.self !== window.top;
    root.innerHTML = `
      <div class="min-h-screen bg-tint flex items-center justify-center p-4 sm:p-6">
        <div class="max-w-md w-full rounded-2xl bg-surface border border-rule p-8 shadow-soft text-center">
          <img
            src="/images/logo-white.svg"
            alt="Topper Shiksha"
            class="h-12 w-auto mx-auto mb-5 object-contain"
          />
          <div class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent-tint border border-accent-border text-accent mb-4">
            ${icon('lock', 'h-6 w-6')}
          </div>
          <h1 class="text-3xl font-bold text-ink">Admin Sign In</h1>
          <p class="mt-3 text-base text-ink-muted leading-relaxed">
            Restricted strictly to <strong class="text-ink">${escapeHtml(ADMIN_EMAIL)}</strong>. Access is enforced by Firebase Security Rules.
          </p>

          ${
            state.authError
              ? `<p class="mt-4 flex items-center justify-center gap-2 text-sm text-error font-medium">${icon('alert-circle', 'h-4 w-4 shrink-0')}<span>${escapeHtml(state.authError)}</span></p>`
              : ''
          }

          <button
            type="button"
            data-admin-signin
            ${state.signingIn ? 'disabled' : ''}
            class="mt-6 w-full btn-primary min-h-[52px]"
          >
            ${state.signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}
          </button>

          ${
            inIframe
              ? `
              <p class="mt-3 text-xs text-ink-muted leading-relaxed">
                Pop-up blocked in preview?
                <a href="/admin" target="_blank" rel="noopener noreferrer" class="font-semibold text-primary underline underline-offset-4">
                  Open Admin login in a new tab
                </a>.
              </p>
            `
              : ''
          }

          <a href="/" class="mt-4 inline-flex items-center justify-center text-sm font-semibold text-primary underline underline-offset-4 min-h-[40px]">
            Return to Topper Shiksha website
          </a>
        </div>
      </div>
    `;
    root.querySelector('[data-admin-signin]')?.addEventListener('click', handleSignIn);
    return;
  }

  if (!isVerifiedAdmin(state.user)) {
    root.innerHTML = `
      <div class="min-h-screen bg-tint flex items-center justify-center p-4 sm:p-6">
        <div class="max-w-md w-full rounded-2xl bg-surface border border-error/40 p-8 shadow-soft text-center">
          ${icon('alert-circle', 'h-12 w-12 text-error mx-auto mb-4')}
          <h1 class="text-2xl font-bold text-ink">Access denied</h1>
          <p class="mt-3 text-base text-ink-muted leading-relaxed">
            Signed in as <strong class="text-ink break-all">${escapeHtml(state.user.email || 'unknown')}</strong>. Only the verified
            <strong class="text-ink">${escapeHtml(ADMIN_EMAIL)}</strong> account is authorised to access this dashboard.
          </p>
          <div class="mt-6 flex flex-col gap-3">
            <button type="button" data-admin-signout class="w-full btn-primary">Sign out &amp; switch account</button>
            <a href="/" class="w-full btn-secondary">Back to public site</a>
          </div>
        </div>
      </div>
    `;
    root.querySelector('[data-admin-signout]')?.addEventListener('click', handleSignOut);
    return;
  }

  const newEnqCount = state.enquiries.filter((e) => e.status === 'New').length;

  root.innerHTML = `
    <div class="min-h-screen bg-background">
      <header class="sticky top-0 z-30 bg-nav text-ink border-b border-rule">
        <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <img src="/images/logo-white.svg" alt="Topper Shiksha" class="h-8 w-auto object-contain shrink-0" />
            <span class="font-[var(--font-heading)] text-xl font-bold text-ink">Admin</span>
            <span class="hidden sm:inline-block text-xs font-semibold px-2.5 py-1 rounded-lg bg-surface border border-rule text-ink-muted truncate max-w-[220px]">
              ${escapeHtml(state.user.email || '')}
            </span>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-admin-refresh
              ${state.loadingData ? 'disabled' : ''}
              class="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-lg bg-surface border border-rule text-ink text-sm font-semibold hover:border-primary/50"
            >
              ${icon('refresh-cw', `h-4 w-4 ${state.loadingData ? 'animate-spin' : ''}`)}
              <span class="hidden sm:inline">Refresh</span>
            </button>

            <a
              href="/"
              class="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-surface border border-rule text-ink text-sm font-semibold hover:border-primary/50"
            >
              ${icon('external-link', 'h-4 w-4')}
              <span class="hidden sm:inline">Site</span>
            </a>

            <button
              type="button"
              data-admin-signout
              class="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-button text-on-accent text-sm font-bold hover:bg-button-hover cursor-pointer"
            >
              ${icon('log-out', 'h-4 w-4')}
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <nav aria-label="Admin sections" class="flex items-center gap-2 overflow-x-auto pb-4 mb-6 border-b border-rule">
          ${TABS.map((t) => {
            const active = state.tab === t.id;
            return `
              <button
                type="button"
                data-admin-tab="${escapeHtml(t.id)}"
                class="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-accent'
                    : 'bg-surface border border-rule text-ink hover:border-primary/40'
                }"
              >
                ${icon(t.iconName, 'h-4 w-4')}
                <span>${escapeHtml(t.label)}</span>
                ${
                  t.id === 'enquiries' && newEnqCount > 0
                    ? `<span class="ml-1 px-2 py-0.5 rounded-lg text-xs font-bold tabular-nums ${
                        active
                          ? 'bg-on-accent/15 text-on-accent'
                          : 'bg-accent-tint border border-accent-border text-accent'
                      }">${newEnqCount}</span>`
                    : ''
                }
              </button>
            `;
          }).join('')}
        </nav>

        ${
          state.dataError
            ? `
            <div class="mb-6 rounded-xl bg-error/10 border border-error/40 p-4 flex items-start gap-3 text-error">
              ${icon('alert-circle', 'h-5 w-5 shrink-0 mt-0.5')}
              <p class="text-sm font-semibold">${escapeHtml(state.dataError)}</p>
            </div>
          `
            : ''
        }

        <div id="admin-tab-content"></div>
      </div>
    </div>
  `;

  root.querySelector('[data-admin-refresh]')?.addEventListener('click', loadAll);
  root.querySelector('[data-admin-signout]')?.addEventListener('click', handleSignOut);
  root.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => goToTab(btn.dataset.adminTab));
  });

  renderActiveTab(document.getElementById('admin-tab-content'));
}

onAuthStateChanged(auth, (nextUser) => {
  state.user = nextUser;
  state.authReady = true;
  if (isVerifiedAdmin(nextUser)) {
    void loadAll();
  } else {
    render();
  }
});

render();
