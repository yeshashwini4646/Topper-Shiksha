import { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  deleteReviewVideoAdmin,
  deleteReviewVideoStorageFileSafe,
  reorderReviewVideosAdmin,
  saveReviewVideoAdmin,
  toggleReviewVideoHiddenAdmin,
  uploadReviewVideoAssetAdmin,
} from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import { parseYouTubeUrl } from '../../utils/youtube';
import type { ManagedReviewVideo, ReviewVideoLabel } from '../../types';

interface AdminReviewVideosProps {
  items: ManagedReviewVideo[];
  onChanged: () => Promise<void>;
}

interface FormState {
  label: ReviewVideoLabel;
  name: string;
  classLabel: string;
  quote: string;
  videoUrl: string;
  videoStoragePath: string;
  thumbnailUrl: string;
  thumbnailStoragePath: string;
  hidden: boolean;
}

const EMPTY_FORM: FormState = {
  label: 'Parent',
  name: '',
  classLabel: '',
  quote: '',
  videoUrl: '',
  videoStoragePath: '',
  thumbnailUrl: '',
  thumbnailStoragePath: '',
  hidden: false,
};

export function AdminReviewVideos({ items, onChanged }: AdminReviewVideosProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrorMessage(null);
    setStatusMessage(null);
    setFormOpen(true);
  };

  const startEdit = (item: ManagedReviewVideo) => {
    setEditingId(item.id);
    setForm({
      label: item.label,
      name: item.name,
      classLabel: item.classLabel,
      quote: item.quote,
      videoUrl: item.videoUrl,
      videoStoragePath: item.videoStoragePath || '',
      thumbnailUrl: item.thumbnailUrl || '',
      thumbnailStoragePath: item.thumbnailStoragePath || '',
      hidden: item.hidden,
    });
    setErrorMessage(null);
    setStatusMessage(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleUploadVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingVideo(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const oldPath = form.videoStoragePath;
      const uploaded = await uploadReviewVideoAssetAdmin(file, 'video');
      setForm((prev) => ({
        ...prev,
        videoUrl: uploaded.url,
        videoStoragePath: uploaded.storagePath,
      }));
      if (oldPath && oldPath !== uploaded.storagePath && !editingId) {
        await deleteReviewVideoStorageFileSafe(oldPath);
      }
      setStatusMessage('Video uploaded. Remember to click Save.');
    } catch (err) {
      setErrorMessage(formatReadableError(err));
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleUploadThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingThumb(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const oldPath = form.thumbnailStoragePath;
      const uploaded = await uploadReviewVideoAssetAdmin(file, 'thumbnail');
      setForm((prev) => ({
        ...prev,
        thumbnailUrl: uploaded.url,
        thumbnailStoragePath: uploaded.storagePath,
      }));
      if (oldPath && oldPath !== uploaded.storagePath && !editingId) {
        await deleteReviewVideoStorageFileSafe(oldPath);
      }
      setStatusMessage('Thumbnail uploaded. Remember to click Save.');
    } catch (err) {
      setErrorMessage(formatReadableError(err));
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (form.name.trim().length < 2) {
      setErrorMessage('Please enter a name (at least 2 characters).');
      return;
    }
    if (!form.videoUrl.trim().startsWith('https://')) {
      setErrorMessage('Please upload a video or paste a valid https:// video link (e.g. YouTube).');
      return;
    }

    setSaving(true);
    try {
      const existing = editingId ? items.find((i) => i.id === editingId) : undefined;
      const nextSortOrder = existing
        ? existing.sortOrder
        : items.reduce((max, i) => Math.max(max, i.sortOrder), 0) + 1;

      await saveReviewVideoAdmin(
        {
          label: form.label,
          name: form.name.trim(),
          classLabel: form.classLabel.trim(),
          quote: form.quote.trim(),
          videoUrl: form.videoUrl.trim(),
          videoStoragePath: form.videoStoragePath.trim(),
          thumbnailUrl: form.thumbnailUrl.trim(),
          thumbnailStoragePath: form.thumbnailStoragePath.trim(),
          hidden: form.hidden,
          sortOrder: nextSortOrder,
        },
        editingId || undefined
      );

      // Clean up replaced Storage files when editing an existing item
      if (existing) {
        if (
          existing.videoStoragePath &&
          existing.videoStoragePath !== form.videoStoragePath.trim()
        ) {
          await deleteReviewVideoStorageFileSafe(existing.videoStoragePath);
        }
        if (
          existing.thumbnailStoragePath &&
          existing.thumbnailStoragePath !== form.thumbnailStoragePath.trim()
        ) {
          await deleteReviewVideoStorageFileSafe(existing.thumbnailStoragePath);
        }
      }

      setStatusMessage(editingId ? 'Video review updated.' : 'Video review added.');
      closeForm();
      await onChanged();
    } catch (err) {
      setErrorMessage(formatReadableError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHidden = async (item: ManagedReviewVideo) => {
    setBusyId(item.id);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await toggleReviewVideoHiddenAdmin(item.id, !item.hidden);
      setStatusMessage(
        !item.hidden ? `"${item.name}" is now hidden.` : `"${item.name}" is now visible on the site.`
      );
      await onChanged();
    } catch (err) {
      setErrorMessage(formatReadableError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const itemA = items[index];
    const itemB = items[targetIdx];

    setBusyId(itemA.id);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const orderA = itemA.sortOrder;
      const orderB = itemB.sortOrder === orderA ? orderA + direction : itemB.sortOrder;
      await reorderReviewVideosAdmin(
        { id: itemA.id, sortOrder: orderA },
        { id: itemB.id, sortOrder: orderB }
      );
      await onChanged();
    } catch (err) {
      setErrorMessage(formatReadableError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: ManagedReviewVideo) => {
    setBusyId(item.id);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await deleteReviewVideoAdmin(item);
      setConfirmDeleteId(null);
      setStatusMessage(`Deleted video review from "${item.name}".`);
      await onChanged();
    } catch (err) {
      setErrorMessage(formatReadableError(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary">Review Videos</h1>
          <p className="mt-1 text-sm sm:text-base text-ink-muted">
            Add parent or student video testimonials for the home page reviews section. The public row stays hidden until at least one item is visible.
          </p>
        </div>

        <button
          type="button"
          onClick={startCreate}
          className="btn-primary min-h-[44px] px-5 text-xs shrink-0 self-start sm:self-center"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add video review</span>
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl bg-accent-tint border border-accent-border p-4 flex items-start gap-2.5 text-accent-text text-sm font-semibold"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-error/10 border border-error/40 p-4 flex items-start gap-2.5 text-error text-sm font-semibold"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-surface border border-rule p-6 shadow-soft space-y-5"
        >
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-rule">
            <h2 className="text-xl font-bold text-primary">
              {editingId ? 'Edit video review' : 'Add new video review'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close form"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rule text-ink hover:bg-tint cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="rv-label" className="block text-sm font-semibold text-ink mb-1.5">
                Label *
              </label>
              <select
                id="rv-label"
                value={form.label}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    label: e.target.value === 'Student' ? 'Student' : 'Parent',
                  }))
                }
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-medium"
              >
                <option value="Parent">Parent</option>
                <option value="Student">Student</option>
              </select>
            </div>

            <div>
              <label htmlFor="rv-name" className="block text-sm font-semibold text-ink mb-1.5">
                Name *
              </label>
              <input
                id="rv-name"
                type="text"
                required
                maxLength={100}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Parent or student name"
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm"
              />
            </div>

            <div>
              <label htmlFor="rv-class" className="block text-sm font-semibold text-ink mb-1.5">
                Class
              </label>
              <input
                id="rv-class"
                type="text"
                maxLength={40}
                value={form.classLabel}
                onChange={(e) => setForm((prev) => ({ ...prev, classLabel: e.target.value }))}
                placeholder="e.g. Class 7"
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="rv-quote" className="block text-sm font-semibold text-ink mb-1.5">
              Short quote
            </label>
            <textarea
              id="rv-quote"
              rows={2}
              maxLength={300}
              value={form.quote}
              onChange={(e) => setForm((prev) => ({ ...prev, quote: e.target.value }))}
              placeholder="One or two sentences shared in the video"
              className="w-full px-3 py-2.5 rounded-lg border border-rule bg-background text-ink text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Video input: upload or link */}
            <div className="rounded-xl bg-tint border border-rule p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="rv-video-url" className="text-sm font-bold text-ink">
                  Video (upload or link) *
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-full border border-primary bg-surface text-xs font-bold text-primary hover:bg-primary-tint cursor-pointer">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploadingVideo ? 'Uploading...' : 'Upload video'}</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="sr-only"
                    disabled={uploadingVideo}
                    onChange={handleUploadVideo}
                  />
                </label>
              </div>
              <input
                id="rv-video-url"
                type="url"
                required
                value={form.videoUrl}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    videoUrl: e.target.value,
                    videoStoragePath: '',
                  }))
                }
                placeholder="https://youtube.com/shorts/... or direct MP4 URL"
                className="w-full min-h-[42px] px-3 rounded-lg border border-rule bg-surface text-ink text-sm"
              />
              <p className="text-xs text-ink-muted">
                Upload MP4/WebM/MOV under 25 MB, or paste a YouTube / Shorts / HTTPS video link.
              </p>
            </div>

            {/* Thumbnail input: upload or link */}
            <div className="rounded-xl bg-tint border border-rule p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="rv-thumb-url" className="text-sm font-bold text-ink">
                  Thumbnail (optional)
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-full border border-primary bg-surface text-xs font-bold text-primary hover:bg-primary-tint cursor-pointer">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploadingThumb ? 'Uploading...' : 'Upload photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    disabled={uploadingThumb}
                    onChange={handleUploadThumbnail}
                  />
                </label>
              </div>
              <input
                id="rv-thumb-url"
                type="url"
                value={form.thumbnailUrl}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    thumbnailUrl: e.target.value,
                    thumbnailStoragePath: '',
                  }))
                }
                placeholder="https://... (auto-filled for YouTube links if left blank)"
                className="w-full min-h-[42px] px-3 rounded-lg border border-rule bg-surface text-ink text-sm"
              />
              <p className="text-xs text-ink-muted">
                Upload JPEG/PNG/WebP/GIF under 5 MB. Vertical (4:5) thumbnails look best.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={!form.hidden}
              onChange={(e) => setForm((prev) => ({ ...prev, hidden: !e.target.checked }))}
              className="h-4 w-4 rounded border-rule text-primary"
            />
            <span>Show on public website</span>
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving || uploadingVideo || uploadingThumb}
              className="btn-primary min-h-[46px] px-6 text-xs"
            >
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add video review'}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="btn-secondary min-h-[46px] px-5 text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-rule p-10 text-center shadow-soft">
          <Video className="h-10 w-10 text-primary mx-auto mb-3 opacity-70" aria-hidden="true" />
          <p className="text-lg font-bold text-ink">No review videos yet</p>
          <p className="mt-1 text-sm text-ink-muted max-w-md mx-auto">
            The video cards row stays hidden on your home page until you add and show your first video review here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item, idx) => {
            const yt = parseYouTubeUrl(item.videoUrl);
            const preview = item.thumbnailUrl || yt?.thumbnailUrl || '';
            const busy = busyId === item.id;

            return (
              <div
                key={item.id}
                className={`rounded-2xl bg-surface border p-4 shadow-soft flex gap-4 ${
                  item.hidden ? 'border-rule opacity-75' : 'border-rule'
                }`}
              >
                <div className="w-24 aspect-[4/5] rounded-xl bg-tint border border-rule overflow-hidden shrink-0 flex items-center justify-center">
                  {preview ? (
                    <img
                      src={preview}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Video className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          item.label === 'Parent'
                            ? 'bg-highlight text-on-accent'
                            : 'bg-accent text-on-accent'
                        }`}
                      >
                        {item.label}
                      </span>
                      {item.hidden && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-tint border border-rule text-ink-muted">
                          Hidden
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-primary truncate">
                      {item.name}
                    </h3>
                    {item.classLabel && (
                      <p className="text-xs font-semibold text-ink-muted">{item.classLabel}</p>
                    )}
                    {item.quote && (
                      <p className="mt-1.5 text-xs text-ink line-clamp-2">“{item.quote}”</p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy || idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      aria-label={`Move ${item.name} up`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rule bg-tint text-ink hover:border-primary disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={busy || idx === items.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      aria-label={`Move ${item.name} down`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rule bg-tint text-ink hover:border-primary disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleHidden(item)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-rule bg-tint text-xs font-bold text-ink hover:border-primary cursor-pointer"
                    >
                      {item.hidden ? (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Show</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hide</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-rule bg-tint text-xs font-bold text-primary hover:border-primary cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(item)}
                          className="h-8 px-2.5 rounded-lg bg-error text-white text-xs font-bold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 px-2 rounded-lg border border-rule text-xs font-bold text-ink cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rule text-error hover:bg-error/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
