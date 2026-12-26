import { icon, socialIcon } from './icons.js';
import {
  BATCH_TIME_OPTIONS,
  CLASS_OPTIONS,
  SITE_INFO,
  STUDENT_BUILD_ITEMS,
} from './site-data.js';
import {
  buildEnrolUrl,
  buildWhatsAppUrl,
  escapeHtml,
  getAgeGroupLabel,
  getCourseTintClasses,
  getCourseWhatsAppMessage,
  getWhatsAppContext,
  normalizeIndianPhone,
  safeAssetSrc,
  safeUrl,
} from './utils.js';
import { submitPublicEnquiry } from './db.js';
import { formatReadableError, isQuotaExceededError } from './firebase.js';

const NAV_ITEMS = [
  { key: 'home', label: 'Home', path: '/' },
  { key: 'enroll', label: 'Enroll', path: '/enroll' },
  { key: 'classes', label: 'Classes', path: '/', hash: 'classes' },
  { key: 'courses', label: 'Courses', path: '/', hash: 'courses' },
  { key: 'why-us', label: 'Why us', path: '/', hash: 'why-us' },
  { key: 'reviews', label: 'Reviews', path: '/', hash: 'reviews' },
  { key: 'gallery', label: 'Gallery', path: '/', hash: 'gallery' },
];

const HOME_SECTION_IDS = [
  { id: 'classes', key: 'classes' },
  { id: 'courses', key: 'courses' },
  { id: 'why-us', key: 'why-us' },
  { id: 'reviews', key: 'reviews' },
  { id: 'gallery', key: 'gallery' },
];

const YOUTUBE_CHANNEL_URL =
  SITE_INFO.socialLinks.find((s) => s.platform === 'youtube')?.href ||
  'https://www.youtube.com/@TOPPERSHIKSHA';

function getResolvedNavActive(currentPath, activeSection = 'home') {
  if (currentPath === '/enroll' || currentPath === '/enrol') return 'enroll';
  if (currentPath.startsWith('/courses')) return 'courses';
  if (currentPath === '/') return activeSection;
  return null;
}

/**
 * Renders logo-white.svg on dark surfaces and logo2.svg on light surfaces.
 * Never recolours or applies CSS filters to the logo asset.
 */
export function renderBrandLogo(variant = 'dark', size = 'sm') {
  const src = variant === 'light' ? SITE_INFO.logoLight : SITE_INFO.logoDark;
  const fileLabel = variant === 'light' ? 'logo2.svg' : 'logo-white.svg';
  const imgClass =
    size === 'lg'
      ? 'h-48 sm:h-60 lg:h-64 w-auto object-contain mx-auto'
      : 'h-9 sm:h-10 w-auto max-w-[120px] object-contain shrink-0';
  const textClass = variant === 'light' ? 'text-ink' : 'text-white';
  const badgeClass =
    variant === 'light'
      ? 'border-ink/30 bg-tint text-ink'
      : 'border-white/40 bg-white/10 text-white';

  return `
    <span class="inline-flex items-center gap-2 sm:gap-3 whitespace-nowrap shrink-0" data-brand-logo>
      <img
        src="${escapeHtml(src)}"
        alt=""
        aria-hidden="true"
        data-logo-fallback="${escapeHtml(fileLabel)}"
        data-logo-variant="${escapeHtml(variant)}"
        class="${imgClass}"
      />
      <span class="hidden inline-flex items-center justify-center px-2 py-1 rounded-lg border border-dashed text-xs font-semibold ${badgeClass}" data-logo-missing-badge title="Missing file: public/images/${escapeHtml(fileLabel)}">
        ${escapeHtml(fileLabel)}
      </span>
      ${
        size !== 'lg'
          ? `<span class="font-[var(--font-heading)] text-base sm:text-lg lg:text-xl font-bold tracking-wide uppercase leading-none ${textClass}">TOPPER SHIKSHA</span>`
          : ''
      }
    </span>
  `;
}

export function attachImageFallbacks(root = document) {
  // Brand logo fallback
  root.querySelectorAll('img[data-logo-fallback]').forEach((img) => {
    if (img.dataset.fallbackBound) return;
    img.dataset.fallbackBound = '1';
    const onErr = () => {
      img.classList.add('hidden');
      const badge = img.parentElement?.querySelector('[data-logo-missing-badge]');
      if (badge) badge.classList.remove('hidden');
    };
    img.addEventListener('error', onErr, { once: true });
    if (img.complete && img.naturalWidth === 0) {
      onErr();
    }
  });

  // AssetSlot fallback
  root.querySelectorAll('img[data-asset-slot]').forEach((img) => {
    if (img.dataset.fallbackBound) return;
    img.dataset.fallbackBound = '1';
    const onErr = () => {
      const wrapper = img.parentElement;
      if (!wrapper) return;
      const label = img.dataset.assetLabel || 'Image';
      const expectedPath = img.dataset.assetExpected || `public${img.getAttribute('src') || ''}`;
      const aspectClass = img.dataset.assetAspect || 'aspect-[4/3]';
      const extraClass = img.dataset.assetClass || '';

      const placeholder = document.createElement('div');
      placeholder.setAttribute('role', 'img');
      placeholder.setAttribute('aria-label', `${label} (missing file: ${expectedPath})`);
      placeholder.className = `flex flex-col items-center justify-center text-center px-6 py-8 border border-dashed bg-surface border-rule text-ink ${aspectClass} ${extraClass}`;
      placeholder.innerHTML = `
        ${icon('image-off', 'h-8 w-8 mb-3 shrink-0 text-ink-muted')}
        <p class="font-[var(--font-heading)] text-lg font-bold leading-snug">${escapeHtml(label)}</p>
        <p class="mt-1 text-sm leading-snug text-ink-muted">Image placeholder — add file at</p>
        <code class="mt-2 px-3 py-1 rounded-lg text-xs font-medium break-all bg-surface border border-rule text-ink">${escapeHtml(expectedPath)}</code>
      `;
      wrapper.replaceWith(placeholder);
    };
    img.addEventListener('error', onErr, { once: true });
    if (img.complete && img.naturalWidth === 0) {
      onErr();
    }
  });
}

export function renderAssetSlot({
  src = '',
  alt = '',
  label = 'Image',
  aspectClassName = 'aspect-[4/3]',
  fit = 'cover',
  loading = 'lazy',
  className = '',
  darkSurface = false,
}) {
  const safeSrc = safeAssetSrc(src);
  const expectedPath = `public${src || ''}`;

  if (!safeSrc) {
    return `
      <div
        role="img"
        aria-label="${escapeHtml(`${label} (missing file: ${expectedPath})`)}"
        class="flex flex-col items-center justify-center text-center px-6 py-8 border border-dashed ${
          darkSurface ? 'bg-surface border-rule text-ink' : 'bg-tint border-rule text-ink'
        } ${aspectClassName} ${className}"
      >
        ${icon('image-off', 'h-8 w-8 mb-3 shrink-0 text-ink-muted')}
        <p class="font-[var(--font-heading)] text-lg font-bold leading-snug">${escapeHtml(label)}</p>
        <p class="mt-1 text-sm leading-snug text-ink-muted">Image placeholder — add file at</p>
        <code class="mt-2 px-3 py-1 rounded-lg text-xs font-medium break-all bg-surface border border-rule text-ink">${escapeHtml(expectedPath)}</code>
      </div>
    `;
  }

  const bgClass = darkSurface ? 'bg-ink-deep' : fit === 'contain' ? 'bg-surface' : 'bg-tint';
  const fitClass = fit === 'contain' ? 'object-contain' : 'object-cover';

  return `
    <div class="relative overflow-hidden ${bgClass} ${aspectClassName} ${className}">
      <img
        src="${escapeHtml(safeSrc)}"
        alt="${escapeHtml(alt)}"
        loading="${escapeHtml(loading)}"
        data-asset-slot="1"
        data-asset-label="${escapeHtml(label)}"
        data-asset-expected="${escapeHtml(expectedPath)}"
        data-asset-aspect="${escapeHtml(aspectClassName)}"
        data-asset-class="${escapeHtml(className)}"
        class="w-full h-full ${fitClass}"
      />
    </div>
  `;
}

export function renderCourseVisual(course, className = 'aspect-[3/2]') {
  return renderAssetSlot({
    src: course.image || '',
    alt: course.imageAlt || course.title || 'Course image',
    label: `${course.title || 'Course'} Course Image`,
    aspectClassName: className,
    fit: 'contain',
  });
}

export function renderWaveDivider(topColor, bottomColor, flip = false) {
  return `
    <div
      aria-hidden="true"
      style="background-color: ${escapeHtml(topColor)}"
      class="w-full overflow-hidden leading-none -mt-px -mb-px select-none pointer-events-none"
    >
      <svg
        viewBox="0 0 1440 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
        class="block w-full h-8 sm:h-12 lg:h-16 ${flip ? 'scale-x-[-1]' : ''}"
      >
        <path
          d="M0 32C240 78 480 8 720 34C960 60 1200 10 1440 38V72H0V32Z"
          fill="${escapeHtml(bottomColor)}"
        />
      </svg>
    </div>
  `;
}

