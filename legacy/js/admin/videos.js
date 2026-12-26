import { icon } from '../icons.js';
import { addVideoAdmin, deleteVideoAdmin, reorderVideosAdmin } from '../db.js';
import { formatReadableError } from '../firebase.js';
import { escapeHtml, parseYouTubeUrl, safeUrl } from '../utils.js';

export function renderAdminVideos(container, videos, { onChanged }) {
  let title = '';
  let url = '';
  let saving = false;
  let busyId = null;
  let confirmDeleteId = null;
  let feedback = null;

  function renderPreviewHtml() {
    if (!url.trim()) return '';
    const parsed = parseYouTubeUrl(url);
    if (parsed) {
      return `
        <div class="rounded-xl bg-tint border border-rule p-3 flex items-center gap-4">
          <img src="${escapeHtml(parsed.thumbnailUrl)}" alt="YouTube thumbnail preview" class="w-28 aspect-video rounded-lg object-cover shrink-0 bg-ink-deep" />
          <div class="min-w-0 text-sm">
            <p class="font-bold text-success-dark">Valid YouTube ${parsed.isShort ? 'Short' : 'video'} detected</p>
            <p class="text-ink-muted truncate tabular-nums">ID: ${escapeHtml(parsed.videoId)}</p>
          </div>
        </div>
      `;
    }
    return `
      <div class="rounded-xl bg-tint border border-rule p-3">
        <p class="text-sm font-semibold text-error">
          Could not recognise a YouTube video ID in that link. Use a watch, youtu.be, or Shorts URL.
        </p>
      </div>
    `;
  }

  function draw() {
    container.innerHTML = `
      <div class="space-y-6">
        <form data-vid-form class="rounded-2xl bg-surface border border-rule p-6 shadow-soft space-y-4">
          <div>
            <h2 class="text-xl font-bold text-ink">Add YouTube video</h2>
            <p class="text-sm text-ink-muted">Paste any YouTube watch, youtu.be, or Shorts link along with a title. Videos load on tap for visitors.</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="video-url" class="block text-sm font-semibold text-ink mb-1">YouTube URL</label>
              <input id="video-url" type="url" required value="${escapeHtml(url)}" placeholder="https://www.youtube.com/watch?v=... or /shorts/..." class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink" />
            </div>

            <div>
              <label for="video-title" class="block text-sm font-semibold text-ink mb-1">Video title</label>
              <input id="video-title" type="text" required minlength="2" maxlength="120" value="${escapeHtml(title)}" placeholder="e.g., Student Robotics Rover Demo" class="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink" />
            </div>
          </div>

          <div data-vid-preview>${renderPreviewHtml()}</div>

          <button type="submit" ${saving ? 'disabled' : ''} class="btn-primary min-h-[48px]">
            ${icon('plus', 'h-4 w-4')}
            <span>${saving ? 'Saving...' : 'Add video'}</span>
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
          videos.length === 0
            ? `<div class="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">No videos added yet. Paste a YouTube link and title above to populate Latest Videos.</div>`
            : `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              ${videos
                .map((video, idx) => {
                  const thumbUrl = `https://i.ytimg.com/vi/${encodeURIComponent(video.youtubeId || '')}/hqdefault.jpg`;
                  return `
                    <article class="rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft flex flex-col">
                      <div class="relative aspect-video bg-ink-deep overflow-hidden">
                        <img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(video.title)}" class="w-full h-full object-cover" />
                        ${video.isShort ? `<span class="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-accent-tint border border-accent-border text-accent text-xs font-bold">Shorts</span>` : ''}
                      </div>

                      <div class="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <p class="text-xs font-semibold text-ink-muted tabular-nums">#${idx + 1} · ${video.isShort ? 'YouTube Short' : 'YouTube Video'}</p>
                          <h3 class="mt-1 text-base font-bold text-ink line-clamp-2">${escapeHtml(video.title)}</h3>
                          <a href="${escapeHtml(safeUrl(video.youtubeUrl))}" target="_blank" rel="noopener noreferrer" class="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline break-all">
                            <span>${escapeHtml(video.youtubeUrl)}</span>
                            ${icon('external-link', 'h-3 w-3 shrink-0')}
                          </a>
                        </div>

                        <div class="flex items-center gap-2 pt-3 border-t border-rule">
                          <button type="button" data-vid-move-up="${idx}" aria-label="${escapeHtml(`Move ${video.title} up`)}" ${idx === 0 || busyId === video.id ? 'disabled' : ''} class="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink disabled:opacity-40 hover:bg-tint">
                            ${icon('arrow-up', 'h-4 w-4')}
                          </button>
                          <button type="button" data-vid-move-down="${idx}" aria-label="${escapeHtml(`Move ${video.title} down`)}" ${idx === videos.length - 1 || busyId === video.id ? 'disabled' : ''} class="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink disabled:opacity-40 hover:bg-tint">
                            ${icon('arrow-down', 'h-4 w-4')}
                          </button>

                          ${
                            confirmDeleteId === video.id
                              ? `
                              <div class="flex items-center gap-2 ml-auto">
                                <button type="button" data-vid-confirm-del="${escapeHtml(video.id)}" ${busyId === video.id ? 'disabled' : ''} class="min-h-[40px] px-3 rounded-lg bg-error text-on-accent text-sm font-bold">Delete</button>
                                <button type="button" data-vid-cancel-del class="text-sm text-ink-muted">No</button>
                              </div>
                            `
                              : `
                              <button type="button" data-vid-ask-del="${escapeHtml(video.id)}" aria-label="${escapeHtml(`Delete ${video.title}`)}" class="ml-auto inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error">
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

    const urlEl = container.querySelector('#video-url');
    const previewEl = container.querySelector('[data-vid-preview]');
    urlEl?.addEventListener('input', () => {
      url = urlEl.value;
      if (previewEl) previewEl.innerHTML = renderPreviewHtml();
    });
    container.querySelector('#video-title')?.addEventListener('input', (e) => {
      title = e.target.value;
    });

    container.querySelector('[data-vid-form]')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const parsedPreview = parseYouTubeUrl(url);
      if (!parsedPreview) {
        feedback = { type: 'err', text: 'Please paste a valid YouTube link (watch, youtu.be, or Shorts).' };
        draw();
        return;
      }
      if (title.trim().length < 2) {
        feedback = { type: 'err', text: 'Please enter a video title (at least 2 characters).' };
        draw();
        return;
      }
      if (videos.some((v) => v.youtubeId === parsedPreview.videoId)) {
        feedback = { type: 'err', text: 'That YouTube video is already in your Latest Videos list.' };
        draw();
        return;
      }

      saving = true;
      feedback = null;
      draw();
      try {
        const maxOrder = videos.reduce((max, item) => Math.max(max, item.order), -1);
        await addVideoAdmin({ title: title.trim(), url: url.trim(), order: maxOrder + 1 });
        title = '';
        url = '';
        feedback = { type: 'ok', text: 'Video added to Latest Videos.' };
        await onChanged();
      } catch (err) {
        feedback = { type: 'err', text: formatReadableError(err) };
        saving = false;
        draw();
      }
    });

    const move = async (index, dir) => {
      const targetIndex = index + dir;
      if (targetIndex < 0 || targetIndex >= videos.length) return;
      const itemA = videos[index];
      const itemB = videos[targetIndex];
      busyId = itemA.id;
      feedback = null;
      draw();
      try {
        const orderA = itemA.order === itemB.order ? index : itemA.order;
        const orderB = itemA.order === itemB.order ? targetIndex : itemB.order;
        await reorderVideosAdmin({ id: itemA.id, order: orderA }, { id: itemB.id, order: orderB });
        await onChanged();
      } catch (err) {
        feedback = { type: 'err', text: formatReadableError(err) };
        busyId = null;
        draw();
      }
    };

    container.querySelectorAll('[data-vid-move-up]').forEach((btn) => {
      btn.addEventListener('click', () => move(Number(btn.dataset.vidMoveUp), -1));
    });
    container.querySelectorAll('[data-vid-move-down]').forEach((btn) => {
      btn.addEventListener('click', () => move(Number(btn.dataset.vidMoveDown), 1));
    });

    container.querySelectorAll('[data-vid-ask-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        confirmDeleteId = btn.dataset.vidAskDel;
        draw();
      });
    });
    container.querySelector('[data-vid-cancel-del]')?.addEventListener('click', () => {
      confirmDeleteId = null;
      draw();
    });
    container.querySelectorAll('[data-vid-confirm-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        busyId = btn.dataset.vidConfirmDel;
        feedback = null;
        draw();
        try {
          await deleteVideoAdmin(busyId);
          confirmDeleteId = null;
          feedback = { type: 'ok', text: 'Video deleted.' };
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
