import { icon } from '../icons.js';
import {
  deleteCourseAdmin,
  importDefaultCoursesAdmin,
  saveCourseAdmin,
  toggleCourseHiddenAdmin,
} from '../db.js';
import { formatReadableError } from '../firebase.js';
import { INTEREST_OPTIONS } from '../site-data.js';
import { escapeHtml } from '../utils.js';

const DEFAULT_CLASSES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

function emptyCourse(nextOrder) {
  return {
    slug: '',
    title: '',
    interest: 'Robotics & Electronics',
    classRange: 'Classes 4–8',
    classes: [4, 5, 6, 7, 8],
    sessionsLabel: '16 Sessions',
    sessionCount: 16,
    durationLabel: '60 mins per session',
    modeLabel: 'Online / Offline',
    feeLabel: 'Contact for fee',
    feeNote: 'Fee confirmed during admissions call.',
    outcomeSummary: '',
    highlightLine: '',
    overview: '',
    image: '',
    imageAlt: '',
    accentColor: 'ink',
    skillsGained: [],
    sessionPlan: [],
    sampleProjects: [],
    batchTimings: [
      { label: 'Weekend batch', schedule: 'Sat–Sun, 10:00 AM', mode: 'Online / Offline' },
    ],
    faqs: [],
    hidden: false,
    sortOrder: nextOrder,
  };
}