export function renderCourseCard(course) {
  const tintClasses = getCourseTintClasses(course.slug);
  const ageGroup = getAgeGroupLabel(course.classes, course.classRange);
  const descriptionText = (course.outcomeSummary || course.overview || '').trim();
  const detailHref = `/courses/${encodeURIComponent(course.slug)}`;
  const enquireHref = buildEnrolUrl({ courseSlug: course.slug });
  const whatsappHref = buildWhatsAppUrl(getCourseWhatsAppMessage(course.title));

  return `
    <article class="group h-full flex flex-col rounded-2xl border overflow-hidden shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/50 hover:shadow-soft-hover motion-reduce:hover:translate-y-0 ${tintClasses}">
      <a
        href="${escapeHtml(detailHref)}"
        class="block w-full text-left overflow-hidden bg-surface focus-visible:outline-offset-[-2px]"
        aria-label="${escapeHtml(`View ${course.title} course details`)}"
      >
        <div class="transition-transform duration-300 ease-out group-hover:scale-[1.06] motion-reduce:group-hover:scale-100">
          ${renderCourseVisual(course, 'aspect-[4/3]')}
        </div>
      </a>

      <div class="flex flex-1 flex-col p-6">
        <p class="text-sm font-semibold text-ink-muted tabular-nums leading-snug">
          <span>${escapeHtml(course.classRange || '')}</span>
          ${
            ageGroup
              ? `<span aria-hidden="true" class="mx-1.5">·</span><span class="text-ink">${escapeHtml(ageGroup)}</span>`
              : ''
          }
        </p>

        <h3 class="mt-2 text-2xl font-bold text-ink leading-snug">
          <a href="${escapeHtml(detailHref)}" class="text-left hover:text-ink-soft transition-colors">
            ${escapeHtml(course.title)}
          </a>
        </h3>

        <p class="mt-1 text-xs font-medium text-ink-muted tabular-nums">
          <span>${escapeHtml(course.sessionsLabel || '')}</span>
          ${
            course.modeLabel
              ? `<span aria-hidden="true" class="mx-1.5">·</span><span>${escapeHtml(course.modeLabel)}</span>`
              : ''
          }
        </p>

        ${
          descriptionText
            ? `<p class="mt-3 text-sm sm:text-[15px] text-ink-muted leading-relaxed line-clamp-2 flex-1">${escapeHtml(descriptionText)}</p>`
            : '<div class="flex-1"></div>'
        }

        <div class="mt-6 pt-4 border-t border-rule flex flex-col gap-2.5">
          <a
            href="${escapeHtml(enquireHref)}"
            aria-label="${escapeHtml(`Enquire about ${course.title}`)}"
            class="btn-primary w-full min-h-[44px] px-4 text-sm sm:text-[15px]"
          >
            <span class="truncate">Enquire for ${escapeHtml(course.title)}</span>
          </a>

          <div class="flex items-center gap-2.5">
            <a
              href="${escapeHtml(detailHref)}"
              aria-label="${escapeHtml(`View details for ${course.title}`)}"
              class="btn-secondary flex-1 min-h-[44px] px-4 text-sm sm:text-[15px]"
            >
              <span>View Details</span>
              ${icon('arrow-right', 'h-4 w-4 shrink-0')}
            </a>

            <a
              href="${escapeHtml(safeUrl(whatsappHref))}"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="${escapeHtml(`Ask about ${course.title} on WhatsApp (opens in a new tab)`)}"
              title="${escapeHtml(`WhatsApp enquiry for ${course.title}`)}"
              class="btn-whatsapp min-h-[44px] min-w-[44px] px-3 shrink-0"
            >
              ${icon('message-circle', 'h-4 w-4 shrink-0')}
            </a>
          </div>
        </div>
      </div>
    </article>
  `;
}

export function mountHeader(container, { currentPath = '/', onBookTrial } = {}) {
  if (!container) return;
  let menuOpen = false;
  let activeSection = 'home';

  const handleTrial = () => {
    menuOpen = false;
    renderDrawer();
    if (typeof onBookTrial === 'function') {
      onBookTrial();
    } else {
      window.location.href = buildEnrolUrl({ type: 'free-trial' });
    }
  };

  const handleRegister = () => {
    menuOpen = false;
    renderDrawer();
    window.location.href = '/enroll';
  };

  const navLinkClasses = (isActive) =>
    `text-sm xl:text-[15px] font-bold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors duration-150 focus-visible:outline-primary ${
      isActive
        ? 'text-primary border-primary'
        : 'text-ink border-transparent hover:text-primary hover:border-rule'
    }`;

  const mobileLinkClasses = (isActive) =>
    `flex items-center min-h-[48px] px-3 text-base font-bold border-b border-rule rounded-lg transition-colors focus-visible:outline-primary ${
      isActive ? 'text-primary bg-surface' : 'text-ink hover:bg-surface'
    }`;

  const initialActive = getResolvedNavActive(currentPath, activeSection);

  container.innerHTML = `
    <header class="sticky top-0 z-40 bg-nav/95 backdrop-blur-md text-ink border-b border-rule">
      <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[72px] flex items-center justify-between gap-2.5 lg:gap-4">
        <div class="flex items-center justify-start shrink-0">
          <a
            href="/"
            data-nav-key="home"
            class="inline-flex items-center min-h-[44px] shrink-0 focus-visible:outline-primary"
            aria-label="Topper Shiksha Home"
          >
            ${renderBrandLogo('dark')}
          </a>
        </div>

        <nav class="hidden lg:flex items-center justify-center gap-3.5 xl:gap-6" aria-label="Primary navigation">
          ${NAV_ITEMS.map((item) => {
            const href = item.hash ? `/#${item.hash}` : item.path;
            const isActive = initialActive === item.key;
            return `
              <a
                href="${escapeHtml(href)}"
                data-nav-link="${escapeHtml(item.key)}"
                data-nav-hash="${escapeHtml(item.hash || '')}"
                data-nav-path="${escapeHtml(item.path)}"
                ${isActive ? 'aria-current="page"' : ''}
                class="${navLinkClasses(isActive)}"
              >
                ${escapeHtml(item.label)}
              </a>
            `;
          }).join('')}
        </nav>

        <div class="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            data-header-register
            class="hidden sm:inline-flex items-center justify-center min-h-[38px] lg:min-h-[42px] px-3.5 lg:px-4 rounded-lg border border-rule bg-surface text-ink font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 hover:border-primary/60 hover:text-primary active:scale-[0.98] transition-all duration-150 focus-visible:outline-primary cursor-pointer"
          >
            Register
          </button>

          <button
            type="button"
            data-header-trial
            class="hidden lg:inline-flex items-center justify-center min-h-[42px] px-4 rounded-lg bg-button text-on-accent font-bold text-sm whitespace-nowrap shrink-0 hover:bg-button-hover active:scale-[0.98] transition-all duration-150 focus-visible:outline-primary cursor-pointer"
          >
            Book a free trial
          </button>

          <button
            type="button"
            data-header-trial
            class="lg:hidden inline-flex items-center justify-center min-h-[38px] px-3 rounded-lg bg-button text-on-accent font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 hover:bg-button-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-primary cursor-pointer"
          >
            <span class="sm:hidden">Free trial</span>
            <span class="hidden sm:inline">Book a free trial</span>
          </button>

          <button
            type="button"
            data-menu-toggle
            class="lg:hidden inline-flex items-center justify-center h-11 w-11 rounded-lg text-ink hover:bg-surface border border-transparent hover:border-rule active:scale-[0.96] transition-all duration-150 focus-visible:outline-primary"
            aria-label="Open navigation menu"
            aria-expanded="false"
            aria-controls="mobile-nav-drawer"
          >
            <span data-menu-icon>${icon('menu', 'h-6 w-6')}</span>
          </button>
        </div>
      </div>

      <nav
        id="mobile-nav-drawer"
        aria-label="Mobile navigation"
        class="hidden lg:hidden menu-open-anim border-t border-rule bg-nav px-4 py-3 shadow-soft"
      >
        <div class="flex flex-col">
          ${NAV_ITEMS.map((item) => {
            const href = item.hash ? `/#${item.hash}` : item.path;
            const isActive = initialActive === item.key;
            return `
              <a
                href="${escapeHtml(href)}"
                data-mobile-nav-link="${escapeHtml(item.key)}"
                data-nav-hash="${escapeHtml(item.hash || '')}"
                data-nav-path="${escapeHtml(item.path)}"
                ${isActive ? 'aria-current="page"' : ''}
                class="${mobileLinkClasses(isActive)}"
              >
                ${escapeHtml(item.label)}
              </a>
            `;
          }).join('')}

          <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              data-header-register
              class="btn-secondary w-full min-h-[48px] text-base font-bold"
            >
              Register
            </button>
            <button
              type="button"
              data-header-trial
              class="btn-primary w-full min-h-[48px] text-base"
            >
              Book a free trial
            </button>
          </div>
        </div>
      </nav>
    </header>
  `;

  attachImageFallbacks(container);

  const toggleBtn = container.querySelector('[data-menu-toggle]');
  const menuIcon = container.querySelector('[data-menu-icon]');
  const drawer = container.querySelector('#mobile-nav-drawer');

  function updateActiveLinks() {
    const resolved = getResolvedNavActive(currentPath, activeSection);
    container.querySelectorAll('[data-nav-link]').forEach((a) => {
      const isActive = resolved === a.dataset.navLink;
      a.className = navLinkClasses(isActive);
      if (isActive) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    container.querySelectorAll('[data-mobile-nav-link]').forEach((a) => {
      const isActive = resolved === a.dataset.mobileNavLink;
      a.className = mobileLinkClasses(isActive);
      if (isActive) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function renderDrawer() {
    if (!drawer || !toggleBtn || !menuIcon) return;
    drawer.classList.toggle('hidden', !menuOpen);
    toggleBtn.setAttribute('aria-expanded', String(menuOpen));
    toggleBtn.setAttribute('aria-label', menuOpen ? 'Close navigation menu' : 'Open navigation menu');
    menuIcon.innerHTML = menuOpen ? icon('x', 'h-6 w-6') : icon('menu', 'h-6 w-6');
  }

  toggleBtn?.addEventListener('click', () => {
    menuOpen = !menuOpen;
    renderDrawer();
  });

  container.querySelectorAll('[data-header-trial]').forEach((btn) => {
    btn.addEventListener('click', handleTrial);
  });

  container.querySelectorAll('[data-header-register]').forEach((btn) => {
    btn.addEventListener('click', handleRegister);
  });

  // Smooth scroll for same-page anchor links on Home
  container.querySelectorAll('[data-nav-link], [data-mobile-nav-link], [data-nav-key="home"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const key = a.dataset.navLink || a.dataset.navKey || a.dataset.mobileNavLink;
      const path = a.dataset.navPath || '/';
      const hash = a.dataset.navHash || '';
      menuOpen = false;
      renderDrawer();

      if (currentPath === '/' && path === '/') {
        if (hash) {
          const target = document.getElementById(hash);
          if (target) {
            e.preventDefault();
            activeSection = key;
            updateActiveLinks();
            history.replaceState(null, '', `/#${hash}`);
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        } else if (key === 'home') {
          e.preventDefault();
          activeSection = 'home';
          updateActiveLinks();
          history.replaceState(null, '', '/');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    });
  });

  // Scroll-spy on Home
  if (currentPath === '/') {
    const updateActiveOnScroll = () => {
      const scrollPos = window.scrollY + 140;
      let current = 'home';
      for (const sec of HOME_SECTION_IDS) {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= scrollPos) {
          current = sec.key;
        }
      }
      if (current !== activeSection) {
        activeSection = current;
        updateActiveLinks();
      }
    };
    updateActiveOnScroll();
    window.addEventListener('scroll', updateActiveOnScroll, { passive: true });
  }
}

