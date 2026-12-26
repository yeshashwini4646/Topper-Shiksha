import { icon } from '../icons.js';
import {
  createRegistrationAdmin,
  deleteRegistrationAdmin,
  updateRegistrationAdmin,
} from '../db.js';
import { formatReadableError } from '../firebase.js';
import { escapeHtml } from '../utils.js';

const FEE_BADGES = {
  Pending: 'bg-primary-tint text-primary border-primary/40',
  Partial: 'bg-accent-tint text-accent border-accent-border',
  Paid: 'bg-success-tint text-success border-success/40',
};

const EMPTY_FORM = () => ({
  childName: '',
  childClass: '6',
  parentName: '',
  phone: '',
  email: '',
  courseSlug: '',
  batch: '',
  feeAmount: '0',
  feeStatus: 'Pending',
  notes: '',
});

export function renderAdminRegistrations(container, registrations, courses, { onChanged }) {
  let search = '';
  let feeFilter = 'All';
  let showForm = false;
  let editingId = null;
  let form = EMPTY_FORM();
  let confirmDeleteId = null;
  let busy = false;
  let feedback = null;

  function getFiltered() {
    const q = search.trim().toLowerCase();
    return registrations.filter((r) => {
      if (feeFilter !== 'All' && r.feeStatus !== feeFilter) return false;
      if (!q) return true;
      return (
        (r.childName || '').toLowerCase().includes(q) ||
        (r.parentName || '').toLowerCase().includes(q) ||
        (r.phone || '').includes(q) ||
        (r.courseTitle || '').toLowerCase().includes(q) ||
        (r.batch || '').toLowerCase().includes(q)
      );
    });
  }

  function draw() {
    container.innerHTML = `
      <div class="space-y-6">
        <div class="rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft space-y-4">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div class="relative flex-1 max-w-md">
              ${icon('search', 'h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none')}
              <input
                type="search"
                id="admin-reg-search"
                aria-label="Search registrations"
                value="${escapeHtml(search)}"
                placeholder="Search student, parent, course, batch..."
                class="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-rule bg-background text-ink text-base"
              />
            </div>

            <div class="flex flex-wrap items-center gap-3">
              <select id="admin-reg-fee-filter" aria-label="Filter by fee status" class="min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-semibold">
                <option value="All" ${feeFilter === 'All' ? 'selected' : ''}>All fee statuses</option>
                <option value="Pending" ${feeFilter === 'Pending' ? 'selected' : ''}>Pending</option>
                <option value="Partial" ${feeFilter === 'Partial' ? 'selected' : ''}>Partial</option>
                <option value="Paid" ${feeFilter === 'Paid' ? 'selected' : ''}>Paid</option>
              </select>

              <button type="button" data-reg-new class="btn-primary min-h-[44px] text-sm">
                ${icon('plus', 'h-4 w-4')}
                <span>Add registration</span>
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
          showForm
            ? `
            <form data-reg-form class="rounded-2xl bg-tint border border-primary/30 p-6 shadow-soft space-y-4">
              <h3 class="text-xl font-bold text-ink">${editingId ? 'Edit registration' : 'New registration'}</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Child’s name</label>
                  <input data-rf="childName" required minlength="2" value="${escapeHtml(form.childName)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Class</label>
                  <input data-rf="childClass" required value="${escapeHtml(form.childClass)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Course</label>
                  <select data-rf="courseSlug" required class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base">
                    ${courses.map((c) => `<option value="${escapeHtml(c.slug)}" ${form.courseSlug === c.slug ? 'selected' : ''}>${escapeHtml(c.title)}</option>`).join('')}
                    <option value="summer-camp" ${form.courseSlug === 'summer-camp' ? 'selected' : ''}>Summer Camp</option>
                  </select>
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Parent name</label>
                  <input data-rf="parentName" required minlength="2" value="${escapeHtml(form.parentName)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Mobile (10-digit)</label>
                  <input data-rf="phone" required value="${escapeHtml(form.phone)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base tabular-nums" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Email (optional)</label>
                  <input data-rf="email" type="email" value="${escapeHtml(form.email)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Batch</label>
                  <input data-rf="batch" required value="${escapeHtml(form.batch)}" placeholder="e.g., Sat–Sun 10:00 AM" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Fee amount (INR)</label>
                  <input data-rf="feeAmount" type="number" min="0" step="1" value="${escapeHtml(form.feeAmount)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base tabular-nums" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Fee status</label>
                  <select data-rf="feeStatus" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base">
                    <option value="Pending" ${form.feeStatus === 'Pending' ? 'selected' : ''}>Pending</option>
                    <option value="Partial" ${form.feeStatus === 'Partial' ? 'selected' : ''}>Partial</option>
                    <option value="Paid" ${form.feeStatus === 'Paid' ? 'selected' : ''}>Paid</option>
                  </select>
                </div>
                <div class="sm:col-span-2 lg:col-span-3">
                  <label class="block text-sm font-semibold text-ink mb-1">Notes</label>
                  <textarea data-rf="notes" rows="2" class="w-full p-3 rounded-lg border border-rule bg-surface text-ink text-base">${escapeHtml(form.notes)}</textarea>
                </div>
              </div>

              <div class="flex flex-wrap gap-3">
                <button type="submit" ${busy ? 'disabled' : ''} class="btn-primary">
                  ${busy ? 'Saving...' : editingId ? 'Save changes' : 'Save registration'}
                </button>
                <button type="button" data-reg-cancel class="btn-secondary">Cancel</button>
              </div>
            </form>
          `
            : ''
        }

        <div id="admin-reg-list"></div>
      </div>
    `;

    drawList();

    const searchEl = container.querySelector('#admin-reg-search');
    searchEl?.addEventListener('input', () => {
      search = searchEl.value;
      drawList();
    });

    container.querySelector('#admin-reg-fee-filter')?.addEventListener('change', (e) => {
      feeFilter = e.target.value;
      drawList();
    });

    container.querySelector('[data-reg-new]')?.addEventListener('click', () => {
      editingId = null;
      form = { ...EMPTY_FORM(), courseSlug: courses[0]?.slug || 'robotics' };
      showForm = true;
      feedback = null;
      draw();
    });

    if (showForm) {
      container.querySelectorAll('[data-rf]').forEach((el) => {
        el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
          form[el.dataset.rf] = el.value;
        });
      });

      container.querySelector('[data-reg-cancel]')?.addEventListener('click', () => {
        showForm = false;
        editingId = null;
        draw();
      });

      container.querySelector('[data-reg-form]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const cleanPhone = String(form.phone || '').replace(/\D/g, '').slice(-10);
        if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
          feedback = { type: 'err', text: 'Enter a valid 10-digit Indian mobile number.' };
          draw();
          return;
        }
        const matched = courses.find((c) => c.slug === form.courseSlug);
        const courseTitle =
          matched?.title || (form.courseSlug === 'summer-camp' ? 'Summer Camp' : form.courseSlug);

        busy = true;
        feedback = null;
        draw();
        try {
          const payload = {
            childName: form.childName,
            childClass: form.childClass,
            parentName: form.parentName,
            phone: cleanPhone,
            email: form.email,
            courseSlug: form.courseSlug,
            courseTitle,
            batch: form.batch,
            feeAmount: Number(form.feeAmount) || 0,
            feeStatus: form.feeStatus,
            notes: form.notes,
          };
          if (editingId) {
            await updateRegistrationAdmin(editingId, payload);
            feedback = { type: 'ok', text: 'Registration updated.' };
          } else {
            await createRegistrationAdmin(payload);
            feedback = { type: 'ok', text: 'Registration added.' };
          }
          showForm = false;
          editingId = null;
          await onChanged();
        } catch (err) {
          feedback = { type: 'err', text: formatReadableError(err) };
          busy = false;
          draw();
        }
      });
    }
  }

  function drawList() {
    const listEl = container.querySelector('#admin-reg-list');
    if (!listEl) return;
    const filtered = getFiltered();

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">No registrations yet. Convert an enquiry or add one manually.</div>`;
      return;
    }

    listEl.innerHTML = `
      <div class="space-y-4">
        ${filtered
          .map(
            (item) => `
            <article class="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div class="space-y-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="text-lg font-bold text-ink">${escapeHtml(item.childName)} (Class ${escapeHtml(item.childClass)})</h3>
                  <span class="text-xs font-bold px-2.5 py-1 rounded-lg border ${FEE_BADGES[item.feeStatus] || FEE_BADGES.Pending}">
                    Fee: ${escapeHtml(item.feeStatus)}
                  </span>
                </div>
                <p class="text-base font-semibold text-primary">${escapeHtml(item.courseTitle)} · ${escapeHtml(item.batch)}</p>
                <p class="text-sm text-ink-muted tabular-nums">
                  Fee: ₹${Number(item.feeAmount || 0).toLocaleString('en-IN')} · Parent: ${escapeHtml(item.parentName)} (+91 ${escapeHtml(item.phone)})
                </p>
                ${item.notes ? `<p class="text-sm text-ink-muted">Notes: ${escapeHtml(item.notes)}</p>` : ''}
              </div>

              <div class="flex items-center gap-2 shrink-0">
                <button type="button" data-reg-edit="${escapeHtml(item.id)}" class="btn-secondary min-h-[44px] px-3 text-sm">
                  ${icon('pencil', 'h-4 w-4')}
                  <span>Edit</span>
                </button>
                ${
                  confirmDeleteId === item.id
                    ? `
                    <div class="flex items-center gap-2">
                      <button type="button" data-reg-confirm-del="${escapeHtml(item.id)}" ${busy ? 'disabled' : ''} class="min-h-[44px] px-3 rounded-lg bg-error text-on-accent text-sm font-bold">Confirm</button>
                      <button type="button" data-reg-cancel-del class="text-sm text-ink-muted">Cancel</button>
                    </div>
                  `
                    : `
                    <button type="button" data-reg-ask-del="${escapeHtml(item.id)}" aria-label="${escapeHtml(`Delete registration for ${item.childName}`)}" class="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error">
                      ${icon('trash-2', 'h-4 w-4')}
                    </button>
                  `
                }
              </div>
            </article>
          `
          )
          .join('')}
      </div>
    `;

    listEl.querySelectorAll('[data-reg-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = registrations.find((item) => item.id === btn.dataset.regEdit);
        if (!r) return;
        editingId = r.id;
        form = {
          childName: r.childName,
          childClass: r.childClass,
          parentName: r.parentName,
          phone: r.phone,
          email: r.email,
          courseSlug: r.courseSlug,
          batch: r.batch,
          feeAmount: String(r.feeAmount),
          feeStatus: r.feeStatus,
          notes: r.notes,
        };
        showForm = true;
        feedback = null;
        draw();
      });
    });

    listEl.querySelectorAll('[data-reg-ask-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        confirmDeleteId = btn.dataset.regAskDel;
        drawList();
      });
    });
    listEl.querySelector('[data-reg-cancel-del]')?.addEventListener('click', () => {
      confirmDeleteId = null;
      drawList();
    });
    listEl.querySelectorAll('[data-reg-confirm-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        busy = true;
        feedback = null;
        draw();
        try {
          await deleteRegistrationAdmin(btn.dataset.regConfirmDel);
          confirmDeleteId = null;
          feedback = { type: 'ok', text: 'Registration deleted.' };
          await onChanged();
        } catch (err) {
          feedback = { type: 'err', text: formatReadableError(err) };
          busy = false;
          draw();
        }
      });
    });
  }

  draw();
}
