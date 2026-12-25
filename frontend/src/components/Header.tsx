import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string, hash?: string) => void;
  onBookTrial: () => void;
}

type NavKey =
  | 'home'
  | 'about'
  | 'courses'
  | 'gallery'
  | 'schools'
  | 'trainers'
  | 'contact'
  | 'enroll';

const PRIMARY_NAV_ITEMS: { key: NavKey; label: string; path: string }[] = [
  { key: 'home', label: 'Home', path: '/' },
  { key: 'about', label: 'About', path: '/about' },
  { key: 'courses', label: 'Courses', path: '/courses' },
  { key: 'gallery', label: 'Gallery', path: '/gallery' },
  { key: 'schools', label: 'School Registration', path: '/school-registration' },
  { key: 'trainers', label: 'Trainer Registration', path: '/trainer-registration' },
  { key: 'contact', label: 'Contact', path: '/contact' },
];

const MOBILE_EXTRA_ITEMS: { key: NavKey; label: string; path: string }[] = [];

function resolveActiveKey(currentPath: string): NavKey | null {
  const clean = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');
  if (clean === '/') return 'home';
  if (clean === '/about') return 'about';
  if (clean === '/courses' || clean.startsWith('/courses/')) return 'courses';
  if (clean === '/gallery') return 'gallery';
  if (clean === '/school-registration') return 'schools';
  if (clean === '/trainer-registration') return 'trainers';
  if (clean === '/contact') return 'contact';
  if (clean === '/enroll' || clean === '/enrol') return 'enroll';
  return null;
}

export function Header({ currentPath, onNavigate, onBookTrial }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const resolvedActive = resolveActiveKey(currentPath);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    setMenuOpen(false);
    onNavigate(path);
    if (path === '/' && currentPath === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleTrialClick = () => {
    setMenuOpen(false);
    onBookTrial();
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md text-ink border-b border-rule shadow-[0_2px_12px_rgba(29,95,209,0.06)]">
      <div className="max-w-[1280px] mx-auto px-2.5 min-[375px]:px-4 sm:px-6 lg:px-8 h-16 lg:h-[72px] flex items-center justify-between gap-1.5 min-[375px]:gap-2.5 lg:gap-4">
        <div className="flex items-center justify-start shrink-0">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-center min-h-[44px] shrink-0 focus-visible:outline-primary"
            aria-label="Topper Shiksha Home"
          >
            <BrandLogo variant="light" />
          </a>
        </div>

        <nav
          className="hidden lg:flex items-center justify-center gap-3 xl:gap-5"
          aria-label="Primary navigation"
        >
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive = resolvedActive === item.key;
            return (
              <a
                key={item.key}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                aria-current={isActive ? 'page' : undefined}
                className={`text-[12px] xl:text-[13.5px] font-bold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors duration-150 focus-visible:outline-primary ${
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

        <div className="flex items-center justify-end gap-1 min-[375px]:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTrialClick}
            className="hidden lg:inline-flex btn-primary min-h-[40px] px-3 xl:px-4 text-[11px] xl:text-xs whitespace-nowrap shrink-0"
          >
            Book Free Trial
          </button>

          <button
            type="button"
            onClick={handleTrialClick}
            className="lg:hidden btn-primary min-h-[36px] min-[375px]:min-h-[38px] px-2 min-[375px]:px-3 text-[9.5px] min-[375px]:text-[11px] sm:text-xs tracking-normal sm:tracking-[0.02em] whitespace-nowrap shrink-0"
          >
            Book Free Trial
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center h-10 w-10 min-[375px]:h-11 min-[375px]:w-11 rounded-lg text-ink hover:bg-tint border border-transparent hover:border-rule active:scale-[0.96] transition-all duration-150 focus-visible:outline-primary"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {menuOpen ? (
              <X className="h-5 w-5 min-[375px]:h-6 min-[375px]:w-6" />
            ) : (
              <Menu className="h-5 w-5 min-[375px]:h-6 min-[375px]:w-6" />
            )}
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
            {[...PRIMARY_NAV_ITEMS, ...MOBILE_EXTRA_ITEMS].map((item) => {
              const isActive = resolvedActive === item.key;
              return (
                <a
                  key={item.key}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center min-h-[48px] px-3 text-base font-bold border-b border-rule rounded-lg transition-colors focus-visible:outline-primary ${
                    isActive ? 'text-primary bg-tint' : 'text-ink hover:bg-tint'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}

            <div className="mt-3">
              <button
                type="button"
                onClick={handleTrialClick}
                className="btn-primary w-full min-h-[48px] text-base"
              >
                Book Free Trial
              </button>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