export function mountFooter(container) {
  if (!container) return;
  const year = new Date().getFullYear();

  container.innerHTML = `
    <footer class="bg-ink-deep text-ink border-t border-rule pt-16 pb-24 md:pb-12">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col items-center text-center pb-12 border-b border-rule">
          <a
            href="/"
            class="inline-flex items-center justify-center focus-visible:outline-primary"
            aria-label="Topper Shiksha Home"
          >
            <img
              src="${escapeHtml(SITE_INFO.logoDark)}"
              alt="${escapeHtml(SITE_INFO.brandName)}"
              class="h-20 sm:h-24 w-auto object-contain"
            />
          </a>

          <p class="mt-4 font-[var(--font-heading)] text-xl font-bold text-ink">
            ${escapeHtml(SITE_INFO.companyName)}
          </p>

          <div class="mt-6 flex flex-wrap items-center justify-center gap-4">
            ${SITE_INFO.socialLinks
              .map(
                (social) => `
                <a
                  href="${escapeHtml(safeUrl(social.href))}"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="${escapeHtml(social.ariaLabel)}"
                  class="inline-flex items-center justify-center h-11 w-11 rounded-lg bg-surface border border-rule text-ink hover:bg-button hover:text-on-accent hover:border-button active:scale-[0.96] transition-all duration-150 focus-visible:outline-primary"
                >
                  ${socialIcon(social.platform)}
                </a>
              `
              )
              .join('')}
          </div>
        </div>

        <div class="py-12 grid grid-cols-1 md:grid-cols-12 gap-10 border-b border-rule">
          <div class="md:col-span-7">
            <h2 class="text-2xl font-bold text-ink mb-6">Contact Us</h2>
            <ul class="space-y-4 text-base text-ink-muted">
              <li class="flex items-start gap-3">
                ${icon('mail', 'h-5 w-5 text-accent shrink-0 mt-1')}
                <a href="${escapeHtml(SITE_INFO.emailHref)}" class="text-ink hover:text-primary underline-offset-4 hover:underline break-all">
                  ${escapeHtml(SITE_INFO.email)}
                </a>
              </li>

              <li class="flex items-start gap-3">
                ${icon('phone', 'h-5 w-5 text-accent shrink-0 mt-1')}
                <a href="${escapeHtml(SITE_INFO.phoneHref)}" class="text-ink hover:text-primary underline-offset-4 hover:underline tabular-nums">
                  ${escapeHtml(SITE_INFO.phoneDisplay)}
                </a>
              </li>

              <li class="flex items-start gap-3">
                ${icon('message-circle', 'h-5 w-5 text-success shrink-0 mt-1')}
                <a href="${escapeHtml(buildWhatsAppUrl())}" target="_blank" rel="noopener noreferrer" class="text-ink hover:text-primary underline-offset-4 hover:underline">
                  WhatsApp: +91 9535801046
                </a>
              </li>

              <li class="flex items-start gap-3">
                ${icon('map-pin', 'h-5 w-5 text-accent shrink-0 mt-1')}
                <a href="${escapeHtml(safeUrl(SITE_INFO.addressMapsUrl))}" target="_blank" rel="noopener noreferrer" class="text-ink hover:text-primary underline-offset-4 hover:underline">
                  ${escapeHtml(SITE_INFO.addressLine)}
                </a>
              </li>
            </ul>
          </div>

          <div class="md:col-span-5 md:flex md:flex-col md:items-end">
            <div>
              <h3 class="text-lg font-bold text-ink mb-4">Quick Links</h3>
              <ul class="grid grid-cols-2 gap-x-8 gap-y-2 text-base text-ink-muted">
                <li><a href="/" class="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">Home</a></li>
                <li><a href="/courses" class="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">Courses</a></li>
                <li><a href="/summer-camp" class="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">Summer Camp</a></li>
                <li><a href="/enroll" class="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">Enroll now</a></li>
                <li><a href="/#gallery" class="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">Gallery</a></li>
                <li><a href="/contact" class="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">Contact</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div class="pt-8 md:pr-20 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-ink-muted">
          <div class="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2">
            <p>© ${year} ${escapeHtml(SITE_INFO.companyName)}. All rights reserved.</p>
            <span aria-hidden="true" class="hidden sm:inline text-rule">·</span>
            <a href="/admin" class="text-xs text-ink-muted hover:text-primary underline underline-offset-4 transition-colors inline-flex items-center min-h-[32px] focus-visible:outline-primary">
              Admin login
            </a>
          </div>

          <button
            type="button"
            data-back-to-top
            aria-label="Back to top"
            class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-surface border border-rule text-ink font-semibold hover:bg-button hover:text-on-accent hover:border-button active:scale-[0.98] transition-all duration-150 focus-visible:outline-primary cursor-pointer"
          >
            ${icon('arrow-up', 'h-4 w-4')}
            <span>Back to top</span>
          </button>
        </div>
      </div>
    </footer>
  `;

  container.querySelector('[data-back-to-top]')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

export function mountFloatingWhatsApp(container, currentPath = '/', activeCourse = null) {
  if (!container) return;
  let open = false;
  const ctx = getWhatsAppContext(currentPath, activeCourse);

  function render() {
    container.innerHTML = `
      <div data-wa-root class="hidden md:flex fixed right-6 bottom-6 z-40 flex-col items-end gap-3">
        ${
          open
            ? `
            <div
              id="whatsapp-quick-menu"
              role="dialog"
              aria-label="WhatsApp quick questions"
              class="w-[300px] rounded-2xl bg-surface border border-rule shadow-soft overflow-hidden menu-open-anim"
            >
              <div class="bg-success text-on-accent px-4 py-3.5 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-bold leading-tight truncate">${escapeHtml(ctx.heading)}</p>
                  <p class="text-xs text-on-accent/80 mt-0.5">Quick reply on WhatsApp</p>
                </div>
                <button
                  type="button"
                  data-wa-close
                  aria-label="Close WhatsApp options"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-on-accent/10 transition-colors shrink-0 focus-visible:outline-on-accent"
                >
                  ${icon('x', 'h-4 w-4')}
                </button>
              </div>

              <div class="p-4 space-y-3">
                <p class="text-xs font-semibold text-ink-muted">Choose a quick question</p>

                <ul class="space-y-1.5">
                  ${ctx.quickOptions
                    .map(
                      (option) => `
                      <li>
                        <a
                          href="${escapeHtml(safeUrl(option.href))}"
                          target="_blank"
                          rel="noopener noreferrer"
                          data-wa-option
                          class="flex items-center justify-between gap-2 w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-rule bg-background text-sm font-semibold text-ink hover:bg-success-tint hover:border-success/50 hover:text-success transition-colors"
                        >
                          <span>${escapeHtml(option.label)}</span>
                          ${icon('arrow-up-right', 'h-4 w-4 shrink-0 text-ink-muted')}
                        </a>
                      </li>
                    `
                    )
                    .join('')}
                </ul>

                <a
                  href="${escapeHtml(safeUrl(ctx.defaultHref))}"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-wa-option
                  class="btn-whatsapp w-full min-h-[44px] text-sm"
                >
                  ${icon('message-circle', 'h-4 w-4 shrink-0')}
                  <span>Start WhatsApp chat</span>
                </a>
              </div>
            </div>
          `
            : ''
        }

        <button
          type="button"
          data-wa-toggle
          aria-expanded="${String(open)}"
          aria-controls="whatsapp-quick-menu"
          aria-label="${open ? 'Close WhatsApp menu' : 'Ask us on WhatsApp'}"
          class="inline-flex items-center gap-2.5 min-h-[52px] pl-4 pr-5 rounded-2xl bg-success text-on-accent shadow-soft border border-success/40 hover:bg-success-hover hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-150 focus-visible:outline-primary cursor-pointer"
        >
          ${open ? icon('x', 'h-5 w-5 shrink-0') : icon('message-circle', 'h-5 w-5 shrink-0')}
          <span class="text-sm font-bold whitespace-nowrap">Ask us on WhatsApp</span>
        </button>
      </div>
    `;

    container.querySelector('[data-wa-toggle]')?.addEventListener('click', () => {
      open = !open;
      render();
    });
    container.querySelector('[data-wa-close]')?.addEventListener('click', () => {
      open = false;
      render();
    });
    container.querySelectorAll('[data-wa-option]').forEach((a) => {
      a.addEventListener('click', () => {
        open = false;
        render();
      });
    });
  }

  document.addEventListener('mousedown', (event) => {
    if (!open) return;
    const root = container.querySelector('[data-wa-root]');
    if (root && !root.contains(event.target)) {
      open = false;
      render();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (open && event.key === 'Escape') {
      open = false;
      render();
    }
  });

  render();
}

export function mountMobileBottomBar(container, currentPath = '/', activeCourse = null) {
  if (!container) return;
  let sheetOpen = false;
  const ctx = getWhatsAppContext(currentPath, activeCourse);

  function render() {
    const enrollHref = activeCourse
      ? buildEnrolUrl({ courseSlug: activeCourse.slug })
      : '/enroll';

    container.innerHTML = `
      ${
        sheetOpen
          ? `
          <div class="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <div aria-hidden="true" data-mbb-backdrop class="absolute inset-0 bg-ink-deep/75"></div>
            <div
              role="dialog"
              aria-modal="true"
              aria-label="WhatsApp quick questions"
              class="relative z-10 mx-3 mb-16 rounded-2xl bg-surface border border-rule shadow-soft overflow-hidden menu-open-anim"
            >
              <div class="bg-success text-on-accent px-4 py-3.5 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-bold leading-tight truncate">${escapeHtml(ctx.heading)}</p>
                  <p class="text-xs text-on-accent/80 mt-0.5">Ask us on WhatsApp</p>
                </div>
                <button
                  type="button"
                  data-mbb-close
                  aria-label="Close WhatsApp options"
                  class="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-on-accent/10 shrink-0 focus-visible:outline-on-accent"
                >
                  ${icon('x', 'h-5 w-5')}
                </button>
              </div>

              <div class="p-4 space-y-3">
                <p class="text-xs font-semibold text-ink-muted">Choose a quick question</p>
                <ul class="grid grid-cols-2 gap-2">
                  ${ctx.quickOptions
                    .map(
                      (option) => `
                      <li>
                        <a
                          href="${escapeHtml(safeUrl(option.href))}"
                          target="_blank"
                          rel="noopener noreferrer"
                          data-mbb-option
                          class="flex items-center justify-between gap-1.5 min-h-[44px] px-3 py-2 rounded-lg border border-rule bg-background text-sm font-semibold text-ink hover:bg-success-tint"
                        >
                          <span class="leading-tight">${escapeHtml(option.label)}</span>
                          ${icon('arrow-up-right', 'h-3.5 w-3.5 shrink-0 text-ink-muted')}
                        </a>
                      </li>
                    `
                    )
                    .join('')}
                </ul>

                <a
                  href="${escapeHtml(safeUrl(ctx.defaultHref))}"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-mbb-option
                  class="btn-whatsapp w-full min-h-[46px] text-sm"
                >
                  ${icon('message-circle', 'h-4 w-4 shrink-0')}
                  <span>Start WhatsApp chat</span>
                </a>
              </div>
            </div>
          </div>
        `
          : ''
      }

      ${
        activeCourse
          ? `
          <div
            class="md:hidden fixed inset-x-0 bottom-0 z-40 bg-nav/95 backdrop-blur-md border-t border-rule px-4 py-2"
            role="region"
            aria-label="Course enrollment bar"
          >
            <div class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-sm font-bold text-ink truncate">${escapeHtml(activeCourse.title)}</p>
                <p class="text-xs text-ink-muted tabular-nums truncate">${escapeHtml(activeCourse.classRange || '')}</p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-mbb-toggle
                  aria-expanded="${String(sheetOpen)}"
                  aria-label="${escapeHtml(`Ask us on WhatsApp about ${activeCourse.title}`)}"
                  class="inline-flex items-center justify-center h-11 w-11 rounded-lg bg-success text-on-accent hover:bg-success-hover active:scale-[0.96] transition-all"
                >
                  ${icon('message-circle', 'h-5 w-5')}
                </button>
                <a href="${escapeHtml(enrollHref)}" class="btn-primary px-5 min-h-[44px]">
                  <span>Enroll</span>
                  ${icon('arrow-right', 'h-4 w-4')}
                </a>
              </div>
            </div>
          </div>
        `
          : `
          <div
            class="md:hidden fixed inset-x-0 bottom-0 z-40 bg-nav/95 backdrop-blur-md border-t border-rule grid grid-cols-3 h-14"
            role="region"
            aria-label="Quick contact actions"
          >
            <a
              href="${escapeHtml(SITE_INFO.phoneHref)}"
              class="flex items-center justify-center gap-2 min-h-[44px] text-ink font-semibold text-base border-r border-rule active:bg-surface"
            >
              ${icon('phone', 'h-4 w-4')}
              <span>Call</span>
            </a>
            <button
              type="button"
              data-mbb-toggle
              aria-expanded="${String(sheetOpen)}"
              aria-label="Ask us on WhatsApp"
              class="flex items-center justify-center gap-2 min-h-[44px] bg-success text-on-accent font-semibold text-base active:bg-success-hover"
            >
              ${icon('message-circle', 'h-4 w-4')}
              <span>WhatsApp</span>
            </button>
            <a
              href="${escapeHtml(enrollHref)}"
              class="flex items-center justify-center gap-2 min-h-[44px] bg-button text-on-accent font-bold text-base active:bg-button-hover"
            >
              <span>Enroll</span>
            </a>
          </div>
        `
      }
    `;

    container.querySelector('[data-mbb-toggle]')?.addEventListener('click', () => {
      sheetOpen = !sheetOpen;
      render();
    });
    container.querySelector('[data-mbb-close]')?.addEventListener('click', () => {
      sheetOpen = false;
      render();
    });
    container.querySelector('[data-mbb-backdrop]')?.addEventListener('click', () => {
      sheetOpen = false;
      render();
    });
    container.querySelectorAll('[data-mbb-option]').forEach((a) => {
      a.addEventListener('click', () => {
        sheetOpen = false;
        render();
      });
    });
  }

  document.addEventListener('keydown', (event) => {
    if (sheetOpen && event.key === 'Escape') {
      sheetOpen = false;
      render();
    }
  });

  render();
}

export function mountPublicShell({ currentPath = '/', activeCourse = null, onBookTrial } = {}) {
  const headerEl = document.getElementById('site-header');
  const footerEl = document.getElementById('site-footer');
  const waEl = document.getElementById('site-whatsapp');
  const mbbEl = document.getElementById('site-mobile-bar');

  if (headerEl) mountHeader(headerEl, { currentPath, onBookTrial });
  if (footerEl) mountFooter(footerEl);
  if (waEl) mountFloatingWhatsApp(waEl, currentPath, activeCourse);
  if (mbbEl) mountMobileBottomBar(mbbEl, currentPath, activeCourse);
  attachImageFallbacks(document);
}

export function initAnimatedStats(root = document) {
  const els = root.querySelectorAll('[data-animated-stat]');
  if (!els.length) return;

  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const parseStat = (raw) => {
    const match = String(raw || '').trim().match(/^([^\d]*)(\d+)(.*)$/);
    if (!match) return null;
    const target = Number(match[2]);
    if (!Number.isFinite(target)) return null;
    return { prefix: match[1] || '', target, suffix: match[3] || '' };
  };

  els.forEach((el) => {
    const value = el.dataset.animatedStat || el.textContent || '';
    const parsed = parseStat(value);
    if (!parsed || reducedMotion || typeof IntersectionObserver === 'undefined') {
      el.textContent = value;
      return;
    }

    let hasAnimated = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (hasAnimated || !entries.some((entry) => entry.isIntersecting)) return;
        hasAnimated = true;
        observer.disconnect();

        const durationMs = 1100;
        const startTime = performance.now();
        el.textContent = `${parsed.prefix}0${parsed.suffix}`;

        const tick = (now) => {
          const progress = Math.min(1, (now - startTime) / durationMs);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.round(eased * parsed.target);
          el.textContent = `${parsed.prefix}${current}${parsed.suffix}`;
          if (progress < 1) {
            requestAnimationFrame(tick);
          } else {
            el.textContent = value;
          }
        };

        requestAnimationFrame(tick);
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
  });
}

export function mountHeroVideo(container) {
  if (!container) return;
  const mediaQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  const prefersReduced = mediaQuery ? mediaQuery.matches : false;

  container.innerHTML = `
    <div class="relative w-full aspect-video rounded-2xl overflow-hidden bg-ink-deep border border-rule shadow-soft">
      <video
        data-hero-video
        src="/videos/hero.mp4"
        poster="${escapeHtml(SITE_INFO.heroImage)}"
        muted
        loop
        playsinline
        preload="metadata"
        ${prefersReduced ? '' : 'autoplay'}
        aria-label="Topper Shiksha students learning hands-on skills"
        class="block w-full h-full object-contain"
      ></video>

      <button
        type="button"
        data-hero-video-toggle
        aria-label="Play video"
        aria-pressed="true"
        class="absolute bottom-3 right-3 inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3.5 rounded-lg bg-surface/90 backdrop-blur-sm text-ink text-sm font-semibold border border-rule hover:bg-surface hover:border-primary/60 active:scale-[0.97] transition-all duration-150 focus-visible:outline-primary"
      >
        ${icon('play', 'h-4 w-4 shrink-0')}
        <span>Play</span>
      </button>
    </div>
  `;

  const video = container.querySelector('[data-hero-video]');
  const btn = container.querySelector('[data-hero-video-toggle]');
  if (!video || !btn) return;

  const updateBtn = (playing) => {
    btn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    btn.setAttribute('aria-pressed', String(!playing));
    btn.innerHTML = playing
      ? `${icon('pause', 'h-4 w-4 shrink-0')}<span>Pause</span>`
      : `${icon('play', 'h-4 w-4 shrink-0')}<span>Play</span>`;
  };

  video.muted = true;
  video.addEventListener('play', () => updateBtn(true));
  video.addEventListener('pause', () => updateBtn(false));

  if (!prefersReduced) {
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => updateBtn(false));
    }
  } else {
    video.pause();
    updateBtn(false);
  }

  mediaQuery?.addEventListener('change', (event) => {
    if (event.matches) {
      video.pause();
    }
  });

  btn.addEventListener('click', () => {
    if (video.paused) {
      video.muted = true;
      const p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => updateBtn(false));
      }
    } else {
      video.pause();
    }
  });
}

