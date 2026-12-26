import type { MouseEvent } from 'react';

interface PageBannerProps {
  title: string;
  breadcrumbLabel: string;
  onNavigate?: (path: string) => void;
}

export function PageBanner({ title, breadcrumbLabel, onNavigate }: PageBannerProps) {
  const handleHomeClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate('/');
  };

  return (
    <section className="bg-primary text-white min-h-[120px] sm:min-h-[160px] py-6 sm:py-8 flex items-center">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 className="font-[var(--font-heading)] text-3xl sm:text-4xl font-bold text-white leading-tight">
          {title}
        </h1>
        <nav
          aria-label="Breadcrumb"
          className="mt-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-white/90"
        >
          <a
            href="/"
            onClick={handleHomeClick}
            className="hover:text-white hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-sm"
          >
            Home
          </a>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-white">
            {breadcrumbLabel}
          </span>
        </nav>
      </div>
    </section>
  );
}
