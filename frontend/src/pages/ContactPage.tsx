import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { buildWhatsAppUrl, SITE_INFO } from '../data/siteData';
import { EnquiryForm } from '../components/EnquiryForm';
import { SocialIcon } from '../components/Footer';
import { PhoneContact } from '../components/PhoneContact';
import { PageBanner } from '../components/PageBanner';
import { usePageSeo } from '../utils/seo';

export function ContactPage() {
  usePageSeo({
    title: 'Contact Us – Topper Shiksha',
    description:
      'Call, WhatsApp, email, or visit SmartPath EduTech Private Limited (Topper Shiksha) in KR Puram, Bangalore.',
  });

  return (
    <div className="bg-background min-h-[75vh]">
      <PageBanner title="Contact Us" breadcrumbLabel="Contact" />

      {/* Intro + Contact detail cards beside Enquiry form */}
      <section className="bg-background border-b border-rule py-14 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-bold text-primary leading-tight">
              Speak with our admissions team
            </h2>
            <p className="mt-3 body-copy max-w-2xl">
              Questions about courses, robotics kits, or school partnerships? Reach {SITE_INFO.companyName} by email, phone, WhatsApp, or visit our KR Puram office.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left column (above form on mobile, beside form on desktop): 4 contact detail cards + office info */}
            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                <div className="rounded-2xl bg-surface border border-rule p-5 shadow-soft flex items-start gap-4 transition-all duration-200 hover:border-primary/50 hover:shadow-soft-hover">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-tint border border-primary/20 text-primary shrink-0">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Phone</p>
                    <div className="mt-1 text-base sm:text-lg min-h-[36px] flex items-center">
                      <PhoneContact />
                    </div>
                  </div>
                </div>

                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-2xl bg-surface border border-rule p-5 shadow-soft flex items-start gap-4 transition-all duration-200 hover:border-success hover:shadow-soft-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-success-tint border border-accent-border text-success-dark shrink-0">
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">WhatsApp</p>
                    <p className="mt-1 text-base sm:text-lg font-bold text-success-dark group-hover:underline tabular-nums min-h-[36px] flex items-center gap-1.5">
                      <span>+91 9535801046</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </p>
                  </div>
                </a>

                <a
                  href={SITE_INFO.emailHref}
                  className="group rounded-2xl bg-surface border border-rule p-5 shadow-soft flex items-start gap-4 transition-all duration-200 hover:border-primary/50 hover:shadow-soft-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-tint border border-primary/20 text-primary shrink-0">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Email</p>
                    <p className="mt-1 text-base font-bold text-ink group-hover:text-primary group-hover:underline break-all min-h-[36px] flex items-center">
                      {SITE_INFO.email}
                    </p>
                  </div>
                </a>

                <a
                  href={SITE_INFO.addressMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-2xl bg-surface border border-rule p-5 shadow-soft flex items-start gap-4 transition-all duration-200 hover:border-primary/50 hover:shadow-soft-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-tint border border-primary/20 text-primary shrink-0">
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Address</p>
                    <p className="mt-1 text-sm sm:text-base font-semibold text-ink group-hover:text-primary group-hover:underline leading-snug">
                      {SITE_INFO.addressLine}
                    </p>
                  </div>
                </a>
              </div>

              <div className="rounded-2xl bg-tint border border-rule p-5 sm:p-6 space-y-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Company</p>
                  <p className="mt-1 text-lg font-bold text-primary leading-snug">
                    {SITE_INFO.companyName}
                  </p>
                </div>

                <div className="flex items-start gap-3.5 border-t border-rule pt-4">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-surface border border-rule text-primary shrink-0">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Office hours</p>
                    <p className="mt-0.5 text-base font-semibold text-ink">
                      {SITE_INFO.officeHours}
                    </p>
                  </div>
                </div>

                <div className="border-t border-rule pt-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-muted mb-3">
                    Connect with us
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {SITE_INFO.socialLinks.map((social) => (
                      <a
                        key={social.label}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={social.ariaLabel}
                        className="inline-flex items-center justify-center h-11 w-11 rounded-xl bg-surface border border-rule text-ink hover:bg-button hover:text-on-accent hover:border-button active:scale-[0.96] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <SocialIcon platform={social.platform} />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right column (below contact cards on mobile, beside on desktop): Enquiry form */}
            <div className="lg:col-span-7">
              <EnquiryForm
                heading="Send a message"
                subtext="Fill in the form and our team will call you back with helpful answers."
                submitLabel="Send message"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Full-width map / directions card below */}
      <section className="bg-tint py-14 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="w-full rounded-2xl bg-surface border border-rule p-6 sm:p-8 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary-tint border border-primary/20 text-primary shrink-0">
                <MapPin className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-accent-text">
                  Address
                </p>
                <p className="mt-1 text-lg sm:text-xl font-bold text-primary leading-snug">
                  {SITE_INFO.companyName}
                </p>
                <p className="mt-1.5 body-copy max-w-2xl">
                  {SITE_INFO.addressLine}
                </p>
              </div>
            </div>

            <a
              href={SITE_INFO.addressMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary min-h-[48px] px-6 shrink-0 w-full sm:w-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{SITE_INFO.addressMapsUrl.includes('maps') ? 'Google Maps' : 'Directions'}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
