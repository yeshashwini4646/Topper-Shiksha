import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string, hash?: string) => void;
}

type NavKey = 'home' | 'enroll' | 'courses' | 'why-us' | 'reviews' | 'gallery';

const NAV_ITEMS: { key: NavKey; label: string; path: string; hash?: string }[] = [
  { key: 'home', label: 'Home', path: '/' },
  { key: 'enroll', label: 'Enroll', path: '/enroll' },
  { key: 'courses', label: 'Courses', path: '/', hash: 'courses' },
  { key: 'why-us', label: 'Why us', path: '/', hash: 'why-us' },
  { key: 'reviews', label: 'Reviews', path: '/', hash: 'reviews' },
  { key: 'gallery', label: 'Gallery', path: '/', hash: 'gallery' },
];

const HOME_SECTION_IDS: { id: string; key: NavKey }[] = [
  { id: 'courses', key: 'courses' },
  { id: 'why-us', key: 'why-us' },
  { id: 'reviews', key: 'reviews' },
  { id: 'gallery', key: 'gallery' },
];

export function Header({ currentPath, onNavigate }: HeaderProps) {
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

  return (
    <header className="sticky top-0 z-40 bg-nav text-white border-b border-white/15">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[72px] flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-4">
        {/* Untouched white logo anchored left on #1F1A4D deep navy bar */}
        <div className="flex items-center justify-start">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, 'home', '/')}
            className="inline-flex items-center min-h-[44px] shrink-0 focus-visible:outline-white"
            aria-label="Topper Shiksha Home"
          >
            <BrandLogo variant="dark" />
          </a>
        </div>

        {/* Centred bold white links in exact order: Home, Enroll, Courses, Why us, Reviews, Gallery */}
        <nav
          className="hidden lg:flex items-center justify-center gap-7"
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
                className={`text-base font-bold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors duration-150 focus-visible:outline-white ${
                  isActive
                    ? 'text-highlight border-highlight'
                    : 'text-white border-transparent hover:text-highlight/90 hover:border-white/40'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right balancer on desktop + Hamburger menu toggle on mobile */}
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center h-11 w-11 rounded-lg text-white hover:bg-white/10 active:scale-[0.96] transition-all duration-150 focus-visible:outline-white"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="lg:hidden menu-open-anim border-t border-white/15 bg-nav px-4 py-3 shadow-soft"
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
                  className={`flex items-center min-h-[48px] px-3 text-base font-bold border-b border-white/10 last:border-b-0 rounded-lg transition-colors focus-visible:outline-white ${
                    isActive
                      ? 'text-highlight bg-white/10'
                      : 'text-white hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
