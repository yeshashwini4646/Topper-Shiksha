import { ArrowUp, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { buildWhatsAppUrl, SITE_INFO } from '../data/siteData';
import { BrandLogo } from './BrandLogo';
import { PhoneContact } from './PhoneContact';

interface SocialIconProps {
  platform: 'facebook' | 'youtube' | 'linkedin' | 'instagram' | 'whatsapp';
}

export function SocialIcon({ platform }: SocialIconProps) {
  if (platform === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
        <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.3v3H10v8h3.5z" />
      </svg>
    );
  }
  if (platform === 'youtube') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
        <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5A2.7 2.7 0 0 0 2.4 7.2 28.5 28.5 0 0 0 2 12a28.5 28.5 0 0 0 .4 4.8 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9A28.5 28.5 0 0 0 22 12a28.5 28.5 0 0 0-.4-4.8zM10 15.1V8.9l5.2 3.1-5.2 3.1z" />
      </svg>
    );
  }
  if (platform === 'linkedin') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
        <path d="M6.9 8.6a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM5.2 19.5v-9h3.4v9H5.2zm5.5-9H14v1.2h.1c.5-.8 1.6-1.5 3.2-1.5 3.4 0 4 2.2 4 5v4.3h-3.4v-3.8c0-.9 0-2.1-1.3-2.1s-1.5 1-1.5 2v3.9h-3.4v-9z" />
      </svg>
    );
  }
  if (platform === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
      </svg>
    );
  }
  return <MessageCircle className="h-5 w-5" aria-hidden="true" />;
}

interface FooterProps {
  onNavigate: (path: string, hash?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string, hash?: string) => {
    e.preventDefault();
    onNavigate(path, hash);
  };

  return (
    <footer className="bg-tint text-ink border-t border-rule pt-16 pb-24 md:pb-12">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered brand logo, company name, and social icons */}
        <div className="flex flex-col items-center text-center pb-12 border-b border-rule">
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="inline-flex items-center justify-center focus-visible:outline-primary"
            aria-label="Topper Shiksha Home"
          >
            <BrandLogo variant="light" size="lg" />
          </a>

          <p className="mt-4 font-[var(--font-heading)] text-xl font-bold text-primary">
            {SITE_INFO.companyName}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            {SITE_INFO.socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.ariaLabel}
                className="inline-flex items-center justify-center h-11 w-11 rounded-lg bg-surface border border-rule text-ink hover:bg-button hover:text-on-accent hover:border-button active:scale-[0.96] transition-all duration-150 focus-visible:outline-primary"
              >
                <SocialIcon platform={social.platform} />
              </a>
            ))}
          </div>
        </div>

        {/* Contact Us details + Quick links */}
        <div className="py-12 grid grid-cols-1 md:grid-cols-12 gap-10 border-b border-rule">
          <div className="md:col-span-7">
            <h2 className="text-2xl font-bold text-primary mb-6">Contact Us</h2>
            <ul className="space-y-4 text-base text-ink-muted">
              <li className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-primary shrink-0 mt-1" aria-hidden="true" />
                <a
                  href={SITE_INFO.emailHref}
                  className="text-ink hover:text-primary underline-offset-4 hover:underline break-all"
                >
                  {SITE_INFO.email}
                </a>
              </li>

              <li className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-primary shrink-0 mt-1" aria-hidden="true" />
                <PhoneContact />
              </li>

              <li className="flex items-start gap-3">
                <MessageCircle className="h-5 w-5 text-success-dark shrink-0 mt-1" aria-hidden="true" />
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink hover:text-primary underline-offset-4 hover:underline"
                >
                  WhatsApp: +91 9535801046
                </a>
              </li>

              <li className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-primary shrink-0 mt-1" aria-hidden="true" />
                <a
                  href={SITE_INFO.addressMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink hover:text-primary underline-offset-4 hover:underline"
                >
                  {SITE_INFO.addressLine}
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-5 md:flex md:flex-col md:items-end">
            <div>
              <h3 className="text-lg font-bold text-primary mb-4">Quick Links</h3>
              <ul className="grid grid-cols-2 gap-x-8 gap-y-2 text-base text-ink-muted">
                <li>
                  <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    Home
                  </a>
                </li>
                <li>
                  <a href="/about" onClick={(e) => handleLink(e, '/about')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    About
                  </a>
                </li>
                <li>
                  <a href="/courses" onClick={(e) => handleLink(e, '/courses')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    Courses
                  </a>
                </li>
                <li>
                  <a href="/gallery" onClick={(e) => handleLink(e, '/gallery')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    Gallery
                  </a>
                </li>
                <li>
                  <a href="/videos" onClick={(e) => handleLink(e, '/videos')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    Videos
                  </a>
                </li>
                <li>
                  <a href="/testimonials" onClick={(e) => handleLink(e, '/testimonials')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    Testimonials
                  </a>
                </li>
                <li>
                  <a href="/faq" onClick={(e) => handleLink(e, '/faq')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    FAQ
                  </a>
                </li>
                <li>
                  <a href="/contact" onClick={(e) => handleLink(e, '/contact')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    Contact
                  </a>
                </li>
                <li>
                  <a href="/summer-camp" onClick={(e) => handleLink(e, '/summer-camp')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    Summer Camp
                  </a>
                </li>
                <li>
                  <a href="/enroll" onClick={(e) => handleLink(e, '/enroll')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    Enroll now
                  </a>
                </li>
                <li>
                  <a href="/school-registration" onClick={(e) => handleLink(e, '/school-registration')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    School Registration
                  </a>
                </li>
                <li>
                  <a href="/trainer-registration" onClick={(e) => handleLink(e, '/trainer-registration')} className="hover:text-primary transition-colors inline-flex items-center min-h-[32px]">
                    Trainer Registration
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom bar with copyright, subtle Admin login link, and inline back-to-top button */}
        <div className="pt-8 md:pr-20 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-ink-muted">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2">
            <p>
              © {new Date().getFullYear()} {SITE_INFO.companyName}. All rights reserved.
            </p>
            <span aria-hidden="true" className="hidden sm:inline text-rule">·</span>
            <a
              href="/admin"
              onClick={(e) => handleLink(e, '/admin')}
              className="text-xs text-ink-muted hover:text-primary underline underline-offset-4 transition-colors inline-flex items-center min-h-[32px] focus-visible:outline-primary"
            >
              Admin login
            </a>
          </div>

          <button
            type="button"
            onClick={handleBackToTop}
            aria-label="Back to top"
            className="btn-secondary min-h-[44px] px-5 text-xs"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
            <span>Back to top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
