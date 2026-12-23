import { icon, socialIcon } from './icons.js';
import { SITE_INFO } from './site-data.js';
import { fetchPublicCourses } from './db.js';
import { buildEnrolUrl, buildWhatsAppUrl, escapeHtml, safeUrl, setPageSeo } from './utils.js';
import { mountEnquiryForm, mountPublicShell } from './components.js';

setPageSeo({
  title: 'Contact Us – Topper Shiksha',
  description:
    'Call, WhatsApp, email, or visit SmartPath EduTech Private Limited (Topper Shiksha) in KR Puram, Bangalore.',
});

mountPublicShell({
  currentPath: '/contact',
  onBookTrial: () => {
    window.location.href = buildEnrolUrl({ type: 'free-trial' });
  },
});

const main = document.getElementById('main-content');
main.innerHTML = `
  <div class="bg-background min-h-[75vh]">
    <section class="bg-tint border-b border-rule py-16">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <p class="text-sm font-semibold text-accent uppercase tracking-wide">Contact Us</p>
        <h1 class="mt-2 text-3xl sm:text-5xl font-bold text-ink leading-tight">
          Speak with our admissions team
        </h1>
        <p class="mt-4 text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed">
          Questions about courses, robotics kits, or school partnerships? Reach ${escapeHtml(SITE_INFO.companyName)} by email, phone, WhatsApp, or visit our KR Puram office.
        </p>
      </div>
    </section>

    <section class="py-16">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div class="lg:col-span-5">
          <div class="rounded-2xl bg-surface border border-rule p-6 sm:p-8 space-y-6 shadow-soft">
            <div>
              <p class="text-sm font-semibold text-ink-muted">Company</p>
              <p class="mt-1 text-xl font-bold text-ink">${escapeHtml(SITE_INFO.companyName)}</p>
            </div>

            <div class="flex items-start gap-4 border-t border-rule pt-6">
              ${icon('mail', 'h-5 w-5 text-accent shrink-0 mt-1')}
              <div>
                <p class="text-sm font-semibold text-ink-muted">Email</p>
                <a href="${escapeHtml(SITE_INFO.emailHref)}" class="text-base font-bold text-ink hover:text-primary hover:underline break-all">
                  ${escapeHtml(SITE_INFO.email)}
                </a>
              </div>
            </div>

            <div class="flex items-start gap-4 border-t border-rule pt-6">
              ${icon('phone', 'h-5 w-5 text-accent shrink-0 mt-1')}
              <div>
                <p class="text-sm font-semibold text-ink-muted">Phone</p>
                <a href="${escapeHtml(SITE_INFO.phoneHref)}" class="text-lg font-bold text-ink hover:text-primary hover:underline tabular-nums">
                  ${escapeHtml(SITE_INFO.phoneDisplay)}
                </a>
              </div>
            </div>

            <div class="flex items-start gap-4 border-t border-rule pt-6">
              ${icon('message-circle', 'h-5 w-5 text-success shrink-0 mt-1')}
              <div>
                <p class="text-sm font-semibold text-ink-muted">WhatsApp</p>
                <a href="${escapeHtml(buildWhatsAppUrl())}" target="_blank" rel="noopener noreferrer" class="text-base font-bold text-success hover:underline tabular-nums">
                  +91 9535801046
                </a>
              </div>
            </div>

            <div class="flex items-start gap-4 border-t border-rule pt-6">
              ${icon('map-pin', 'h-5 w-5 text-accent shrink-0 mt-1')}
              <div>
                <p class="text-sm font-semibold text-ink-muted">Address</p>
                <a href="${escapeHtml(safeUrl(SITE_INFO.addressMapsUrl))}" target="_blank" rel="noopener noreferrer" class="text-base font-medium text-ink hover:text-primary hover:underline">
                  ${escapeHtml(SITE_INFO.addressLine)}
                </a>
              </div>
            </div>

            <div class="flex items-start gap-4 border-t border-rule pt-6">
              ${icon('clock', 'h-5 w-5 text-accent shrink-0 mt-1')}
              <div>
                <p class="text-sm font-semibold text-ink-muted">Office hours</p>
                <p class="text-base font-medium text-ink">${escapeHtml(SITE_INFO.officeHours)}</p>
              </div>
            </div>

            <div class="border-t border-rule pt-6">
              <p class="text-sm font-semibold text-ink-muted mb-3">Connect with us</p>
              <div class="flex flex-wrap gap-3">
                ${SITE_INFO.socialLinks
                  .map(
                    (social) => `
                    <a
                      href="${escapeHtml(safeUrl(social.href))}"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="${escapeHtml(social.ariaLabel)}"
                      class="inline-flex items-center justify-center h-11 w-11 rounded-lg bg-tint border border-rule text-ink hover:bg-button hover:text-on-accent hover:border-button active:scale-[0.96] transition-all duration-150"
                    >
                      ${socialIcon(social.platform)}
                    </a>
                  `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>

        <div id="contact-form-mount" class="lg:col-span-7"></div>
      </div>
    </section>
  </div>
`;

const formController = mountEnquiryForm(document.getElementById('contact-form-mount'), {
  courses: [],
  heading: 'Send a message',
  subtext: 'Fill in the form and our team will call you back with helpful answers.',
  submitLabel: 'Send message',
});

fetchPublicCourses()
  .then((courses) => formController?.setCourses(courses))
  .catch(() => {});
