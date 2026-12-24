import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string, hash?: string) => void;
  onBookTrial: () => void;
}

type NavKey =
  | 'home'
  | 'enroll'
  | 'classes'
  | 'courses'
  | 'why-us'
  | 'reviews'
  | 'gallery'
  | 'schools'
  | 'trainers';

const NAV_ITEMS: { key: NavKey; label: string; path: string; hash?: string }[] = [
  { key: 'home', label: 'Home', path: '/' },
  { key: 'classes', label: 'Classes', path: '/', hash: 'classes' },
  { key: 'courses', label: 'Courses', path: '/', hash: 'courses' },
  { key: 'enroll', label: 'Enroll', path: '/enroll' },
  { key: 'why-us', label: 'Why us', path: '/', hash: 'why-us' },
  { key: 'reviews', label: 'Reviews', path: '/', hash: 'reviews' },
  { key: 'gallery', label: 'Gallery', path: '/', hash: 'gallery' },
  { key: 'schools', label: 'For Schools', path: '/school-registration' },
  { key: 'trainers', label: 'For Trainers', path: '/trainer-registration' },
];

const HOME_SECTION_IDS: { id: string; key: NavKey }[] = [
  { id: 'classes', key: 'classes' },
  { id: 'courses', key: 'courses' },
  { id: 'why-us', key: 'why-us' },
  { id: 'reviews', key: 'reviews' },
  { id: 'gallery', key: 'gallery' },
];

export function Header({ currentPath, onNavigate, onBookTrial }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<NavKey>('home');

  // Track which Home section is in view so the active nav link highlights accurately
  useEffect(() => {
    if (currentPath !== '/') return;

    const updateActiveOnScroll = () => {
      const scrollPos = window.scrollY + 140;
      let current: NavKey = 'home';

      for (const sec of HOME_SECTION_IDS) {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= scrollPos) {
          current = sec.key;
        }
      }
      setActiveSection(current);
    };

    updateActiveOnScroll();
    window.addEventListener('scroll', updateActiveOnScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateActiveOnScroll);
  }, [currentPath]);

  const resolvedActive: NavKey | null =
    currentPath === '/enroll' || currentPath === '/enrol'
      ? 'enroll'
      : currentPath === '/school-registration' || currentPath === '/school-registration/'
      ? 'schools'
      : currentPath === '/trainer-registration' || currentPath === '/trainer-registration/'
      ? 'trainers'
      : currentPath.startsWith('/courses')
      ? 'courses'
      : currentPath === '/'
      ? activeSection
      : null;

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    key: NavKey,
    path: string,
    hash?: string
  ) => {
    e.preventDefault();
    setMenuOpen(false);
    if (path === '/') {
      setActiveSection(key);
    }
    onNavigate(path, hash);
    if (path === '/' && !hash && currentPath === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleTrialClick = () => {
    setMenuOpen(false);
    onBookTrial();
  };

  const handleRegisterClick = () => {
    setMenuOpen(false);
    onNavigate('/enroll');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md text-ink border-b border-rule shadow-[0_2px_12px_rgba(29,95,209,0.06)]">
      <div className="max-w-[1280px] mx-auto px-2.5 min-[375px]:px-4 sm:px-6 lg:px-8 h-16 lg:h-[72px] flex items-center justify-between gap-1.5 min-[375px]:gap-2.5 lg:gap-4">
        {/* Dark-text logo anchored left on light header */}
        <div className="flex items-center justify-start shrink-0">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, 'home', '/')}
            className="inline-flex items-center min-h-[44px] shrink-0 focus-visible:outline-primary"
            aria-label="Topper Shiksha Home"
          >
            <BrandLogo variant="light" />
          </a>
        </div>

        {/* Centred bold links */}
        <nav
          className="hidden lg:flex items-center justify-center gap-2 xl:gap-4"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = resolvedActive === item.key;
            return (
              <a
                key={item.key}
                href={item.hash ? `/#${item.hash}` : item.path}
                onClick={(e) => handleLinkClick(e, item.key, item.path, item.hash)}
                aria-current={isActive ? 'page' : undefined}
                className={`text-[12px] xl:text-[14px] font-bold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors duration-150 focus-visible:outline-primary ${
                  isActive
                    ? 'text-primary border-primary'
                    : 'text-ink border-transparent hover:text-primary hover:border-rule'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right CTAs on desktop/tablet + compact Book a Demo button & Hamburger toggle on mobile */}
        <div className="flex items-center justify-end gap-1 min-[375px]:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRegisterClick}
            className="hidden sm:inline-flex btn-secondary min-h-[40px] lg:min-h-[42px] px-3 xl:px-5 text-xs shrink-0"
          >
            Register
          </button>

          <button
            type="button"
            onClick={handleTrialClick}
            className="hidden lg:inline-flex btn-primary min-h-[42px] px-3.5 xl:px-5 text-xs xl:text-[13px] shrink-0"
          >
            Book a Demo
          </button>

          <button
            type="button"
            onClick={handleTrialClick}
            className="lg:hidden btn-primary min-h-[36px] min-[375px]:min-h-[38px] px-2 min-[375px]:px-3 text-[9.5px] min-[375px]:text-[11px] sm:text-xs tracking-normal sm:tracking-[0.02em] whitespace-nowrap shrink-0"
          >
            Book a Demo
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center h-10 w-10 min-[375px]:h-11 min-[375px]:w-11 rounded-lg text-ink hover:bg-tint border border-transparent hover:border-rule active:scale-[0.96] transition-all duration-150 focus-visible:outline-primary"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {menuOpen ? <X className="h-5 w-5 min-[375px]:h-6 min-[375px]:w-6" /> : <Menu className="h-5 w-5 min-[375px]:h-6 min-[375px]:w-6" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="lg:hidden menu-open-anim border-t border-rule bg-nav px-4 py-3 shadow-soft"
        >
          <div className="flex flex-col">
            {NAV_ITEMS.map((item) => {
              const isActive = resolvedActive === item.key;
              return (
                <a
                  key={item.key}
                  href={item.hash ? `/#${item.hash}` : item.path}
                  onClick={(e) => handleLinkClick(e, item.key, item.path, item.hash)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center min-h-[48px] px-3 text-base font-bold border-b border-rule rounded-lg transition-colors focus-visible:outline-primary ${
                    isActive
                      ? 'text-primary bg-tint'
                      : 'text-ink hover:bg-tint'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleRegisterClick}
                className="btn-secondary w-full min-h-[48px] text-base font-bold"
              >
                Register
              </button>
              <button
                type="button"
                onClick={handleTrialClick}
                className="btn-primary w-full min-h-[48px] text-base"
              >
                Book a Demo
              </button>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
