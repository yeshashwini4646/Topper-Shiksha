import { icon } from './icons.js';
import { fetchPublicCourses } from './db.js';
import { buildEnrolUrl, escapeHtml, getAgeGroupLabel, setPageSeo } from './utils.js';
import { mountEnquiryForm, mountPublicShell } from './components.js';

const params = new URLSearchParams(window.location.search);
const preselectedCourseSlug = params.get('course') || '';
const preselectedClass = params.get('class') || '';
const isFreeTrial = params.get('type') === 'free-trial';
const enquiryType = isFreeTrial ? 'Free trial' : 'General';
const currentPath = window.location.pathname === '/enrol' ? '/enrol' : '/enroll';

mountPublicShell({
  currentPath,
  onBookTrial: () => {
    window.location.href = buildEnrolUrl({
      type: 'free-trial',
      courseSlug: preselectedCourseSlug || undefined,
      childClass: preselectedClass || undefined,
    });
  },
});

const main = document.getElementById('main-content');
let formController = null;

function render(courses) {
  const course = courses.find((c) => c.slug === preselectedCourseSlug) || null;
  const ageGroup = course ? getAgeGroupLabel(course.classes, course.classRange) : '';

  setPageSeo({
    title: isFreeTrial
      ? course
        ? `Book a free ${course.title} trial – Topper Shiksha`
        : 'Book a free trial – Topper Shiksha'
      : course
      ? `Enquire for ${course.title} – Topper Shiksha`
      : 'Enroll or Enquire – Topper Shiksha',
    description: isFreeTrial
      ? 'Book a free live trial class with Topper Shiksha and pick a preferred slot for your child.'
      : course
      ? `Submit a course-specific enquiry for ${course.title} (${course.classRange}).`
      : 'Submit an enquiry or enrollment request for Topper Shiksha skill courses.',
  });

  const formHeading = isFreeTrial
    ? course
      ? `Book a free ${course.title} trial`
      : 'Book a free trial class'
    : course
    ? `${course.title} enrollment enquiry`
    : 'Student enrollment enquiry';

  const formSubmitLabel = isFreeTrial
    ? 'Book a free trial'
    : course
    ? `Submit ${course.title} enquiry`
    : 'Submit enquiry';

  const backHref = course ? `/courses/${encodeURIComponent(course.slug)}` : '/courses';
  const backLabel = course ? `Back to ${course.title}` : 'Browse courses';

  main.innerHTML = `
    <div class="bg-tint min-h-[75vh] py-12 sm:py-16">
      <div class="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8">
        <a
          href="${escapeHtml(backHref)}"
          class="inline-flex items-center gap-2 min-h-[44px] text-base font-semibold text-ink-muted hover:text-ink mb-6"
        >
          ${icon('arrow-left', 'h-4 w-4')}
          <span>${escapeHtml(backLabel)}</span>
        </a>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div class="lg:col-span-5">
            <p class="inline-flex items-center gap-2 text-sm font-semibold text-accent uppercase tracking-wide">
              ${isFreeTrial ? icon('calendar-check', 'h-4 w-4') : ''}
              <span>${isFreeTrial ? 'Free Trial' : course ? 'Course Enquiry' : 'Enroll & Enquiry'}</span>
            </p>
            <h1 class="mt-2 text-3xl sm:text-4xl font-bold text-ink leading-tight">
              ${
                isFreeTrial
                  ? course
                    ? escapeHtml(`Book a free ${course.title} trial`)
                    : 'Book a free trial'
                  : course
                  ? escapeHtml(`Enquire about ${course.title}`)
                  : 'Reserve your child’s batch enquiry'
              }
            </h1>
            <p class="mt-3 text-base text-ink-muted leading-relaxed">
              ${
                isFreeTrial
                  ? 'Pick a convenient time and try a live interactive class with no payment required.'
                  : 'No payment on this form. Our team will share batch timings and seat availability.'
              }
            </p>

            ${
              course
                ? `
                <div class="mt-6 rounded-2xl bg-surface border border-rule p-6 shadow-soft">
                  <p class="text-sm font-semibold text-success-dark">Selected course</p>
                  <p class="mt-1 text-xl font-bold text-ink">${escapeHtml(course.title)}</p>
                  <p class="mt-1 text-sm font-medium text-ink-muted tabular-nums">
                    ${escapeHtml(course.classRange || '')}${ageGroup ? ` · ${escapeHtml(ageGroup)}` : ''} · ${escapeHtml(course.sessionsLabel || '')}
                  </p>
                  ${
                    course.outcomeSummary
                      ? `<p class="mt-2 text-sm text-ink-muted leading-snug line-clamp-2">${escapeHtml(course.outcomeSummary)}</p>`
                      : ''
                  }
                </div>
              `
                : ''
            }

            <div class="mt-6 flex items-start gap-3 text-sm sm:text-base text-ink-muted">
              ${icon('shield-check', 'h-5 w-5 text-success shrink-0 mt-0.5')}
              <p>Your details are used strictly to schedule your child’s session or enquiry.</p>
            </div>
          </div>

          <div id="enrol-form-mount" class="lg:col-span-7"></div>
        </div>
      </div>
    </div>
  `;

  formController = mountEnquiryForm(document.getElementById('enrol-form-mount'), {
    courses,
    preselectedCourseSlug,
    preselectedClass,
    enquiryType,
    heading: formHeading,
    subtext: isFreeTrial
      ? 'Two quick steps to request a free live trial slot.'
      : 'Two quick steps to get matching batch timings.',
    submitLabel: formSubmitLabel,
  });
}

async function init() {
  render([]);
  try {
    const courses = await fetchPublicCourses();
    render(courses);
  } catch {
    formController?.setCourses([]);
  }
}

init();