export function createLightbox() {
  const root = document.createElement('div');
  root.id = 'site-lightbox-root';
  document.body.appendChild(root);

  let items = [];
  let activeIndex = null;

  function close() {
    activeIndex = null;
    document.body.style.overflow = '';
    root.innerHTML = '';
  }

  function changeIndex(next) {
    if (!items.length) return;
    activeIndex = (next + items.length) % items.length;
    render();
  }

  function render() {
    if (activeIndex === null || !items[activeIndex]) {
      root.innerHTML = '';
      return;
    }
    const item = items[activeIndex];
    document.body.style.overflow = 'hidden';

    root.innerHTML = `
      <div
        role="dialog"
        aria-modal="true"
        aria-label="${escapeHtml(item.title || 'Gallery image')}"
        data-lb-backdrop
        class="fixed inset-0 z-50 bg-ink-deep/90 flex items-center justify-center p-4 sm:p-6"
      >
        <div
          data-lb-panel
          class="relative w-full max-w-4xl bg-surface border border-rule rounded-2xl overflow-hidden shadow-soft-hover"
        >
          <div class="flex items-center justify-between gap-4 px-6 py-4 border-b border-rule">
            <div class="min-w-0">
              <p class="text-sm font-medium text-accent">${escapeHtml(item.category || '')}</p>
              <h3 class="text-xl font-bold text-ink truncate">${escapeHtml(item.title || '')}</h3>
            </div>
            <button
              type="button"
              data-lb-close
              aria-label="Close gallery viewer"
              class="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-transparent text-ink hover:bg-tint hover:border-rule active:scale-[0.96] transition-all shrink-0"
            >
              ${icon('x', 'h-5 w-5')}
            </button>
          </div>

          <div class="relative bg-ink-deep">
            ${renderAssetSlot({
              src: item.src || '',
              alt: item.alt || item.title || '',
              label: item.title || 'Photo',
              aspectClassName: 'aspect-[16/10]',
              fit: 'contain',
              loading: 'eager',
              darkSurface: true,
            })}

            ${
              items.length > 1
                ? `
                <button
                  type="button"
                  data-lb-prev
                  aria-label="Previous image"
                  class="absolute left-4 top-1/2 -translate-y-1/2 inline-flex items-center justify-center h-11 w-11 rounded-lg bg-surface/95 border border-rule text-ink hover:border-primary/60 hover:text-primary active:scale-[0.96] transition-all"
                >
                  ${icon('chevron-left', 'h-6 w-6')}
                </button>
                <button
                  type="button"
                  data-lb-next
                  aria-label="Next image"
                  class="absolute right-4 top-1/2 -translate-y-1/2 inline-flex items-center justify-center h-11 w-11 rounded-lg bg-surface/95 border border-rule text-ink hover:border-primary/60 hover:text-primary active:scale-[0.96] transition-all"
                >
                  ${icon('chevron-right', 'h-6 w-6')}
                </button>
              `
                : ''
            }
          </div>

          <div class="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-rule">
            <p class="text-base text-ink-muted">${escapeHtml(item.caption || '')}</p>
            <p class="text-sm font-semibold text-ink tabular-nums shrink-0">${activeIndex + 1} / ${items.length}</p>
          </div>
        </div>
      </div>
    `;

    attachImageFallbacks(root);
    root.querySelector('[data-lb-backdrop]')?.addEventListener('click', close);
    root.querySelector('[data-lb-panel]')?.addEventListener('click', (e) => e.stopPropagation());
    root.querySelector('[data-lb-close]')?.addEventListener('click', close);
    root.querySelector('[data-lb-prev]')?.addEventListener('click', () => changeIndex(activeIndex - 1));
    root.querySelector('[data-lb-next]')?.addEventListener('click', () => changeIndex(activeIndex + 1));
  }

  document.addEventListener('keydown', (e) => {
    if (activeIndex === null) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') changeIndex(activeIndex + 1);
    if (e.key === 'ArrowLeft') changeIndex(activeIndex - 1);
  });

  return {
    open(list, index = 0) {
      items = Array.isArray(list) ? list : [];
      if (!items.length) return;
      activeIndex = Math.max(0, Math.min(index, items.length - 1));
      render();
    },
    close,
  };
}

