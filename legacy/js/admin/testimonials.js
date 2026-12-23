import { icon } from '../icons.js';
import {
  deleteTestimonialAdmin,
  saveTestimonialAdmin,
  toggleTestimonialApprovedAdmin,
} from '../db.js';
import { formatReadableError } from '../firebase.js';
import { escapeHtml } from '../utils.js';

const EMPTY_FORM = () => ({
  quote: '',
  author: '',
  role: 'Parent',
  course: 'Robotics',
  city: 'Bangalore',
  type: 'parent',
  image: '',
  imageAlt: '',
  approved: false,
});

export function renderAdminTestimonials(container, testimonials, { onChanged }) {
  let showForm = false;
  let editingId = null;
  let form = EMPTY_FORM();
  let confirmDeleteId = null;
  let busy = false;
  let feedback = null;

  function draw() {
    container.innerHTML = `
      <div class="space-y-6">
        <div class="rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 class="text-xl font-bold text-ink">Manage testimonials</h2>
            <p class="text-sm text-ink-muted">Only approved testimonials are publicly readable via Firestore rules.</p>
          </div>
          <button type="button" data-tst-new class="btn-primary min-h-[44px] shrink-0">
            ${icon('plus', 'h-4 w-4')}
            <span>Add testimonial</span>
          </button>
        </div>

        ${
          feedback
            ? `<p role="status" class="flex items-center gap-2 text-sm font-semibold ${feedback.type === 'ok' ? 'text-success-dark' : 'text-error'}">
                ${icon(feedback.type === 'ok' ? 'check-circle-2' : 'alert-circle', 'h-4 w-4 shrink-0')}
                <span>${escapeHtml(feedback.text)}</span>
              </p>`
            : ''
        }

        ${
          showForm
            ? `
            <form data-tst-form class="rounded-2xl bg-tint border border-primary/30 p-6 shadow-soft space-y-4">
              <h3 class="text-xl font-bold text-ink">${editingId ? 'Edit testimonial' : 'New testimonial'}</h3>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="sm:col-span-2">
                  <label class="block text-sm font-semibold text-ink mb-1">Quote</label>
                  <textarea data-tf="quote" required minlength="5" maxlength="800" rows="3" class="w-full p-3 rounded-lg border border-rule bg-surface text-ink">${escapeHtml(form.quote)}</textarea>
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Author</label>
                  <input data-tf="author" required minlength="2" value="${escapeHtml(form.author)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Role</label>
                  <input data-tf="role" required minlength="2" value="${escapeHtml(form.role)}" placeholder="Parent of Class 6 student" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Course</label>
                  <input data-tf="course" required minlength="2" value="${escapeHtml(form.course)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">City</label>
                  <input data-tf="city" required minlength="2" value="${escapeHtml(form.city)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Type</label>
                  <select data-tf="type" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink">
                    <option value="parent" ${form.type === 'parent' ? 'selected' : ''}>Parent</option>
                    <option value="student" ${form.type === 'student' ? 'selected' : ''}>Student</option>
                  </select>
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Image URL / path (optional)</label>
                  <input data-tf="image" value="${escapeHtml(form.image || '')}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div class="sm:col-span-2">
                  <label class="inline-flex items-center gap-3 cursor-pointer">
                    <input data-tf-approved type="checkbox" ${form.approved ? 'checked' : ''} class="h-5 w-5 accent-primary" />
                    <span class="text-sm font-semibold text-ink">Approve for public display</span>
                  </label>
                </div>
              </div>

              <div class="flex flex-wrap gap-3">
                <button type="submit" ${busy ? 'disabled' : ''} class="btn-primary">
                  ${busy ? 'Saving...' : editingId ? 'Save changes' : 'Add testimonial'}
                </button>
                <button type="button" data-tst-cancel class="btn-secondary">Cancel</button>
              </div>
            </form>
          `
            : ''
        }

        ${
          testimonials.length === 0
            ? `<div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">No testimonials yet. Click “Add testimonial” above to add a real student or parent review.</div>`
            : `
            <div class="space-y-4">
              ${testimonials
                .map(
                  (t) => `
                  <article class="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft space-y-3">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                      <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-2 mb-2">
                          <span class="text-xs font-bold px-2.5 py-1 rounded-lg border ${
                            t.approved
                              ? 'bg-success-tint text-success border-success/40'
                              : 'bg-primary-tint text-primary border-primary/40'
                          }">
                            ${t.approved ? 'Approved' : 'Pending'}
                          </span>
                          <span class="text-xs font-semibold text-ink-muted">
                            ${t.type === 'student' ? 'Student' : 'Parent'} · ${escapeHtml(t.course)} · ${escapeHtml(t.city)}
                          </span>
                        </div>
                        <p class="text-base text-ink font-medium leading-relaxed">“${escapeHtml(t.quote)}”</p>
                        <p class="mt-2 text-sm font-bold text-ink">
                          ${escapeHtml(t.author)} <span class="font-normal text-ink-muted">(${escapeHtml(t.role)})</span>
                        </p>
                      </div>

                      <div class="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          data-tst-approve="${escapeHtml(t.id)}"
                          ${busy ? 'disabled' : ''}
                          class="min-h-[40px] px-3 rounded-lg border text-sm font-semibold inline-flex items-center gap-1.5 ${
                            t.approved
                              ? 'border-rule bg-background text-ink hover:bg-tint'
                              : 'border-success bg-success text-on-accent hover:bg-success-hover'
                          }"
                        >
                          ${t.approved ? `${icon('x', 'h-4 w-4')}<span>Unapprove</span>` : `${icon('check', 'h-4 w-4')}<span>Approve</span>`}
                        </button>
                        <button type="button" data-tst-edit="${escapeHtml(t.id)}" class="btn-secondary min-h-[40px] px-3 text-sm">
                          ${icon('pencil', 'h-4 w-4')}
                          <span>Edit</span>
                        </button>
                        ${
                          confirmDeleteId === t.id
                            ? `
                            <div class="flex items-center gap-2">
                              <button type="button" data-tst-confirm-del="${escapeHtml(t.id)}" ${busy ? 'disabled' : ''} class="min-h-[40px] px-3 rounded-lg bg-error text-on-accent text-sm font-bold">Confirm</button>
                              <button type="button" data-tst-cancel-del class="text-sm text-ink-muted">Cancel</button>
                            </div>
                          `
                            : `
                            <button type="button" data-tst-ask-del="${escapeHtml(t.id)}" aria-label="${escapeHtml(`Delete testimonial by ${t.author}`)}" class="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error">
                              ${icon('trash-2', 'h-4 w-4')}
                            </button>
                          `
                        }
                      </div>
                    </div>
                  </article>
                `
                )
                .join('')}
            </div>
          `
        }
      </div>
    `;

    container.querySelector('[data-tst-new]')?.addEventListener('click', () => {
      editingId = null;
      form = EMPTY_FORM();
      showForm = true;
      feedback = null;
      draw();
    });

    container.querySelectorAll('[data-tst-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = testimonials.find((item) => item.id === btn.dataset.tstEdit);
        if (!t) return;
        editingId = t.id;
        form = {
          quote: t.quote,
          author: t.author,
          role: t.role,
          course: t.course,
          city: t.city,
          type: t.type,
          image: t.image || '',
          imageAlt: t.imageAlt || '',
          approved: t.approved,
        };
        showForm = true;
        feedback = null;
        draw();
      });
    });

    container.querySelectorAll('[data-tst-approve]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const t = testimonials.find((item) => item.id === btn.dataset.tstApprove);
        if (!t) return;
        busy = true;
        feedback = null;
        draw();
        try {
          await toggleTestimonialApprovedAdmin(t.id, !t.approved);
          feedback = { type: 'ok', text: !t.approved ? 'Testimonial approved and published.' : 'Testimonial moved to pending.' };
          await onChanged();
        } catch (err) {
          feedback = { type: 'err', text: formatReadableError(err) };
          busy = false;
          draw();
        }
      });
    });

    container.querySelectorAll('[data-tst-ask-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        confirmDeleteId = btn.dataset.tstAskDel;
        draw();
      });
    });
    container.querySelector('[data-tst-cancel-del]')?.addEventListener('click', () => {
      confirmDeleteId = null;
      draw();
    });
    container.querySelectorAll('[data-tst-confirm-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        busy = true;
        feedback = null;
        draw();
        try {
          await deleteTestimonialAdmin(btn.dataset.tstConfirmDel);
          confirmDeleteId = null;
          feedback = { type: 'ok', text: 'Testimonial deleted.' };
          await onChanged();
        } catch (err) {
          feedback = { type: 'err', text: formatReadableError(err) };
          busy = false;
          draw();
        }
      });
    });

    if (showForm) {
      container.querySelectorAll('[data-tf]').forEach((el) => {
        el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
          form[el.dataset.tf] = el.value;
        });
      });
      container.querySelector('[data-tf-approved]')?.addEventListener('change', (e) => {
        form.approved = e.target.checked;
      });
      container.querySelector('[data-tst-cancel]')?.addEventListener('click', () => {
        showForm = false;
        draw();
      });
      container.querySelector('[data-tst-form]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        busy = true;
        feedback = null;
        draw();
        try {
          const wasEditing = Boolean(editingId);
          await saveTestimonialAdmin(form, editingId || undefined);
          showForm = false;
          editingId = null;
          feedback = { type: 'ok', text: wasEditing ? 'Testimonial updated.' : 'Testimonial added.' };
          await onChanged();
        } catch (err) {
          feedback = { type: 'err', text: formatReadableError(err) };
          busy = false;
          draw();
        }
      });
    }
  }

  draw();
}
