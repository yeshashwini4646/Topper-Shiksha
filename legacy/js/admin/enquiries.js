import { icon } from '../icons.js';
import {
  convertEnquiryToRegistration,
  deleteEnquiryAdmin,
  downloadEnquiriesCsv,
  updateEnquiryAdmin,
} from '../db.js';
import { formatReadableError } from '../firebase.js';
import { buildWhatsAppUrl, escapeHtml, safeUrl } from '../utils.js';

const STATUS_OPTIONS = ['New', 'Contacted', 'Enrolled', 'Closed'];

const STATUS_STYLES = {
  New: 'bg-primary-tint text-primary border-primary/40',
  Contacted: 'bg-accent-tint text-accent border-accent-border',
  Enrolled: 'bg-success-tint text-success border-success/40',
  Closed: 'bg-background text-ink-muted border-rule',
};

export function renderAdminEnquiries(container, enquiries, { onChanged }) {
  let search = '';
  let typeFilter = 'All';
  let statusFilter = 'All';
  let courseFilter = 'All';
  let editingId = null;
  let draftStatus = 'New';
  let draftNotes = '';
  let convertingEnquiry = null;
  let convertBatch = '';
  let convertFeeAmount = '0';
  let convertFeeStatus = 'Pending';
  let convertNotes = '';
  let confirmDeleteId = null;
  let busyId = null;
  let feedback = null;

  function getFiltered() {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      const normalizedType = item.enquiryType === 'Free trial' ? 'Free trial' : 'General';
      if (typeFilter !== 'All' && normalizedType !== typeFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (courseFilter !== 'All' && item.courseSlug !== courseFilter) return false;
      if (!q) return true;
      return (
        (item.childName || '').toLowerCase().includes(q) ||
        (item.parentName || '').toLowerCase().includes(q) ||
        (item.phone || '').includes(q) ||
        (item.email || '').toLowerCase().includes(q) ||
        (item.courseTitle || '').toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q) ||
        normalizedType.toLowerCase().includes(q)
      );
    });
  }

  function draw() {
    const courseMap = new Map();
    for (const e of enquiries) {
      courseMap.set(e.courseSlug, e.courseTitle);
    }
    const courseOptions = Array.from(courseMap.entries());
    const freeTrialCount = enquiries.filter((item) => item.enquiryType === 'Free trial').length;
    const filtered = getFiltered();

    container.innerHTML = `
      <div class="space-y-6">
        <div class="rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft space-y-4">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div class="relative flex-1 max-w-md">
              ${icon('search', 'h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none')}
              <label for="admin-enq-search" class="sr-only">Search enquiries</label>
              <input
                id="admin-enq-search"
                type="search"
                value="${escapeHtml(search)}"
                placeholder="Search child, parent, phone, course..."
                class="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-rule bg-background text-ink text-base"
              />
            </div>

            <div class="flex flex-wrap items-center gap-3">
              <label for="admin-enq-type" class="sr-only">Filter by enquiry type</label>
              <select id="admin-enq-type" class="min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-semibold">
                <option value="All" ${typeFilter === 'All' ? 'selected' : ''}>All types</option>
                <option value="Free trial" ${typeFilter === 'Free trial' ? 'selected' : ''}>Free trial (${freeTrialCount})</option>
                <option value="General" ${typeFilter === 'General' ? 'selected' : ''}>General</option>
              </select>

              <label for="admin-enq-status" class="sr-only">Filter by status</label>
              <select id="admin-enq-status" class="min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-semibold">
                <option value="All" ${statusFilter === 'All' ? 'selected' : ''}>All statuses</option>
                ${STATUS_OPTIONS.map((s) => `<option value="${escapeHtml(s)}" ${statusFilter === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
              </select>

              <label for="admin-enq-course" class="sr-only">Filter by course</label>
              <select id="admin-enq-course" class="min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-semibold">
                <option value="All" ${courseFilter === 'All' ? 'selected' : ''}>All courses</option>
                ${courseOptions.map(([slug, title]) => `<option value="${escapeHtml(slug)}" ${courseFilter === slug ? 'selected' : ''}>${escapeHtml(title)}</option>`).join('')}
              </select>

              <button type="button" data-export-csv ${filtered.length === 0 ? 'disabled' : ''} class="btn-secondary min-h-[44px] px-4 text-sm disabled:opacity-50">
                ${icon('download', 'h-4 w-4')}
                <span>Export CSV (${filtered.length})</span>
              </button>
            </div>
          </div>

          ${
            feedback
              ? `<p role="status" class="flex items-center gap-2 text-sm font-semibold ${feedback.type === 'ok' ? 'text-success-dark' : 'text-error'}">
                  ${icon(feedback.type === 'ok' ? 'check-circle-2' : 'alert-circle', 'h-4 w-4 shrink-0')}
                  <span>${escapeHtml(feedback.text)}</span>
                </p>`
              : ''
          }
        </div>

        ${
          convertingEnquiry
            ? `
            <form data-convert-form class="rounded-2xl bg-tint border border-primary/30 p-6 shadow-soft space-y-4">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <h3 class="text-xl font-bold text-ink">Convert to registration: ${escapeHtml(convertingEnquiry.childName)}</h3>
                  <p class="text-sm text-ink-muted">
                    ${escapeHtml(convertingEnquiry.courseTitle)} · Parent: ${escapeHtml(convertingEnquiry.parentName)} (+91 ${escapeHtml(convertingEnquiry.phone)})
                  </p>
                </div>
                <button type="button" data-convert-cancel class="text-sm font-semibold text-ink-muted hover:text-ink underline min-h-[36px]">Cancel</button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label for="conv-batch" class="block text-sm font-semibold text-ink mb-1">Batch schedule</label>
                  <input id="conv-batch" type="text" required value="${escapeHtml(convertBatch)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base" />
                </div>
                <div>
                  <label for="conv-fee" class="block text-sm font-semibold text-ink mb-1">Fee amount (INR)</label>
                  <input id="conv-fee" type="number" min="0" step="1" value="${escapeHtml(convertFeeAmount)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base tabular-nums" />
                </div>
                <div>
                  <label for="conv-status" class="block text-sm font-semibold text-ink mb-1">Fee status</label>
                  <select id="conv-status" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base">
                    <option value="Pending" ${convertFeeStatus === 'Pending' ? 'selected' : ''}>Pending</option>
                    <option value="Partial" ${convertFeeStatus === 'Partial' ? 'selected' : ''}>Partial</option>
                    <option value="Paid" ${convertFeeStatus === 'Paid' ? 'selected' : ''}>Paid</option>
                  </select>
                </div>
              </div>

              <div>
                <label for="conv-notes" class="block text-sm font-semibold text-ink mb-1">Registration notes</label>
                <textarea id="conv-notes" rows="2" class="w-full p-3 rounded-lg border border-rule bg-surface text-ink text-base">${escapeHtml(convertNotes)}</textarea>
              </div>

              <div class="flex flex-wrap gap-3">
                <button type="submit" ${busyId === convertingEnquiry.id ? 'disabled' : ''} class="btn-primary">
                  ${busyId === convertingEnquiry.id ? 'Converting...' : 'Confirm registration'}
                </button>
                <button type="button" data-convert-cancel class="btn-secondary">Cancel</button>
              </div>
            </form>
          `
            : ''
        }

        <div id="admin-enq-list"></div>
      </div>
    `;

    drawList(filtered);

    const searchInput = container.querySelector('#admin-enq-search');
    searchInput?.addEventListener('input', () => {
      search = searchInput.value;
      const nextFiltered = getFiltered();
      const csvBtn = container.querySelector('[data-export-csv]');
      if (csvBtn) {
        csvBtn.disabled = nextFiltered.length === 0;
        csvBtn.querySelector('span').textContent = `Export CSV (${nextFiltered.length})`;
      }
      drawList(nextFiltered);
    });

    container.querySelector('#admin-enq-type')?.addEventListener('change', (e) => {
      typeFilter = e.target.value;
      draw();
    });
    container.querySelector('#admin-enq-status')?.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      draw();
    });
    container.querySelector('#admin-enq-course')?.addEventListener('change', (e) => {
      courseFilter = e.target.value;
      draw();
    });
    container.querySelector('[data-export-csv]')?.addEventListener('click', () => {
      downloadEnquiriesCsv(getFiltered());
    });

    if (convertingEnquiry) {
      container.querySelectorAll('[data-convert-cancel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          convertingEnquiry = null;
          draw();
        });
      });
      container.querySelector('#conv-batch')?.addEventListener('input', (e) => {
        convertBatch = e.target.value;
      });
      container.querySelector('#conv-fee')?.addEventListener('input', (e) => {
        convertFeeAmount = e.target.value;
      });
      container.querySelector('#conv-status')?.addEventListener('change', (e) => {
        convertFeeStatus = e.target.value;
      });
      container.querySelector('#conv-notes')?.addEventListener('input', (e) => {
        convertNotes = e.target.value;
      });
      container.querySelector('[data-convert-form]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        busyId = convertingEnquiry.id;
        feedback = null;
        draw();
        try {
          await convertEnquiryToRegistration(convertingEnquiry, {
            batch: convertBatch.trim() || convertingEnquiry.preferredBatchTime,
            feeAmount: Number(convertFeeAmount) || 0,
            feeStatus: convertFeeStatus,
            notes: convertNotes,
          });
          convertingEnquiry = null;
          feedback = { type: 'ok', text: 'Converted to registration and marked Enrolled.' };
          await onChanged();
        } catch (err) {
          feedback = { type: 'err', text: formatReadableError(err) };
          busyId = null;
          draw();
        }
      });
    }
  }

  function drawList(filtered) {
    const listEl = container.querySelector('#admin-enq-list');
    if (!listEl) return;

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">No enquiries match the current filter.</div>`;
      return;
    }

    listEl.innerHTML = `
      <div class="space-y-4">
        ${filtered
          .map((item) => {
            const isEditing = editingId === item.id;
            const statusClass = STATUS_STYLES[item.status] || STATUS_STYLES.Closed;
            const waHref = buildWhatsAppUrl(
              `Hello ${item.parentName}, thank you for enquiring about ${item.courseTitle} for ${item.childName} (Class ${item.childClass}) at Topper Shiksha.`
            );
            return `
              <article class="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft">
                <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div class="space-y-1 min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <h3 class="text-lg font-bold text-ink">${escapeHtml(item.childName)} (Class ${escapeHtml(item.childClass)})</h3>
                      ${
                        item.enquiryType === 'Free trial'
                          ? `<span class="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-accent-tint border border-accent-border text-accent">${icon('calendar-check', 'h-3.5 w-3.5 shrink-0')}<span>Free trial</span></span>`
                          : ''
                      }
                      <span class="text-xs font-bold px-2.5 py-1 rounded-lg border ${statusClass}">${escapeHtml(item.status)}</span>
                      ${item.registrationId ? `<span class="text-xs font-semibold text-success-dark">Registered</span>` : ''}
                    </div>
                    <p class="text-base font-semibold text-primary">${escapeHtml(item.courseTitle)}</p>
                    <p class="text-sm text-ink-muted">
                      Parent: <strong class="text-ink">${escapeHtml(item.parentName)}</strong> ·
                      <a href="${escapeHtml(`tel:+91${item.phone}`)}" class="underline tabular-nums">+91 ${escapeHtml(item.phone)}</a>
                      ${item.email ? ` · ${escapeHtml(item.email)}` : ''}
                    </p>
                    <p class="text-sm text-ink-muted">
                      Preferred batch: ${escapeHtml(item.preferredBatchTime)} · ${escapeHtml(new Date(item.createdAtMs).toLocaleDateString('en-IN'))}
                    </p>
                    ${item.message ? `<p class="mt-2 text-sm text-ink bg-background border border-rule rounded-lg p-3">${escapeHtml(item.message)}</p>` : ''}
                    ${item.notes && !isEditing ? `<p class="mt-2 text-sm text-ink-muted"><strong class="text-ink">Notes:</strong> ${escapeHtml(item.notes)}</p>` : ''}
                  </div>

                  <div class="flex flex-wrap items-center gap-2 shrink-0">
                    <a href="${escapeHtml(safeUrl(waHref))}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp min-h-[44px] px-3 text-sm">
                      ${icon('message-circle', 'h-4 w-4')}
                      <span>WhatsApp</span>
                    </a>

                    ${
                      !item.registrationId
                        ? `<button type="button" data-open-convert="${escapeHtml(item.id)}" class="btn-primary min-h-[44px] px-3 text-sm">${icon('user-plus', 'h-4 w-4')}<span>Convert</span></button>`
                        : ''
                    }

                    <button type="button" data-toggle-edit="${escapeHtml(item.id)}" class="btn-secondary min-h-[44px] px-3 text-sm">
                      ${isEditing ? 'Close' : 'Edit status / notes'}
                    </button>

                    ${
                      confirmDeleteId === item.id
                        ? `
                        <div class="flex items-center gap-2">
                          <button type="button" data-confirm-del="${escapeHtml(item.id)}" ${busyId === item.id ? 'disabled' : ''} class="min-h-[44px] px-3 rounded-lg bg-error text-on-accent text-sm font-bold">Confirm delete</button>
                          <button type="button" data-cancel-del class="min-h-[44px] px-2 text-sm text-ink-muted">Cancel</button>
                        </div>
                      `
                        : `
                        <button type="button" data-ask-del="${escapeHtml(item.id)}" aria-label="${escapeHtml(`Delete enquiry for ${item.childName}`)}" class="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error transition-colors">
                          ${icon('trash-2', 'h-4 w-4')}
                        </button>
                      `
                    }
                  </div>
                </div>

                ${
                  isEditing
                    ? `
                    <div class="mt-4 pt-4 border-t border-rule grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                      <div class="sm:col-span-3">
                        <label for="status-${escapeHtml(item.id)}" class="block text-sm font-semibold text-ink mb-1">Status</label>
                        <select id="status-${escapeHtml(item.id)}" data-draft-status class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-base">
                          ${STATUS_OPTIONS.map((s) => `<option value="${escapeHtml(s)}" ${draftStatus === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
                        </select>
                      </div>
                      <div class="sm:col-span-6">
                        <label for="notes-${escapeHtml(item.id)}" class="block text-sm font-semibold text-ink mb-1">Follow-up notes</label>
                        <input id="notes-${escapeHtml(item.id)}" data-draft-notes type="text" value="${escapeHtml(draftNotes)}" placeholder="Add callback notes..." class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-base" />
                      </div>
                      <div class="sm:col-span-3">
                        <button type="button" data-save-edit="${escapeHtml(item.id)}" ${busyId === item.id ? 'disabled' : ''} class="w-full btn-primary min-h-[44px]">
                          ${busyId === item.id ? 'Saving...' : 'Save'}
                        </button>
                      </div>
                    </div>
                  `
                    : ''
                }
              </article>
            `;
          })
          .join('')}
      </div>
    `;

    listEl.querySelectorAll('[data-open-convert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = enquiries.find((e) => e.id === btn.dataset.openConvert);
        if (!item) return;
        convertingEnquiry = item;
        convertBatch = item.preferredBatchTime || 'Weekday evenings';
        convertFeeAmount = '0';
        convertFeeStatus = 'Pending';
        convertNotes = item.notes || '';
        feedback = null;
        draw();
      });
    });

    listEl.querySelectorAll('[data-toggle-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleEdit;
        if (editingId === id) {
          editingId = null;
        } else {
          const item = enquiries.find((e) => e.id === id);
          if (!item) return;
          editingId = id;
          draftStatus = item.status;
          draftNotes = item.notes || '';
          feedback = null;
        }
        draw();
      });
    });

    listEl.querySelector('[data-draft-status]')?.addEventListener('change', (e) => {
      draftStatus = e.target.value;
    });
    listEl.querySelector('[data-draft-notes]')?.addEventListener('input', (e) => {
      draftNotes = e.target.value;
    });

    listEl.querySelectorAll('[data-save-edit]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.saveEdit;
        busyId = id;
        feedback = null;
        draw();
        try {
          await updateEnquiryAdmin(id, { status: draftStatus, notes: draftNotes });
          editingId = null;
          feedback = { type: 'ok', text: 'Enquiry updated.' };
          await onChanged();
        } catch (err) {
          feedback = { type: 'err', text: formatReadableError(err) };
          busyId = null;
          draw();
        }
      });
    });

    listEl.querySelectorAll('[data-ask-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        confirmDeleteId = btn.dataset.askDel;
        drawList(getFiltered());
      });
    });
    listEl.querySelector('[data-cancel-del]')?.addEventListener('click', () => {
      confirmDeleteId = null;
      drawList(getFiltered());
    });
    listEl.querySelectorAll('[data-confirm-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.confirmDel;
        busyId = id;
        feedback = null;
        draw();
        try {
          await deleteEnquiryAdmin(id);
          confirmDeleteId = null;
          feedback = { type: 'ok', text: 'Enquiry deleted.' };
          await onChanged();
        } catch (err) {
          feedback = { type: 'err', text: formatReadableError(err) };
          busyId = null;
          draw();
        }
      });
    });
  }

  draw();
}