export function renderWhatStudentsBuildSection() {
  return `
    <section id="student-builds" class="py-16 lg:py-24 bg-tint text-ink scroll-mt-20">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div class="max-w-2xl">
            <p class="text-sm font-semibold text-accent uppercase tracking-wide">Student Showcase</p>
            <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
              What students build
            </h2>
            <p class="mt-2 text-base text-ink-muted leading-relaxed">
              Real snapshots from our hands-on student project sessions.
            </p>
          </div>

          <a href="/courses" class="btn-primary min-h-[48px] shrink-0 self-start sm:self-end">
            <span>Explore courses</span>
            ${icon('arrow-right', 'h-4 w-4 shrink-0')}
          </a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-stretch">
          ${STUDENT_BUILD_ITEMS.map((item, idx) => {
            const colSpan =
              idx === 0
                ? 'lg:col-span-7 md:col-span-2'
                : idx === 1
                ? 'lg:col-span-5'
                : 'lg:col-span-4';
            const aspectClass =
              idx === 0
                ? 'aspect-[16/10]'
                : idx === 1
                ? 'aspect-[16/10] lg:aspect-[5/4]'
                : 'aspect-[4/3]';
            return `
              <button
                type="button"
                data-build-index="${idx}"
                class="${colSpan} group flex flex-col rounded-2xl overflow-hidden bg-surface border border-rule text-left shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/50 hover:shadow-soft-hover motion-reduce:hover:translate-y-0 focus-visible:outline-primary cursor-pointer"
              >
                <div class="w-full overflow-hidden bg-ink-deep">
                  <div class="transition-transform duration-300 group-hover:scale-[1.05] motion-reduce:group-hover:scale-100">
                    ${renderAssetSlot({
                      src: item.src,
                      alt: item.alt,
                      label: item.title,
                      aspectClassName: aspectClass,
                      fit: 'contain',
                      darkSurface: true,
                    })}
                  </div>
                </div>
                <div class="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p class="text-xs font-semibold text-accent tracking-wide">${escapeHtml(item.category)}</p>
                    <h3 class="mt-1 text-xl font-bold text-ink leading-snug">${escapeHtml(item.title)}</h3>
                    <p class="mt-1.5 text-sm text-ink-muted leading-relaxed">${escapeHtml(item.caption)}</p>
                  </div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    </section>
  `;
}

export function renderLatestVideos(container, { videos = [], loading = false, error = null } = {}) {
  if (!container) return;
  let activeVideoId = null;

  function draw() {
    let bodyHtml = '';
    if (error) {
      bodyHtml = `
        <div class="rounded-2xl bg-surface border border-error/40 p-10 text-center text-error font-semibold">
          ${escapeHtml(error)}
        </div>
      `;
    } else if (loading) {
      bodyHtml = `
        <div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
          Loading videos...
        </div>
      `;
    } else if (videos.length > 0) {
      bodyHtml = `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${videos
            .map((video) => {
              const isPlaying = activeVideoId === video.id;
              const safeVidId = encodeURIComponent(video.youtubeId || '');
              const thumbUrl = `https://i.ytimg.com/vi/${safeVidId}/hqdefault.jpg`;
              const embedUrl = `https://www.youtube-nocookie.com/embed/${safeVidId}?autoplay=1&rel=0`;
              return `
                <article class="flex flex-col rounded-2xl overflow-hidden bg-surface border border-rule shadow-soft">
                  <div class="relative aspect-video bg-ink-deep overflow-hidden">
                    ${
                      isPlaying
                        ? `
                        <iframe
                          src="${escapeHtml(embedUrl)}"
                          title="${escapeHtml(video.title || 'YouTube video')}"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowfullscreen
                          class="absolute inset-0 w-full h-full border-0"
                        ></iframe>
                      `
                        : `
                        <button
                          type="button"
                          data-play-video="${escapeHtml(video.id)}"
                          aria-label="${escapeHtml(`Play video: ${video.title || 'Video'}`)}"
                          class="group relative w-full h-full block focus-visible:outline-primary"
                        >
                          <img
                            src="${escapeHtml(thumbUrl)}"
                            alt="${escapeHtml(video.title || 'Video thumbnail')}"
                            loading="lazy"
                            class="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                          />
                          <span aria-hidden="true" class="absolute inset-0 bg-ink-deep/40 group-hover:bg-ink-deep/50 transition-colors"></span>
                          <span aria-hidden="true" class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex h-16 w-16 items-center justify-center rounded-full bg-button text-on-accent glow-primary transition-transform duration-150 group-hover:scale-105">
                            ${icon('play', 'h-7 w-7 fill-current ml-0.5')}
                          </span>
                          ${
                            video.isShort
                              ? `<span class="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-accent-tint border border-accent-border text-accent text-xs font-bold">Shorts</span>`
                              : ''
                          }
                        </button>
                      `
                    }
                  </div>
                  <div class="p-4 flex-1 flex flex-col justify-between gap-2">
                    <h3 class="text-lg font-bold text-ink leading-snug line-clamp-2">${escapeHtml(video.title || '')}</h3>
                    <a
                      href="${escapeHtml(safeUrl(video.youtubeUrl))}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="text-sm font-semibold text-primary hover:underline underline-offset-4 inline-flex items-center gap-1 self-start"
                    >
                      <span>Open on YouTube</span>
                      ${icon('external-link', 'h-3.5 w-3.5')}
                    </a>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
          Videos coming soon
        </div>
      `;
    }

    container.innerHTML = `
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div class="max-w-2xl">
            <p class="text-sm font-semibold text-accent uppercase tracking-wide">Videos</p>
            <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">Latest Videos</h2>
            <p class="mt-2 text-base text-ink-muted leading-relaxed">
              Tap any thumbnail to watch highlights from our sessions.
            </p>
          </div>

          <a
            href="${escapeHtml(YOUTUBE_CHANNEL_URL)}"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-primary min-h-[48px] shrink-0 self-start sm:self-end"
          >
            <span>View our YouTube channel</span>
            ${icon('external-link', 'h-4 w-4')}
          </a>
        </div>
        ${bodyHtml}
      </div>
    `;

    container.querySelectorAll('[data-play-video]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeVideoId = btn.dataset.playVideo || null;
        draw();
      });
    });
  }

  draw();
}

