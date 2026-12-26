import { icon } from '../icons.js';
import {
  deleteGalleryItemAdmin,
  importSiteImagesToGalleryAdmin,
  reorderGalleryAdmin,
  uploadGalleryImageAdmin,
} from '../db.js';
import { formatReadableError } from '../firebase.js';
import { escapeHtml, isCourseGalleryItem, safeAssetSrc } from '../utils.js';

export function renderAdminGallery(container, items, { onChanged }) {
  let selectedFile = null;
  let title = '';
  let category = 'Showcase';
  let caption = '';
  let alt = '';
  let uploading = false;
  let importing = false;
  let busyId = null;
  let confirmDeleteId = null;
  let feedback = null;

  function draw() {
    container.innerHTML = `
      <div class="space-y-6">
        <form data-gal-form class="rounded-2xl bg-surface border border-rule p-6 shadow-soft space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 class="text-xl font-bold text-ink">Upload gallery image</h2>
              <p class="text-sm text-ink-muted">
                Upload new images to Firebase Storage (JPEG, PNG, WebP, or GIF under 5 MB), or import existing site images from public/images (logos excluded).
              </p>
            </div>
            <button type="button" data-gal-import ${importing || uploading ? 'disabled' : ''} class="btn-secondary min-h-[44px] shrink-0">
              ${icon('folder-down', 'h-4 w-4')}
              <span>${importing ? 'Importing...' : 'Import site images'}</span>
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="sm:col-span-2">
              <label for="gal-file" class="block text-sm font-semibold text-ink mb-1">Image file</label>
              <input
                id="gal-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                class="block w-full text-sm text-ink file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:bg-tint file:text-ink file:font-semibold hover:file:bg-rule"
              />
            </div>

            <div>
              <label for="gal-title" class="block text-sm font-semibold text-ink mb-1">Title</label>
              <input id="gal-title" required value="${escapeHtml(title)}" placeholder="e.g., Robotics Workshop" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink" />
            </div>

            <div>
              <label for="gal-cat" class="block text-sm font-semibold text-ink mb-1">Category</label>
              <input id="gal-cat" required value="${escapeHtml(category)}" placeholder="Showcase, Robotics, Workshop..." class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink" />
            </div>

            <div>
              <label for="gal-caption" class="block text-sm font-semibold text-ink mb-1">Caption (optional)</label>
              <input id="gal-caption" value="${escapeHtml(caption)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink" />
            </div>

            <div>
              <label for="gal-alt" class="block text-sm font-semibold text-ink mb-1">Alt text (optional)</label>
              <input id="gal-alt" value="${escapeHtml(alt)}" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink" />
            </div>
          </div>

          <button type="submit" ${uploading ? 'disabled' : ''} class="btn-primary min-h-[48px]">
            ${icon('upload', 'h-4 w-4')}
            <span>${uploading ? 'Uploading...' : 'Upload image'}</span>
          </button>

          ${
            feedback
              ? `<p role="status" class="flex items-center gap-2 text-sm font-semibold ${feedback.type === 'ok' ? 'text-success-dark' : 'text-error'}">
                  ${icon(feedback.type === 'ok' ? 'check-circle-2' : 'alert-circle', 'h-4 w-4 shrink-0')}
                  <span>${escapeHtml(feedback.text)}</span>
                </p>`
              : ''
          }
        </form>

        ${
          items.length === 0
            ? `<div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">No gallery items yet. Click “Import site images” above to add existing files from public/images, or upload a new image.</div>`
            : `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              ${items
                .map((item, idx) => {
                  const imgSrc = safeAssetSrc(item.src);
                  return `
                    <article class="rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft flex flex-col">
                      <div class="aspect-[5/4] bg-tint overflow-hidden">
                        ${
                          imgSrc
                            ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.alt || item.title)}" class="w-full h-full object-contain" />`
                            : ''
                        }
                      </div>

                      <div class="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div class="flex items-center justify-between gap-2">
                            <p class="text-xs font-semibold text-ink-muted">#${idx + 1} · ${escapeHtml(item.category)}</p>
                            ${isCourseGalleryItem(item) ? `<span class="text-[11px] font-semibold text-accent">Hidden on Home</span>` : ''}
                          </div>
                          <h3 class="text-base font-bold text-ink">${escapeHtml(item.title)}</h3>
                          ${item.caption ? `<p class="mt-1 text-sm text-ink-muted line-clamp-2">${escapeHtml(item.caption)}</p>` : ''}
                        </div>

                        <div class="flex items-center gap-2 pt-3 border-t border-rule">
                          <button type="button" data-gal-move-up="${idx}" aria-label="${escapeHtml(`Move ${item.title} up`)}" ${idx === 0 || busyId === item.id ? 'disabled' : ''} class="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink disabled:opacity-40 hover:bg-tint">
                            ${icon('arrow-up', 'h-4 w-4')}
                          </button>
                          <button type="button" data-gal-move-down="${idx}" aria-label="${escapeHtml(`Move ${item.title} down`)}" ${idx === items.length - 1 || busyId === item.id ? 'disabled' : ''} class="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink disabled:opacity-40 hover:bg-tint">
                            ${icon('arrow-down', 'h-4 w-4')}
                          </button>

                          ${
                            confirmDeleteId === item.id
                              ? `
                              <div class="flex items-center gap-2 ml-auto">
                                <button type="button" data-gal-confirm-del="${escapeHtml(item.id)}" ${busyId === item.id ? 'disabled' : ''} class="min-h-[40px] px-3 rounded-lg bg-error text-on-accent text-sm font-bold">Delete</button>
                                <button type="button" data-gal-cancel-del class="text-sm text-ink-muted">No</button>
                              </div>
                            `
                              : `
                              <button type="button" data-gal-ask-del="${escapeHtml(item.id)}" aria-label="${escapeHtml(`Delete ${item.title}`)}" class="ml-auto inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error">
                                ${icon('trash-2', 'h-4 w-4')}
                              </button>
                            `
                          }
                        </div>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          `
        }
      </div>
    `;

    container.querySelector('#gal-file')?.addEventListener('change', (e) => {
      selectedFile = e.target.files?.[0] || null;
    });
    container.querySelector('#gal-title')?.addEventListener('input', (e) => {
      title = e.target.value;
    });
    container.querySelector('#gal-cat')?.addEventListener('input', (e) => {
      category = e.target.value;
    });
    container.querySelector('#gal-caption')?.addEventListener('input', (e) => {
      caption = e.target.value;
    });
    container.querySelector('#gal-alt')?.addEventListener('input', (e) => {
      alt = e.target.value;
    });

    container.querySelector('[data-gal-import]')?.addEventListener('click', async () => {
      importing = true;
      feedback = null;
      draw();
      try {
        const { added, skipped } = await importSiteImagesToGalleryAdmin();
        feedback =
          added === 0
            ? { type: 'ok', text: `All ${skipped} site images from public/images are already in the gallery. No duplicates created.` }
            : { type: 'ok', text: `Imported ${added} site ${added === 1 ? 'image' : 'images'} from public/images${skipped > 0 ? ` (skipped ${skipped} already present)` : ''}.` };
        await onChanged();
      } catch (err) {
        feedback = { type: 'err', text: formatReadableError(err) };
        importing = false;
        draw();
      }
    });

    container.querySelector('[data-gal-form]')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!selectedFile) {
        feedback = { type: 'err', text: 'Please choose an image file first.' };
        draw();
        return;
      }
      if (!title.trim()) {
        feedback = { type: 'err', text: 'Please enter a title for the image.' };
        draw();
        return;
      }
      uploading = true;
      feedback = null;
      draw();
      try {
        const maxOrder = items.reduce((max, item) => Math.max(max, item.order), -1);
        await uploadGalleryImageAdmin(selectedFile, {
          title: title.trim(),
          category: category.trim() || 'Showcase',
          caption: caption.trim(),
          alt: alt.trim() || title.trim(),
          order: maxOrder + 1,
        });
        selectedFile = null;
        title = '';
        caption = '';
        alt = '';
        feedback = { type: 'ok', text: 'Image uploaded to Firebase Storage and added to gallery.' };
        await onChanged();
      } catch (err) {
        feedback = { type: 'err', text: formatReadableError(err) };
        uploading = false;
        draw();
      }
    });

    const move = async (index, dir) => {
      const targetIndex = index + dir;
      if (targetIndex < 0 || targetIndex >= items.length) return;
      const itemA = items[index];
      const itemB = items[targetIndex];
      busyId = itemA.id;
      feedback = null;
      draw();
      try {
        const orderA = itemA.order === itemB.order ? index : itemA.order;
        const orderB = itemA.order === itemB.order ? targetIndex : itemB.order;
        await reorderGalleryAdmin({ id: itemA.id, order: orderA }, { id: itemB.id, order: orderB });
        await onChanged();
      } catch (err) {
        feedback = { type: 'err', text: formatReadableError(err) };
        busyId = null;
        draw();
      }
    };

    container.querySelectorAll('[data-gal-move-up]').forEach((btn) => {
      btn.addEventListener('click', () => move(Number(btn.dataset.galMoveUp), -1));
    });
    container.querySelectorAll('[data-gal-move-down]').forEach((btn) => {
      btn.addEventListener('click', () => move(Number(btn.dataset.galMoveDown), 1));
    });

    container.querySelectorAll('[data-gal-ask-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        confirmDeleteId = btn.dataset.galAskDel;
        draw();
      });
    });
    container.querySelector('[data-gal-cancel-del]')?.addEventListener('click', () => {
      confirmDeleteId = null;
      draw();
    });
    container.querySelectorAll('[data-gal-confirm-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const item = items.find((x) => x.id === btn.dataset.galConfirmDel);
        if (!item) return;
        busyId = item.id;
        feedback = null;
        draw();
        try {
          await deleteGalleryItemAdmin(item);
          confirmDeleteId = null;
          feedback = { type: 'ok', text: 'Gallery item deleted.' };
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
