import { icon } from '../icons.js';
import { importStarterCatalogAdmin } from '../db.js';
import { formatReadableError } from '../firebase.js';
import { escapeHtml } from '../utils.js';

export function renderAdminOverview(container, state, { onGoToTab, onRefreshAll }) {
  const { enquiries, registrations, courses, gallery, testimonials } = state;
  let importing = false;
  let importMessage = null;
  let importError = null;

  function draw() {
    const newEnquiriesCount = enquiries.filter((e) => e.status === 'New').length;
    const visibleCoursesCount = courses.filter((c) => !c.hidden).length;
    const approvedTestimonialsCount = testimonials.filter((t) => t.approved).length;
    const paidCount = registrations.filter((r) => r.feeStatus === 'Paid').length;

    const counts = new Map();
    for (const e of enquiries) {
      const cur = counts.get(e.courseSlug) || {
        title: e.courseTitle || e.courseSlug,
        enquiries: 0,
        registrations: 0,
      };
      cur.enquiries += 1;
      counts.set(e.courseSlug, cur);
    }
    for (const r of registrations) {
      const cur = counts.get(r.courseSlug) || {
        title: r.courseTitle || r.courseSlug,
        enquiries: 0,
        registrations: 0,
      };
      cur.registrations += 1;
      counts.set(r.courseSlug, cur);
    }
    const popularCourses = Array.from(counts.entries())
      .map(([slug, data]) => ({
        slug,
        ...data,
        total: data.enquiries + data.registrations,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);

    const maxTotal = popularCourses[0]?.total || 1;
    const recentEnquiries = enquiries.slice(0, 5);

    // Strictly courses & gallery only — NEVER import placeholder reviews
    const needsCourses = courses.length === 0;
    const needsGallery = gallery.length === 0;
    const showStarterImport = needsCourses || needsGallery;

    container.innerHTML = `
      <div class="space-y-8">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            data-go-tab="enquiries"
            class="text-left rounded-2xl bg-surface border border-rule p-6 shadow-soft hover:shadow-soft-hover transition-shadow"
          >
            <div class="flex items-center justify-between gap-2">
              <p class="text-sm font-semibold text-ink-muted">New enquiries</p>
              ${icon('inbox', 'h-5 w-5 text-accent')}
            </div>
            <p class="mt-2 font-[var(--font-heading)] text-4xl font-bold text-ink tabular-nums">${newEnquiriesCount}</p>
            <p class="mt-1 text-sm text-ink-muted tabular-nums">${enquiries.length} total received</p>
          </button>

          <button
            type="button"
            data-go-tab="registrations"
            class="text-left rounded-2xl bg-surface border border-rule p-6 shadow-soft hover:shadow-soft-hover transition-shadow"
          >
            <div class="flex items-center justify-between gap-2">
              <p class="text-sm font-semibold text-ink-muted">Registrations</p>
              ${icon('clipboard-check', 'h-5 w-5 text-success')}
            </div>
            <p class="mt-2 font-[var(--font-heading)] text-4xl font-bold text-ink tabular-nums">${registrations.length}</p>
            <p class="mt-1 text-sm text-ink-muted tabular-nums">${paidCount} fee paid</p>
          </button>

          <button
            type="button"
            data-go-tab="courses"
            class="text-left rounded-2xl bg-surface border border-rule p-6 shadow-soft hover:shadow-soft-hover transition-shadow"
          >
            <div class="flex items-center justify-between gap-2">
              <p class="text-sm font-semibold text-ink-muted">Visible courses</p>
              ${icon('book-open', 'h-5 w-5 text-accent')}
            </div>
            <p class="mt-2 font-[var(--font-heading)] text-4xl font-bold text-ink tabular-nums">${visibleCoursesCount}</p>
            <p class="mt-1 text-sm text-ink-muted tabular-nums">${courses.length} total in catalog</p>
          </button>

          <button
            type="button"
            data-go-tab="testimonials"
            class="text-left rounded-2xl bg-surface border border-rule p-6 shadow-soft hover:shadow-soft-hover transition-shadow"
          >
            <div class="flex items-center justify-between gap-2">
              <p class="text-sm font-semibold text-ink-muted">Approved reviews</p>
              ${icon('message-square-quote', 'h-5 w-5 text-accent')}
            </div>
            <p class="mt-2 font-[var(--font-heading)] text-4xl font-bold text-ink tabular-nums">${approvedTestimonialsCount}</p>
            <p class="mt-1 text-sm text-ink-muted tabular-nums">${testimonials.length} total saved</p>
          </button>
        </div>

        ${
          showStarterImport
            ? `
            <div class="rounded-2xl bg-tint border border-rule p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="flex items-start gap-4">
                ${icon('database', 'h-6 w-6 text-accent shrink-0 mt-1')}
                <div>
                  <h2 class="text-lg font-bold text-ink">Initialise empty public collections</h2>
                  <p class="mt-1 text-sm text-ink-muted">
                    Missing in Firestore:
                    ${escapeHtml(
                      [
                        needsCourses ? '6 default courses' : '',
                        needsGallery ? 'site images' : '',
                      ]
                        .filter(Boolean)
                        .join(', ')
                    )}.
                    Import them once so public pages immediately display content.
                  </p>
                  ${importMessage ? `<p class="mt-2 text-sm font-semibold text-success-dark">${escapeHtml(importMessage)}</p>` : ''}
                  ${importError ? `<p class="mt-2 text-sm font-semibold text-error">${escapeHtml(importError)}</p>` : ''}
                </div>
              </div>
              <button type="button" data-import-starter ${importing ? 'disabled' : ''} class="btn-primary shrink-0">
                ${importing ? 'Importing...' : 'Import starter data'}
              </button>
            </div>
          `
            : ''
        }

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div class="lg:col-span-6 rounded-2xl bg-surface border border-rule p-6 shadow-soft">
            <h2 class="text-xl font-bold text-ink">Popular courses</h2>
            <p class="mt-1 text-sm text-ink-muted">Combined enquiries and registrations by course.</p>

            ${
              popularCourses.length === 0
                ? `<p class="mt-6 text-base text-ink-muted">No enquiries or registrations recorded yet.</p>`
                : `
                <ul class="mt-6 space-y-4">
                  ${popularCourses
                    .map((item) => {
                      const widthPct = Math.max(8, Math.round((item.total / maxTotal) * 100));
                      return `
                        <li>
                          <div class="flex items-center justify-between gap-2 text-sm mb-1.5">
                            <span class="font-bold text-ink truncate">${escapeHtml(item.title)}</span>
                            <span class="text-ink-muted tabular-nums shrink-0">${item.enquiries} enq · ${item.registrations} reg</span>
                          </div>
                          <div class="h-3 rounded-lg bg-tint overflow-hidden">
                            <div class="h-full rounded-lg bg-primary transition-all duration-200" style="width: ${widthPct}%"></div>
                          </div>
                        </li>
                      `;
                    })
                    .join('')}
                </ul>
              `
            }
          </div>

          <div class="lg:col-span-6 rounded-2xl bg-surface border border-rule p-6 shadow-soft">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-xl font-bold text-ink">Recent enquiries</h2>
              <button type="button" data-go-tab="enquiries" class="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline min-h-[32px]">
                <span>View all</span>
                ${icon('arrow-right', 'h-4 w-4')}
              </button>
            </div>

            ${
              recentEnquiries.length === 0
                ? `<p class="mt-6 text-base text-ink-muted">Submitted parent enquiries will appear here.</p>`
                : `
                <ul class="mt-4 divide-y divide-rule">
                  ${recentEnquiries
                    .map(
                      (item) => `
                      <li class="py-3 flex items-start justify-between gap-4">
                        <div class="min-w-0">
                          <p class="text-base font-bold text-ink truncate">${escapeHtml(item.childName)} (Class ${escapeHtml(item.childClass)})</p>
                          <p class="text-sm text-ink-muted truncate">${escapeHtml(item.courseTitle)} · Parent: ${escapeHtml(item.parentName)}</p>
                        </div>
                        <span class="text-xs font-bold px-2.5 py-1 rounded-lg bg-tint text-ink shrink-0">${escapeHtml(item.status)}</span>
                      </li>
                    `
                    )
                    .join('')}
                </ul>
              `
            }
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-go-tab]').forEach((btn) => {
      btn.addEventListener('click', () => onGoToTab(btn.dataset.goTab));
    });

    container.querySelector('[data-import-starter]')?.addEventListener('click', async () => {
      importing = true;
      importError = null;
      importMessage = null;
      draw();
      try {
        const count = await importStarterCatalogAdmin({
          includeCourses: needsCourses,
          includeGallery: needsGallery,
        });
        importMessage = `Imported ${count} starter records into Firestore.`;
        await onRefreshAll();
      } catch (err) {
        importError = formatReadableError(err);
        importing = false;
        draw();
      }
    });
  }

  draw();
}