function getCourseLabel(slug, courses) {
  if (slug === 'summer-camp') return 'Summer Camp (All tracks)';
  const found = (courses || []).find((c) => c.slug === slug);
  return found ? found.title : slug || 'selected course';
}

export function mountEnquiryForm(container, initialOptions = {}) {
  if (!container) return null;

  let config = {
    courses: initialOptions.courses || [],
    preselectedCourseSlug: initialOptions.preselectedCourseSlug || '',
    preselectedClass: initialOptions.preselectedClass || '',
    enquiryType: initialOptions.enquiryType || 'General',
    heading: initialOptions.heading || 'Send a quick enquiry',
    subtext: initialOptions.subtext || 'Two quick steps to get matching batch timings.',
    submitLabel: initialOptions.submitLabel || 'Submit enquiry',
    onSuccess: initialOptions.onSuccess || null,
  };

  let step = 1;
  let submitted = false;
  let isSubmitting = false;
  let submitError = null;
  let errors = {};

  const form = {
    childName: '',
    childClass: config.preselectedClass || '',
    courseSlug: config.preselectedCourseSlug || '',
    parentName: '',
    phone: '',
    email: '',
    preferredBatchTime: '',
    message: '',
    consent: false,
  };

  const focusFirstError = (fieldKeys) => {
    const idMap = {
      childName: 'enquiry-child-name',
      childClass: 'enquiry-class',
      courseSlug: 'enquiry-course',
      parentName: 'enquiry-parent-name',
      phone: 'enquiry-phone',
      email: 'enquiry-email',
      preferredBatchTime: 'enquiry-batch-time',
      consent: 'enquiry-consent',
    };
    const firstKey = fieldKeys[0];
    if (!firstKey) return;
    requestAnimationFrame(() => {
      container.querySelector(`#${idMap[firstKey]}`)?.focus();
    });
  };

  const validateStep1 = () => {
    const next = {};
    if (!form.childName.trim() || form.childName.trim().length < 2) {
      next.childName = 'Please enter your child’s name.';
    }
    if (!form.childClass) {
      next.childClass = 'Please select your child’s current class.';
    }
    if (!form.courseSlug) {
      next.courseSlug = 'Please choose a course of interest.';
    }
    return next;
  };

  const validateStep2 = () => {
    const next = {};
    if (!form.parentName.trim() || form.parentName.trim().length < 2) {
      next.parentName = 'Please enter the parent or guardian name.';
    }
    const cleanPhone = normalizeIndianPhone(form.phone);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      next.phone = 'Enter a valid 10-digit Indian mobile number (starts with 6–9).';
    }
    const trimmedEmail = form.email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Enter a valid email address or leave this field blank.';
    }
    if (!form.preferredBatchTime) {
      next.preferredBatchTime = 'Please pick a preferred batch time.';
    }
    if (!form.consent) {
      next.consent = 'Please confirm that we may contact you about this enquiry.';
    }
    return next;
  };

  const renderErr = (id, msg) =>
    msg
      ? `<p id="${escapeHtml(id)}" class="mt-2 flex items-center gap-2 text-sm text-error font-medium">${icon('alert-circle', 'h-4 w-4 shrink-0')}<span>${escapeHtml(msg)}</span></p>`
      : '';

  function render() {
    const isFreeTrial = config.enquiryType === 'Free trial';
    const courseTitle = getCourseLabel(form.courseSlug, config.courses);
    const selectedCourse = config.courses.find((c) => c.slug === form.courseSlug) || null;
    const selectedCourseAge = selectedCourse
      ? getAgeGroupLabel(selectedCourse.classes, selectedCourse.classRange)
      : '';

    if (submitted) {
      const cleanPhone = normalizeIndianPhone(form.phone);
      const waText = isFreeTrial
        ? `Hello Topper Shiksha, I just booked a free trial class for ${form.childName.trim()} (Class ${form.childClass}) for ${courseTitle}${selectedCourseAge ? ` (${selectedCourseAge})` : ''}. Preferred batch: ${form.preferredBatchTime}. Parent: ${form.parentName.trim()}.`
        : `Hello Topper Shiksha, I just submitted an enquiry for ${form.childName.trim()} (Class ${form.childClass}) for ${courseTitle}${selectedCourseAge ? ` (${selectedCourseAge})` : ''}. Preferred batch: ${form.preferredBatchTime}. Parent: ${form.parentName.trim()}.`;

      container.innerHTML = `
        <div class="rounded-2xl bg-surface border border-success/40 p-6 sm:p-8 shadow-soft" role="status" aria-live="polite">
          <div class="flex items-start gap-4">
            ${icon('check-circle-2', 'h-8 w-8 text-success shrink-0 mt-0.5')}
            <div>
              ${
                isFreeTrial
                  ? `<p class="inline-flex items-center gap-1.5 mb-2 px-2.5 py-1 rounded-lg bg-accent-tint border border-accent-border text-accent text-xs font-bold">${icon('calendar-check', 'h-3.5 w-3.5')}<span>Free trial</span></p>`
                  : ''
              }
              <h3 class="text-2xl font-bold text-ink leading-tight">
                ${isFreeTrial ? 'Free trial request received!' : 'Enquiry received — thank you!'}
              </h3>
              <p class="mt-2 text-base text-ink-muted leading-relaxed">
                ${isFreeTrial ? 'We have reserved your free trial request for ' : 'We have noted the request for '}
                <strong class="text-ink">${escapeHtml(form.childName.trim())}</strong> (Class
                <strong class="text-ink">${escapeHtml(form.childClass)}</strong>) for
                <strong class="text-ink">${escapeHtml(courseTitle)}</strong>. Our team will confirm your slot shortly.
              </p>
            </div>
          </div>

          <dl class="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-tint border border-rule p-4 text-sm">
            <div>
              <dt class="font-semibold text-ink-muted">Parent / Guardian</dt>
              <dd class="mt-0.5 text-base font-bold text-ink">${escapeHtml(form.parentName.trim())}</dd>
            </div>
            <div>
              <dt class="font-semibold text-ink-muted">Mobile number</dt>
              <dd class="mt-0.5 text-base font-bold text-ink tabular-nums">+91 ${escapeHtml(cleanPhone)}</dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="font-semibold text-ink-muted">Preferred batch time</dt>
              <dd class="mt-0.5 text-base font-bold text-ink">${escapeHtml(form.preferredBatchTime)}</dd>
            </div>
          </dl>

          <ol class="mt-6 space-y-3 border-t border-rule pt-6 text-base text-ink">
            <li class="flex gap-3">
              <span class="font-bold text-success-dark tabular-nums">1.</span>
              <span>Our counsellor calls or messages +91 ${escapeHtml(cleanPhone)}.</span>
            </li>
            <li class="flex gap-3">
              <span class="font-bold text-success-dark tabular-nums">2.</span>
              <span>We share matching batch timings and exact fee details.</span>
            </li>
            <li class="flex gap-3">
              <span class="font-bold text-success-dark tabular-nums">3.</span>
              <span>Confirm your child’s seat once you are comfortable with the plan.</span>
            </li>
          </ol>

          <div class="mt-8 flex flex-col sm:flex-row gap-4">
            <a href="${escapeHtml(buildWhatsAppUrl(waText))}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp min-h-[52px]">
              ${icon('message-circle', 'h-5 w-5')}
              <span>Chat on WhatsApp</span>
            </a>
            <button type="button" data-enquiry-reset class="btn-secondary min-h-[52px]">
              Send another enquiry
            </button>
          </div>
        </div>
      `;

      container.querySelector('[data-enquiry-reset]')?.addEventListener('click', () => {
        submitted = false;
        step = 1;
        errors = {};
        submitError = null;
        form.childName = '';
        form.childClass = config.preselectedClass || '';
        form.courseSlug = config.preselectedCourseSlug || '';
        form.parentName = '';
        form.phone = '';
        form.email = '';
        form.preferredBatchTime = '';
        form.message = '';
        form.consent = false;
        render();
      });
      return;
    }

    container.innerHTML = `
      <form data-enquiry-form novalidate class="rounded-2xl bg-surface border border-rule p-6 sm:p-8 shadow-soft">
        ${
          isFreeTrial
            ? `<p class="inline-flex items-center gap-1.5 mb-3 px-3 py-1 rounded-lg bg-accent-tint border border-accent-border text-accent text-xs font-bold">${icon('calendar-check', 'h-3.5 w-3.5 text-accent')}<span>Free trial booking</span></p>`
            : ''
        }
        ${config.heading ? `<h3 class="text-2xl font-bold text-ink leading-tight">${escapeHtml(config.heading)}</h3>` : ''}
        ${config.subtext ? `<p class="mt-2 text-base text-ink-muted leading-relaxed">${escapeHtml(config.subtext)}</p>` : ''}

        <div class="mt-6 pb-6 border-b border-rule" aria-label="Enquiry form progress">
          <div class="flex items-center justify-between text-sm font-semibold mb-3">
            <span class="text-primary">Step ${step} of 2</span>
            <span class="text-ink-muted">${step === 1 ? 'Student details' : 'Parent & batch details'}</span>
          </div>

          <ol class="flex items-center gap-3">
            <li class="flex items-center gap-2 shrink-0">
              <span class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold tabular-nums transition-colors ${
                step === 2 ? 'bg-success text-on-accent' : 'bg-primary text-on-accent'
              }" ${step === 1 ? 'aria-current="step"' : ''}>
                ${step === 2 ? icon('check', 'h-4 w-4') : '1'}
              </span>
              <span class="text-sm font-semibold ${step === 1 ? 'text-ink' : 'text-ink-muted'}">Child</span>
            </li>

            <li aria-hidden="true" class="flex-1 h-1.5 rounded-lg bg-tint border border-rule overflow-hidden">
              <div class="h-full rounded-lg bg-primary transition-all duration-200 ${step === 2 ? 'w-full' : 'w-1/2'}"></div>
            </li>

            <li class="flex items-center gap-2 shrink-0">
              <span class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold tabular-nums transition-colors ${
                step === 2 ? 'bg-primary text-on-accent' : 'bg-tint text-ink-muted border border-rule'
              }" ${step === 2 ? 'aria-current="step"' : ''}>
                2
              </span>
              <span class="text-sm font-semibold ${step === 2 ? 'text-ink' : 'text-ink-muted'}">Parent</span>
            </li>
          </ol>
        </div>

        ${
          step === 1
            ? `
            <div class="mt-6 space-y-5">
              <div>
                <label for="enquiry-child-name" class="block text-sm font-semibold text-ink mb-2">
                  Child’s name <span class="text-error">*</span>
                </label>
                <input
                  id="enquiry-child-name"
                  type="text"
                  autocomplete="given-name"
                  placeholder="e.g., Aarav Sharma"
                  value="${escapeHtml(form.childName)}"
                  aria-invalid="${errors.childName ? 'true' : 'false'}"
                  ${errors.childName ? 'aria-describedby="err-child-name"' : ''}
                  class="w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.childName ? 'border-error' : 'border-rule focus:border-primary'
                  }"
                />
                ${renderErr('err-child-name', errors.childName)}
              </div>

              <div>
                <label for="enquiry-class" class="block text-sm font-semibold text-ink mb-2">
                  Child’s class <span class="text-error">*</span>
                </label>
                <select
                  id="enquiry-class"
                  aria-invalid="${errors.childClass ? 'true' : 'false'}"
                  ${errors.childClass ? 'aria-describedby="err-class"' : ''}
                  class="w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.childClass ? 'border-error' : 'border-rule focus:border-primary'
                  }"
                >
                  <option value="">Select class</option>
                  ${CLASS_OPTIONS.map(
                    (cls) =>
                      `<option value="${escapeHtml(cls.value)}" ${String(form.childClass) === String(cls.value) ? 'selected' : ''}>${escapeHtml(cls.label)}</option>`
                  ).join('')}
                </select>
                ${renderErr('err-class', errors.childClass)}
              </div>

              <div>
                <label for="enquiry-course" class="block text-sm font-semibold text-ink mb-2">
                  Course interest <span class="text-error">*</span>
                </label>
                <select
                  id="enquiry-course"
                  aria-invalid="${errors.courseSlug ? 'true' : 'false'}"
                  ${errors.courseSlug ? 'aria-describedby="err-course"' : ''}
                  class="w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.courseSlug ? 'border-error' : 'border-rule focus:border-primary'
                  }"
                >
                  <option value="">Choose a course</option>
                  ${config.courses
                    .map(
                      (c) =>
                        `<option value="${escapeHtml(c.slug)}" ${form.courseSlug === c.slug ? 'selected' : ''}>${escapeHtml(c.title)} (${escapeHtml(c.classRange || '')})</option>`
                    )
                    .join('')}
                  <option value="summer-camp" ${form.courseSlug === 'summer-camp' ? 'selected' : ''}>Summer Camp (All tracks)</option>
                </select>
                ${renderErr('err-course', errors.courseSlug)}
                <div data-course-preview>
                  ${
                    selectedCourse
                      ? `
                      <div class="mt-3 rounded-lg bg-tint border border-rule px-4 py-3 text-sm">
                        <p class="font-semibold text-ink tabular-nums">
                          ${escapeHtml(selectedCourse.classRange || '')}${selectedCourseAge ? ` · ${escapeHtml(selectedCourseAge)}` : ''} · ${escapeHtml(selectedCourse.sessionsLabel || '')}
                        </p>
                        <p class="mt-1 text-ink-muted leading-snug">${escapeHtml(selectedCourse.outcomeSummary || '')}</p>
                      </div>
                    `
                      : ''
                  }
                </div>
              </div>

              <div class="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
                <button type="button" data-enquiry-next class="btn-primary min-h-[52px] px-6">
                  <span>Continue to Step 2</span>
                  ${icon('arrow-right', 'h-4 w-4')}
                </button>
              </div>
            </div>
          `
            : `
            <div class="mt-6 space-y-5">
              <div class="rounded-lg bg-tint border border-rule px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <p class="text-ink">
                  <strong class="font-bold">${escapeHtml(form.childName.trim())}</strong>
                  <span aria-hidden="true" class="mx-2 text-ink-muted">·</span>
                  <span>Class ${escapeHtml(form.childClass)}</span>
                  <span aria-hidden="true" class="mx-2 text-ink-muted">·</span>
                  <span class="font-semibold text-primary">${escapeHtml(courseTitle)}</span>
                </p>
                <button type="button" data-enquiry-back class="text-sm font-semibold text-primary underline underline-offset-4 hover:text-primary-hover min-h-[32px]">
                  Edit
                </button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div class="sm:col-span-2">
                  <label for="enquiry-parent-name" class="block text-sm font-semibold text-ink mb-2">
                    Parent / Guardian name <span class="text-error">*</span>
                  </label>
                  <input
                    id="enquiry-parent-name"
                    type="text"
                    autocomplete="name"
                    placeholder="e.g., Priya Nair"
                    value="${escapeHtml(form.parentName)}"
                    aria-invalid="${errors.parentName ? 'true' : 'false'}"
                    ${errors.parentName ? 'aria-describedby="err-parent-name"' : ''}
                    class="w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.parentName ? 'border-error' : 'border-rule focus:border-primary'
                    }"
                  />
                  ${renderErr('err-parent-name', errors.parentName)}
                </div>

                <div>
                  <label for="enquiry-phone" class="block text-sm font-semibold text-ink mb-2">
                    Indian mobile number <span class="text-error">*</span>
                  </label>
                  <div class="flex">
                    <span class="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-rule bg-tint text-ink font-semibold text-base tabular-nums">+91</span>
                    <input
                      id="enquiry-phone"
                      type="tel"
                      inputmode="numeric"
                      autocomplete="tel-national"
                      placeholder="98765 43210"
                      value="${escapeHtml(form.phone)}"
                      aria-invalid="${errors.phone ? 'true' : 'false'}"
                      ${errors.phone ? 'aria-describedby="err-phone"' : ''}
                      class="w-full min-h-[52px] px-4 rounded-r-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                        errors.phone ? 'border-error' : 'border-rule focus:border-primary'
                      }"
                    />
                  </div>
                  ${renderErr('err-phone', errors.phone)}
                </div>

                <div>
                  <label for="enquiry-email" class="block text-sm font-semibold text-ink mb-2">
                    Email <span class="text-ink-muted font-normal">(optional)</span>
                  </label>
                  <input
                    id="enquiry-email"
                    type="email"
                    autocomplete="email"
                    placeholder="parent@example.com"
                    value="${escapeHtml(form.email)}"
                    aria-invalid="${errors.email ? 'true' : 'false'}"
                    ${errors.email ? 'aria-describedby="err-email"' : ''}
                    class="w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.email ? 'border-error' : 'border-rule focus:border-primary'
                    }"
                  />
                  ${renderErr('err-email', errors.email)}
                </div>

                <div class="sm:col-span-2">
                  <label for="enquiry-batch-time" class="block text-sm font-semibold text-ink mb-2">
                    Preferred batch time <span class="text-error">*</span>
                  </label>
                  <select
                    id="enquiry-batch-time"
                    aria-invalid="${errors.preferredBatchTime ? 'true' : 'false'}"
                    ${errors.preferredBatchTime ? 'aria-describedby="err-batch-time"' : ''}
                    class="w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.preferredBatchTime ? 'border-error' : 'border-rule focus:border-primary'
                    }"
                  >
                    <option value="">Select preferred time</option>
                    ${BATCH_TIME_OPTIONS.map(
                      (opt) =>
                        `<option value="${escapeHtml(opt)}" ${form.preferredBatchTime === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`
                    ).join('')}
                  </select>
                  ${renderErr('err-batch-time', errors.preferredBatchTime)}
                </div>

                <div class="sm:col-span-2">
                  <label for="enquiry-message" class="block text-sm font-semibold text-ink mb-2">
                    Message <span class="text-ink-muted font-normal">(optional)</span>
                  </label>
                  <textarea
                    id="enquiry-message"
                    rows="3"
                    placeholder="${escapeHtml(
                      selectedCourse
                        ? `Any questions about ${selectedCourse.title} syllabus, kits, or online/offline batches...`
                        : 'Any questions about syllabus, kits, or online/offline batches...'
                    )}"
                    class="w-full min-h-[104px] p-4 rounded-lg border border-rule text-ink bg-background placeholder:text-ink-muted/75 text-base resize-y transition-colors focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >${escapeHtml(form.message)}</textarea>
                </div>

                <div class="sm:col-span-2">
                  <label
                    for="enquiry-consent"
                    class="flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                      errors.consent ? 'border-error bg-error/5' : 'border-rule bg-background hover:bg-tint/50'
                    }"
                  >
                    <input
                      id="enquiry-consent"
                      type="checkbox"
                      ${form.consent ? 'checked' : ''}
                      aria-invalid="${errors.consent ? 'true' : 'false'}"
                      ${errors.consent ? 'aria-describedby="err-consent"' : ''}
                      class="mt-1 h-5 w-5 rounded border-rule accent-primary shrink-0"
                    />
                    <span class="text-sm sm:text-base text-ink leading-snug">
                      I agree to be contacted by Topper Shiksha via phone call or WhatsApp about this enquiry.
                      <span class="text-error font-semibold">*</span>
                    </span>
                  </label>
                  ${renderErr('err-consent', errors.consent)}
                </div>
              </div>

              ${
                submitError
                  ? `
                  <div role="alert" class="rounded-lg bg-error/10 border border-error/40 p-4 flex items-start gap-3 text-sm text-error font-semibold">
                    ${icon('alert-circle', 'h-5 w-5 shrink-0 mt-0.5')}
                    <span>${escapeHtml(submitError)}</span>
                  </div>
                `
                  : ''
              }

              <div class="pt-2 flex flex-col-reverse sm:flex-row sm:items-center gap-4">
                <button type="button" data-enquiry-back class="btn-secondary min-h-[52px]">
                  ${icon('arrow-left', 'h-4 w-4')}
                  <span>Back</span>
                </button>
                <button type="submit" ${isSubmitting ? 'disabled' : ''} class="btn-primary min-h-[52px] flex-1 sm:flex-none px-6">
                  <span>${isSubmitting ? 'Saving...' : escapeHtml(config.submitLabel)}</span>
                  ${isSubmitting ? '' : icon('arrow-right', 'h-4 w-4')}
                </button>
              </div>
            </div>
          `
        }

        <p class="mt-5 text-sm text-ink-muted">
          No spam calls. Your details are stored securely for our admissions team only.
        </p>
      </form>
    `;

    const formEl = container.querySelector('[data-enquiry-form]');
    const bindInput = (id, key, isCheckbox = false) => {
      const el = container.querySelector(`#${id}`);
      if (!el) return;
      el.addEventListener(isCheckbox || el.tagName === 'SELECT' ? 'change' : 'input', () => {
        form[key] = isCheckbox ? el.checked : el.value;
        if (errors[key]) {
          delete errors[key];
          render();
          return;
        }
        if (key === 'courseSlug') {
          const preview = container.querySelector('[data-course-preview]');
          const c = config.courses.find((item) => item.slug === form.courseSlug) || null;
          if (preview) {
            if (c) {
              const age = getAgeGroupLabel(c.classes, c.classRange);
              preview.innerHTML = `
                <div class="mt-3 rounded-lg bg-tint border border-rule px-4 py-3 text-sm">
                  <p class="font-semibold text-ink tabular-nums">
                    ${escapeHtml(c.classRange || '')}${age ? ` · ${escapeHtml(age)}` : ''} · ${escapeHtml(c.sessionsLabel || '')}
                  </p>
                  <p class="mt-1 text-ink-muted leading-snug">${escapeHtml(c.outcomeSummary || '')}</p>
                </div>
              `;
            } else {
              preview.innerHTML = '';
            }
          }
        }
      });
    };

    if (step === 1) {
      bindInput('enquiry-child-name', 'childName');
      bindInput('enquiry-class', 'childClass');
      bindInput('enquiry-course', 'courseSlug');

      container.querySelector('[data-enquiry-next]')?.addEventListener('click', () => {
        const stepErrors = validateStep1();
        errors = {
          ...errors,
          childName: stepErrors.childName,
          childClass: stepErrors.childClass,
          courseSlug: stepErrors.courseSlug,
        };
        const keys = Object.keys(stepErrors);
        if (keys.length > 0) {
          render();
          focusFirstError(keys);
          return;
        }
        step = 2;
        render();
        requestAnimationFrame(() => {
          container.querySelector('[data-enquiry-form]')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });
    } else {
      bindInput('enquiry-parent-name', 'parentName');
      bindInput('enquiry-phone', 'phone');
      bindInput('enquiry-email', 'email');
      bindInput('enquiry-batch-time', 'preferredBatchTime');
      bindInput('enquiry-message', 'message');
      bindInput('enquiry-consent', 'consent', true);

      container.querySelectorAll('[data-enquiry-back]').forEach((btn) => {
        btn.addEventListener('click', () => {
          step = 1;
          render();
          requestAnimationFrame(() => {
            container.querySelector('[data-enquiry-form]')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
        });
      });
    }

    formEl?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (step === 1) {
        container.querySelector('[data-enquiry-next]')?.click();
        return;
      }

      const validationErrors = validateStep2();
      errors = validationErrors;
      const keys = Object.keys(validationErrors);
      if (keys.length > 0) {
        render();
        focusFirstError(keys);
        return;
      }

      isSubmitting = true;
      submitError = null;
      render();

      try {
        await submitPublicEnquiry({
          childName: form.childName.trim(),
          childClass: form.childClass,
          courseSlug: form.courseSlug,
          courseTitle: getCourseLabel(form.courseSlug, config.courses),
          parentName: form.parentName.trim(),
          phone: normalizeIndianPhone(form.phone),
          email: form.email.trim(),
          preferredBatchTime: form.preferredBatchTime,
          message: form.message.trim(),
          consent: form.consent,
          enquiryType: config.enquiryType,
        });
        submitted = true;
        isSubmitting = false;
        render();
        if (typeof config.onSuccess === 'function') config.onSuccess();
      } catch (err) {
        isSubmitting = false;
        const detail = formatReadableError(err);
        submitError = isQuotaExceededError(err)
          ? `Our enquiry service has reached its daily limit (${detail}). Please message us directly on WhatsApp or call us.`
          : `Could not save your enquiry: ${detail}`;
        render();
      }
    });
  }

  render();

  return {
    update(patch = {}) {
      config = { ...config, ...patch };
      if (patch.preselectedCourseSlug && !form.courseSlug) {
        form.courseSlug = patch.preselectedCourseSlug;
      }
      if (patch.preselectedClass && !form.childClass) {
        form.childClass = patch.preselectedClass;
      }
      render();
    },
    setEnquiryType(type, heading, subtext, submitLabel) {
      config.enquiryType = type;
      if (heading !== undefined) config.heading = heading;
      if (subtext !== undefined) config.subtext = subtext;
      if (submitLabel !== undefined) config.submitLabel = submitLabel;
      render();
    },
    setCourses(courses) {
      config.courses = Array.isArray(courses) ? courses : [];
      render();
    },
  };
}