export function renderAdminCourses(container, courses, { onChanged }) {
  let showForm = false;
  let isNew = true;
  let form = emptyCourse(courses.length);
  let skillsText = '';
  let confirmDeleteSlug = null;
  let busy = false;
  let importing = false;
  let feedback = null;

  function draw() {
    container.innerHTML = `
      <div class="space-y-6">
        <div class="rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 class="text-xl font-bold text-ink">Manage courses</h2>
            <p class="text-sm text-ink-muted">Hidden courses are blocked from public reads by Firestore security rules.</p>
          </div>
          <div class="flex flex-wrap items-center gap-3 shrink-0">
            <button type="button" data-crs-import ${importing || busy ? 'disabled' : ''} class="btn-secondary min-h-[44px]">
              ${icon('download', 'h-4 w-4')}
              <span>${importing ? 'Importing...' : 'Import default courses'}</span>
            </button>
            <button type="button" data-crs-new class="btn-primary min-h-[44px]">
              ${icon('plus', 'h-4 w-4')}
              <span>Add course</span>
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

        ${
          showForm
            ? `
            <form data-crs-form class="rounded-2xl bg-tint border border-primary/30 p-6 shadow-soft space-y-4">
              <h3 class="text-xl font-bold text-ink">${isNew ? 'Add new course' : escapeHtml(`Edit ${form.title}`)}</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Title</label>
                  <input data-cf="title" required minlength="2" value="${escapeHtml(form.title)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">URL slug</label>
                  <input data-cf="slug" required ${!isNew ? 'disabled' : ''} value="${escapeHtml(form.slug)}" placeholder="e.g., robotics" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink disabled:opacity-60" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Interest category</label>
                  <select data-cf="interest" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink">
                    ${INTEREST_OPTIONS.map((opt) => `<option value="${escapeHtml(opt)}" ${form.interest === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Class range label</label>
                  <input data-cf="classRange" required value="${escapeHtml(form.classRange)}" placeholder="Classes 4–8" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Sessions label</label>
                  <input data-cf="sessionsLabel" required value="${escapeHtml(form.sessionsLabel)}" placeholder="16 Sessions" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Session count</label>
                  <input data-cf="sessionCount" required type="number" min="1" max="200" value="${escapeHtml(form.sessionCount)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink tabular-nums" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Class duration</label>
                  <input data-cf="durationLabel" required value="${escapeHtml(form.durationLabel)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Mode</label>
                  <input data-cf="modeLabel" required value="${escapeHtml(form.modeLabel)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Fee label</label>
                  <input data-cf="feeLabel" required value="${escapeHtml(form.feeLabel)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Image URL / path</label>
                  <input data-cf="image" value="${escapeHtml(form.image || '')}" placeholder="/images/Robotics.png" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Accent colour</label>
                  <select data-cf="accentColor" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink">
                    <option value="ink" ${form.accentColor === 'ink' ? 'selected' : ''}>Violet</option>
                    <option value="coral" ${form.accentColor === 'coral' ? 'selected' : ''}>Coral</option>
                    <option value="leaf" ${form.accentColor === 'leaf' ? 'selected' : ''}>Teal</option>
                    <option value="marigold" ${form.accentColor === 'marigold' ? 'selected' : ''}>Gold</option>
                  </select>
                </div>
                <div>
                  <label class="block text-sm font-semibold text-ink mb-1">Sort order</label>
                  <input data-cf="sortOrder" type="number" min="0" value="${escapeHtml(form.sortOrder)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink tabular-nums" />
                </div>
                <div class="sm:col-span-2 lg:col-span-3">
                  <span class="block text-sm font-semibold text-ink mb-2">Classes included</span>
                  <div class="flex flex-wrap gap-2">
                    ${DEFAULT_CLASSES.map((num) => {
                      const active = form.classes.includes(num);
                      return `
                        <button
                          type="button"
                          data-toggle-cls="${num}"
                          class="min-h-[38px] px-3 rounded-lg text-sm font-semibold border transition-colors ${
                            active ? 'bg-primary text-on-accent border-primary' : 'bg-surface text-ink border-rule'
                          }"
                        >${num}</button>
                      `;
                    }).join('')}
                  </div>
                </div>
                <div class="sm:col-span-2 lg:col-span-3">
                  <label class="block text-sm font-semibold text-ink mb-1">Short outcome summary</label>
                  <input data-cf="outcomeSummary" required minlength="2" value="${escapeHtml(form.outcomeSummary)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink" />
                </div>
                <div class="sm:col-span-2 lg:col-span-3">
                  <label class="block text-sm font-semibold text-ink mb-1">Overview</label>
                  <textarea data-cf="overview" required minlength="2" rows="3" class="w-full p-3 rounded-lg border border-rule bg-surface text-ink">${escapeHtml(form.overview)}</textarea>
                </div>
                <div class="sm:col-span-2 lg:col-span-3">
                  <label class="block text-sm font-semibold text-ink mb-1">Skills gained (one per line)</label>
                  <textarea data-cf-skills rows="3" class="w-full p-3 rounded-lg border border-rule bg-surface text-ink">${escapeHtml(skillsText)}</textarea>
                </div>
                <div class="sm:col-span-2 lg:col-span-3">
                  <label class="inline-flex items-center gap-3 cursor-pointer">
                    <input data-cf-hidden type="checkbox" ${form.hidden ? 'checked' : ''} class="h-5 w-5 accent-primary" />
                    <span class="text-sm font-semibold text-ink">Hide this course from public pages</span>
                  </label>
                </div>
              </div>

              <div class="flex flex-wrap gap-3">
                <button type="submit" ${busy ? 'disabled' : ''} class="btn-primary">
                  ${busy ? 'Saving...' : isNew ? 'Create course' : 'Save changes'}
                </button>
                <button type="button" data-crs-cancel class="btn-secondary">Cancel</button>
              </div>
            </form>
          `
            : ''
        }

        ${
          courses.length === 0
            ? `<div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">No courses in Firestore yet. Click “Import default courses” to add Robotics, STEM, Vedic Maths, Python Coding, Design &amp; Animation, and Web Development, or click “Add course”.</div>`
            : `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${courses
                .map(
                  (course) => `
                  <article class="rounded-2xl border p-5 shadow-soft flex flex-col justify-between gap-4 ${
                    course.hidden ? 'bg-background border-rule opacity-80' : 'bg-surface border-rule'
                  }">
                    <div>
                      <div class="flex items-start justify-between gap-3">
                        <div>
                          <p class="text-xs font-semibold text-ink-muted tabular-nums">
                            ${escapeHtml(course.interest)} · ${escapeHtml(course.classRange)} · ${escapeHtml(course.sessionsLabel)}
                          </p>
                          <h3 class="mt-1 text-xl font-bold text-ink">${escapeHtml(course.title)}</h3>
                        </div>
                        <span class="text-xs font-bold px-2.5 py-1 rounded-lg border shrink-0 ${
                          course.hidden
                            ? 'bg-tint text-ink-muted border-rule'
                            : 'bg-success-tint text-success border-success/40'
                        }">
                          ${course.hidden ? 'Hidden' : 'Visible'}
                        </span>
                      </div>
                      <p class="mt-2 text-sm text-ink-muted line-clamp-2">${escapeHtml(course.outcomeSummary)}</p>
                    </div>

                    <div class="flex flex-wrap items-center gap-2 pt-3 border-t border-rule">
                      <button type="button" data-crs-edit="${escapeHtml(course.slug)}" class="btn-secondary min-h-[40px] px-3 text-sm">
                        ${icon('pencil', 'h-4 w-4')}
                        <span>Edit</span>
                      </button>
                      <button type="button" data-crs-toggle="${escapeHtml(course.slug)}" ${busy ? 'disabled' : ''} class="btn-secondary min-h-[40px] px-3 text-sm">
                        ${course.hidden ? `${icon('eye', 'h-4 w-4')}<span>Show</span>` : `${icon('eye-off', 'h-4 w-4')}<span>Hide</span>`}
                      </button>
                      ${
                        confirmDeleteSlug === course.slug
                          ? `
                          <div class="flex items-center gap-2 ml-auto">
                            <button type="button" data-crs-confirm-del="${escapeHtml(course.slug)}" ${busy ? 'disabled' : ''} class="min-h-[40px] px-3 rounded-lg bg-error text-on-accent text-sm font-bold">Confirm</button>
                            <button type="button" data-crs-cancel-del class="text-sm text-ink-muted">Cancel</button>
                          </div>
                        `
                          : `
                          <button type="button" data-crs-ask-del="${escapeHtml(course.slug)}" aria-label="${escapeHtml(`Delete ${course.title}`)}" class="ml-auto inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error">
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
          `
        }
      </div>
    `;

    container.querySelector('[data-crs-new]')?.addEventListener('click', () => {
      isNew = true;
      form = emptyCourse(courses.length);
      skillsText = '';
      showForm = true;
      feedback = null;
      draw();
    });

    container.querySelector('[data-crs-import]')?.addEventListener('click', async () => {
      importing = true;
      feedback = null;
      draw();
      try {
        const { added, skipped } = await importDefaultCoursesAdmin();
        feedback =
          added === 0
            ? { type: 'ok', text: `All ${skipped} default courses are already in Firestore. No duplicates created.` }
            : { type: 'ok', text: `Added ${added} published default ${added === 1 ? 'course' : 'courses'}${skipped > 0 ? ` (skipped ${skipped} already present)` : ''}.` };
        await onChanged();
      } catch (err) {
        feedback = { type: 'err', text: formatReadableError(err) };
        importing = false;
        draw();
      }
    });

    container.querySelectorAll('[data-crs-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = courses.find((item) => item.slug === btn.dataset.crsEdit);
        if (!c) return;
        isNew = false;
        form = { ...c, classes: [...(c.classes || [])], image: c.image || '', imageAlt: c.imageAlt || '' };
        skillsText = (c.skillsGained || []).join('\n');
        showForm = true;
        feedback = null;
        draw();
      });
    });

    container.querySelectorAll('[data-crs-toggle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const c = courses.find((item) => item.slug === btn.dataset.crsToggle);
        if (!c) return;
        busy = true;
        feedback = null;
        draw();
        try {
          await toggleCourseHiddenAdmin(c.slug, !c.hidden);
          feedback = { type: 'ok', text: !c.hidden ? `${c.title} is now hidden.` : `${c.title} is now visible.` };
          await onChanged();
        } catch (err) {
          feedback = { type: 'err', text: formatReadableError(err) };
          busy = false;
          draw();
        }
      });
    });

    container.querySelectorAll('[data-crs-ask-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        confirmDeleteSlug = btn.dataset.crsAskDel;
        draw();
      });
    });
    container.querySelector('[data-crs-cancel-del]')?.addEventListener('click', () => {
      confirmDeleteSlug = null;
      draw();
    });
    container.querySelectorAll('[data-crs-confirm-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        busy = true;
        feedback = null;
        draw();
        try {
          await deleteCourseAdmin(btn.dataset.crsConfirmDel);
          confirmDeleteSlug = null;
          feedback = { type: 'ok', text: 'Course deleted.' };
          await onChanged();
        } catch (err) {
          feedback = { type: 'err', text: formatReadableError(err) };
          busy = false;
          draw();
        }
      });
    });

    if (showForm) {
      container.querySelectorAll('[data-cf]').forEach((el) => {
        el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
          const key = el.dataset.cf;
          if (key === 'sessionCount' || key === 'sortOrder') {
            form[key] = Number(el.value) || 0;
          } else {
            form[key] = el.value;
          }
          if (key === 'title' && isNew) {
            form.slug = el.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            const slugEl = container.querySelector('[data-cf="slug"]');
            if (slugEl) slugEl.value = form.slug;
          }
        });
      });

      container.querySelector('[data-cf-skills]')?.addEventListener('input', (e) => {
        skillsText = e.target.value;
      });
      container.querySelector('[data-cf-hidden]')?.addEventListener('change', (e) => {
        form.hidden = e.target.checked;
      });

      container.querySelectorAll('[data-toggle-cls]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const num = Number(btn.dataset.toggleCls);
          if (form.classes.includes(num)) {
            form.classes = form.classes.filter((n) => n !== num);
          } else {
            form.classes = [...form.classes, num].sort((a, b) => a - b);
          }
          draw();
        });
      });

      container.querySelector('[data-crs-cancel]')?.addEventListener('click', () => {
        showForm = false;
        draw();
      });

      container.querySelector('[data-crs-form]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const cleanSlug = String(form.slug || '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-|-$/g, '');
        if (cleanSlug.length < 2) {
          feedback = { type: 'err', text: 'Please enter a valid URL slug (e.g., robotics).' };
          draw();
          return;
        }
        busy = true;
        feedback = null;
        draw();
        try {
          await saveCourseAdmin(
            {
              ...form,
              slug: cleanSlug,
              skillsGained: skillsText.split('\n').map((s) => s.trim()).filter(Boolean),
            },
            isNew
          );
          showForm = false;
          feedback = { type: 'ok', text: isNew ? 'Course added.' : 'Course updated.' };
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
