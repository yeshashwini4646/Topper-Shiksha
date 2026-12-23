import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { buildWhatsAppUrl, SITE_INFO } from '../data/siteData';
import { EnquiryForm } from '../components/EnquiryForm';
import { SocialIcon } from '../components/Footer';
import { PhoneContact } from '../components/PhoneContact';
import { usePageSeo } from '../utils/seo';

export function ContactPage() {
  usePageSeo({
    title: 'Contact Us – Topper Shiksha',
    description:
      'Call, WhatsApp, email, or visit SmartPath EduTech Private Limited (Topper Shiksha) in KR Puram, Bangalore.',
  });

  return (
    <div className="bg-background min-h-[75vh]">
      <section className="bg-tint border-b border-rule py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-bold text-accent-text uppercase tracking-wide">Contact Us</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-bold text-primary leading-tight">
            Speak with our admissions team
          </h1>
          <p className="mt-4 text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed">
            Questions about courses, robotics kits, or school partnerships? Reach {SITE_INFO.companyName} by email, phone, WhatsApp, or visit our KR Puram office.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-surface border border-rule p-6 sm:p-8 space-y-6 shadow-soft">
              <div>
                <p className="text-sm font-semibold text-ink-muted">Company</p>
                <p className="mt-1 text-xl font-bold text-ink">
                  {SITE_INFO.companyName}
                </p>
              </div>

              <div className="flex items-start gap-4 border-t border-rule pt-6">
                <Mail className="h-5 w-5 text-primary shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink-muted">Email</p>
                  <a
                    href={SITE_INFO.emailHref}
                    className="text-base font-bold text-ink hover:text-primary hover:underline break-all"
                  >
                    {SITE_INFO.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4 border-t border-rule pt-6">
                <Phone className="h-5 w-5 text-primary shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink-muted">Phone</p>
                  <div className="mt-0.5 text-lg">
                    <PhoneContact />
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-4 border-t border-rule pt-6">
                <MessageCircle className="h-5 w-5 text-success-dark shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink-muted">WhatsApp</p>
                  <a
                    href={buildWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-base font-bold text-success-dark hover:underline tabular-nums"
                  >
                    +91 9535801046
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4 border-t border-rule pt-6">
                <MapPin className="h-5 w-5 text-primary shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink-muted">Address</p>
                  <a
                    href={SITE_INFO.addressMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-base font-medium text-ink hover:text-primary hover:underline"
                  >
                    {SITE_INFO.addressLine}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4 border-t border-rule pt-6">
                <Clock className="h-5 w-5 text-primary shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink-muted">Office hours</p>
                  <p className="text-base font-medium text-ink">
                    {SITE_INFO.officeHours}
                  </p>
                </div>
              </div>

              <div className="border-t border-rule pt-6">
                <p className="text-sm font-semibold text-ink-muted mb-3">Connect with us</p>
                <div className="flex flex-wrap gap-3">
                  {SITE_INFO.socialLinks.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.ariaLabel}
                      className="inline-flex items-center justify-center h-11 w-11 rounded-lg bg-tint border border-rule text-ink hover:bg-button hover:text-on-accent hover:border-button active:scale-[0.96] transition-all duration-150"
                    >
                      <SocialIcon platform={social.platform} />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <EnquiryForm
              heading="Send a message"
              subtext="Fill in the form and our team will call you back with helpful answers."
              submitLabel="Send message"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
