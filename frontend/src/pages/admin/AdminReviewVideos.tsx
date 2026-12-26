import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Link2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  deleteReviewVideoAdmin,
  reorderReviewVideosAdmin,
  saveReviewVideoAdmin,
  toggleReviewVideoHiddenAdmin,
  uploadReviewVideoThumbnailAdmin,
} from '../../lib/db';
import {
  deleteReviewVideoFileAdmin,
  isManagedReviewVideoUrl,
  uploadReviewVideoFileAdmin,
  validateReviewVideoFile,
} from '../../lib/cloudinary';
import { formatReadableError } from '../../lib/firebase';
import { parseYouTubeUrl } from '../../utils/youtube';
import { REVIEW_VIDEO_LABELS, type ManagedReviewVideo, type ReviewVideoLabel } from '../../types';

interface AdminReviewVideosProps {
  items: ManagedReviewVideo[];
  onChanged: () => Promise<void>;
}

type VideoSourceMode = 'upload' | 'youtube';

interface FormState {
  label: ReviewVideoLabel;
  name: string;
  classLabel: string;
  quote: string;
  sourceMode: VideoSourceMode;
  youtubeUrl: string;
  uploadedVideoUrl: string;
  thumbnailUrl: string;
  thumbnailStoragePath: string;
  hidden: boolean;
}

const EMPTY_FORM: FormState = {
  label: 'Parent',
  name: '',
  classLabel: '',
  quote: '',
  sourceMode: 'upload',
  youtubeUrl: '',
  uploadedVideoUrl: '',
  thumbnailUrl: '',
  thumbnailStoragePath: '',
  hidden: false,
};

function getLabelBadgeClass(label: ReviewVideoLabel): string {
  switch (label) {
    case 'Parent':
      return 'bg-highlight text-on-accent';
    case 'Principal':
      return 'bg-primary text-white';
    case 'Student':
    default:
      return 'bg-accent text-on-accent';
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminReviewVideos({ items, onChanged }: AdminReviewVideosProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedVideoMeta, setSelectedVideoMeta] = useState<{ name: string; size: number } | null>(null);
  const [localVideoPreviewUrl, setLocalVideoPreviewUrl] = useState<string>('');
  const [videoError, setVideoError] = useState<string | null>(null);

  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Track uploaded files created during this form session that have not yet been saved to Firestore
  const unsavedUploadUrlRef = useRef<string>('');

  useEffect(() => {
    return () => {
      if (localVideoPreviewUrl) {
        URL.revokeObjectURL(localVideoPreviewUrl);
      }
    };
  }, [localVideoPreviewUrl]);

  const clearLocalPreview = () => {
    setLocalVideoPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
  };

  const cleanupUnsavedUpload = async (urlToDelete?: string) => {
    const target = urlToDelete ?? unsavedUploadUrlRef.current;
    if (!target) return;
    if (target === unsavedUploadUrlRef.current) {
      unsavedUploadUrlRef.current = '';
    }
    try {
      await deleteReviewVideoFileAdmin(target);
    } catch {
      // Best-effort cleanup of abandoned temp upload
    }
  };

  const startCreate = () => {
    void cleanupUnsavedUpload();
    clearLocalPreview();
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSelectedVideoMeta(null);
    setUploadProgress(0);
    setVideoError(null);
    setErrorMessage(null);
    setStatusMessage(null);
    setFormOpen(true);
  };

  const startEdit = (item: ManagedReviewVideo) => {
    void cleanupUnsavedUpload();
    clearLocalPreview();
    const isYouTube = Boolean(parseYouTubeUrl(item.videoUrl));
    setEditingId(item.id);
    setForm({
      label: item.label,
      name: item.name,
      classLabel: item.classLabel,
      quote: item.quote,
      sourceMode: isYouTube ? 'youtube' : 'upload',
      youtubeUrl: isYouTube ? item.videoUrl : '',
      uploadedVideoUrl: !isYouTube ? item.videoUrl : '',
      thumbnailUrl: item.thumbnailUrl || '',
      thumbnailStoragePath: item.thumbnailStoragePath || '',
      hidden: item.hidden,
    });
    setSelectedVideoMeta(null);
    setUploadProgress(0);
    setVideoError(null);
    setErrorMessage(null);
    setStatusMessage(null);
    setFormOpen(true);
  };

  const closeForm = (skipCleanup = false) => {
    if (!skipCleanup) {
      void cleanupUnsavedUpload();
    } else {
      unsavedUploadUrlRef.current = '';
    }
    clearLocalPreview();
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSelectedVideoMeta(null);
    setUploadProgress(0);
    setVideoError(null);
  };

  const handleUploadVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setVideoError(null);
    setErrorMessage(null);
    setStatusMessage(null);

    const validationError = validateReviewVideoFile(file);
    if (validationError) {
      setVideoError(validationError);
      return;
    }

    clearLocalPreview();
    const objectUrl = URL.createObjectURL(file);
    setLocalVideoPreviewUrl(objectUrl);
    setSelectedVideoMeta({ name: file.name, size: file.size });
    setUploadingVideo(true);
    setUploadProgress(1);

    try {
      const previousUnsaved = unsavedUploadUrlRef.current;
      const uploaded = await uploadReviewVideoFileAdmin(file, (percent) => {
        setUploadProgress(percent);
      });

      // Clean up an earlier unsaved upload from this same form session
      if (previousUnsaved && previousUnsaved !== uploaded.url) {
        void cleanupUnsavedUpload(previousUnsaved);
      }

      unsavedUploadUrlRef.current = uploaded.url;
      setForm((prev) => ({
        ...prev,
        sourceMode: 'upload',
        uploadedVideoUrl: uploaded.url,
      }));
      setUploadProgress(100);
      setStatusMessage('Video uploaded. Remember to click Save.');
    } catch (err) {
      clearLocalPreview();
      setSelectedVideoMeta(null);
      setUploadProgress(0);
      setVideoError(formatReadableError(err));
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleRemoveUploadedVideo = () => {
    const current = form.uploadedVideoUrl;
    if (current && current === unsavedUploadUrlRef.current) {
      void cleanupUnsavedUpload(current);
    }
    clearLocalPreview();
    setSelectedVideoMeta(null);
    setUploadProgress(0);
    setVideoError(null);
    setForm((prev) => ({ ...prev, uploadedVideoUrl: '' }));
  };

  const handleUploadThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingThumb(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const uploaded = await uploadReviewVideoThumbnailAdmin(file, (msg) =>
        setStatusMessage(msg)
      );
      setForm((prev) => ({
        ...prev,
        thumbnailUrl: uploaded.url,
        thumbnailStoragePath: uploaded.storagePath,
      }));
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
    setVideoError(null);
    setStatusMessage(null);

    if (form.name.trim().length < 2) {
      setErrorMessage('Please enter a name (at least 2 characters).');
      return;
    }

    let finalVideoUrl = '';
    if (form.sourceMode === 'youtube') {
      const parsedYouTube = parseYouTubeUrl(form.youtubeUrl);
      if (!parsedYouTube) {
        setVideoError(
          'Please enter a valid YouTube link (e.g., https://www.youtube.com/watch?v=... or https://youtube.com/shorts/...).'
        );
        return;
      }
      finalVideoUrl = parsedYouTube.canonicalUrl;
    } else {
      const trimmed = form.uploadedVideoUrl.trim();
      if (!trimmed || !trimmed.startsWith('https://')) {
        setVideoError('Please upload an MP4 or WebM video before saving.');
        return;
      }
      finalVideoUrl = trimmed;
    }

    setSaving(true);
    try {
      const existing = editingId ? items.find((i) => i.id === editingId) : undefined;
      const previousVideoUrl = existing?.videoUrl || '';
      const nextSortOrder = existing
        ? existing.sortOrder
        : items.reduce((max, i) => Math.max(max, i.sortOrder), 0) + 1;

      await saveReviewVideoAdmin(
        {
          label: form.label,
          name: form.name.trim(),
          classLabel: form.classLabel.trim(),
          quote: form.quote.trim(),
          videoUrl: finalVideoUrl,
          videoStoragePath: '',
          thumbnailUrl: form.thumbnailUrl.trim(),
          thumbnailStoragePath: form.thumbnailStoragePath.trim(),
          hidden: form.hidden,
          sortOrder: nextSortOrder,
        },
        editingId || undefined
      );

      // If an unsaved upload existed while user switched to YouTube link before saving, clean it up
      if (unsavedUploadUrlRef.current && unsavedUploadUrlRef.current !== finalVideoUrl) {
        void cleanupUnsavedUpload(unsavedUploadUrlRef.current);
      }

      // If editing an existing record and its old uploaded video was replaced, delete the old file from storage
      let storageWarning: string | undefined;
      if (
        previousVideoUrl &&
        previousVideoUrl !== finalVideoUrl &&
        isManagedReviewVideoUrl(previousVideoUrl)
      ) {
        try {
          await deleteReviewVideoFileAdmin(previousVideoUrl);
        } catch (delErr) {
          storageWarning = `Saved, but the old video file could not be removed from storage: ${formatReadableError(delErr)}`;
        }
      }

      setStatusMessage(
        storageWarning || (editingId ? 'Video review updated.' : 'Video review added.')
      );
      closeForm(true);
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
      const result = await deleteReviewVideoAdmin(item);
      setConfirmDeleteId(null);
      if (result.storageWarning) {
        setErrorMessage(result.storageWarning);
      } else {
        const note = item.thumbnailStoragePath?.startsWith('cloudinary:')
          ? ' To free storage space, you can also delete the thumbnail from your Cloudinary Media Library.'
          : '';
        setStatusMessage(`Removed video review from "${item.name}" from the website.${note}`);
      }
      await onChanged();
    } catch (err) {
      setErrorMessage(formatReadableError(err));
    } finally {
      setBusyId(null);
    }
  };

  const activeUploadPreview = localVideoPreviewUrl || form.uploadedVideoUrl;
  const parsedYouTubePreview = parseYouTubeUrl(form.youtubeUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary">Review Videos</h1>
          <p className="mt-1 text-sm sm:text-base text-ink-muted">
            Add parent or student video testimonials by uploading an MP4/WebM file or pasting a YouTube link. The public row stays hidden until at least one item is visible.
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
              onClick={() => closeForm(false)}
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
                onChange={(e) => {
                  const selected = e.target.value as ReviewVideoLabel;
                  setForm((prev) => ({
                    ...prev,
                    label: REVIEW_VIDEO_LABELS.includes(selected) ? selected : 'Parent',
                  }));
                }}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-medium"
              >
                {REVIEW_VIDEO_LABELS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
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
            {/* Video source: Upload video OR YouTube link */}
            <div className="rounded-xl bg-tint border border-rule p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-ink">Review video *</span>
                <div
                  role="tablist"
                  aria-label="Choose video source"
                  className="inline-flex rounded-lg bg-surface border border-rule p-1 gap-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={form.sourceMode === 'upload'}
                    onClick={() => {
                      setVideoError(null);
                      setForm((prev) => ({ ...prev, sourceMode: 'upload' }));
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      form.sourceMode === 'upload'
                        ? 'bg-primary text-white'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload video</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={form.sourceMode === 'youtube'}
                    onClick={() => {
                      setVideoError(null);
                      setForm((prev) => ({ ...prev, sourceMode: 'youtube' }));
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      form.sourceMode === 'youtube'
                        ? 'bg-primary text-white'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>YouTube link</span>
                  </button>
                </div>
              </div>

              {form.sourceMode === 'upload' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-full border border-primary bg-surface text-xs font-bold text-primary hover:bg-primary-tint cursor-pointer">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {uploadingVideo
                          ? 'Uploading...'
                          : form.uploadedVideoUrl
                          ? 'Replace video'
                          : 'Choose MP4 or WebM'}
                      </span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,.mp4,.webm"
                        className="sr-only"
                        disabled={uploadingVideo}
                        onChange={handleUploadVideoFile}
                      />
                    </label>
                    {form.uploadedVideoUrl && !uploadingVideo && (
                      <button
                        type="button"
                        onClick={handleRemoveUploadedVideo}
                        className="text-xs font-semibold text-error hover:underline cursor-pointer"
                      >
                        Remove video
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-ink-muted">
                    MP4 or WebM only, maximum 50 MB.
                    {selectedVideoMeta
                      ? ` Selected: ${selectedVideoMeta.name} (${formatFileSize(selectedVideoMeta.size)})`
                      : ''}
                  </p>

                  {uploadingVideo && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-ink">
                        <span>Uploading video...</span>
                        <span className="tabular-nums">{uploadProgress}%</span>
                      </div>
                      <div
                        className="h-2.5 w-full rounded-full bg-surface border border-rule overflow-hidden"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={uploadProgress}
                      >
                        <div
                          className="h-full bg-primary transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {activeUploadPreview && (
                    <div className="rounded-lg overflow-hidden bg-surface border border-rule">
                      <video
                        src={activeUploadPreview}
                        poster={form.thumbnailUrl || undefined}
                        controls
                        preload="metadata"
                        playsInline
                        className="w-full max-h-[220px] object-contain bg-[#0B0B0D]"
                      >
                        Your browser does not support video preview.
                      </video>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <label htmlFor="rv-video-url" className="sr-only">
                    YouTube video link
                  </label>
                  <input
                    id="rv-video-url"
                    type="url"
                    value={form.youtubeUrl}
                    onChange={(e) => {
                      setVideoError(null);
                      setForm((prev) => ({
                        ...prev,
                        youtubeUrl: e.target.value,
                      }));
                    }}
                    placeholder="https://www.youtube.com/watch?v=... or https://youtube.com/shorts/..."
                    className="w-full min-h-[42px] px-3 rounded-lg border border-rule bg-surface text-ink text-sm"
                  />
                  <p className="text-xs text-ink-muted">
                    Paste a YouTube, youtu.be, or YouTube Shorts link.
                  </p>
                  {parsedYouTubePreview && (
                    <div className="rounded-lg overflow-hidden border border-rule bg-surface aspect-video max-h-[180px]">
                      <img
                        src={parsedYouTubePreview.thumbnailUrl}
                        alt="YouTube video preview thumbnail"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>
              )}

              {videoError && (
                <p
                  role="alert"
                  className="flex items-start gap-2 text-xs font-semibold text-error"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{videoError}</span>
                </p>
              )}
            </div>

            {/* Thumbnail input: upload or link */}
            <div className="rounded-xl bg-tint border border-rule p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="rv-thumb-url" className="text-sm font-bold text-ink">
                  Thumbnail / poster (optional)
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-full border border-primary bg-surface text-xs font-bold text-primary hover:bg-primary-tint cursor-pointer">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploadingThumb ? 'Uploading...' : 'Upload photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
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
                placeholder="https://... (auto-filled from YouTube if left blank)"
                className="w-full min-h-[42px] px-3 rounded-lg border border-rule bg-surface text-ink text-sm"
              />
              <p className="text-xs text-ink-muted">
                Upload JPEG, PNG, or WebP under 5 MB (large images are compressed automatically). Used as the poster image for uploaded videos.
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
              disabled={saving || uploadingThumb || uploadingVideo}
              className="btn-primary min-h-[46px] px-6 text-xs"
            >
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add video review'}
            </button>
            <button
              type="button"
              onClick={() => closeForm(false)}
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
            const isUploaded = !yt && item.videoUrl.startsWith('https://');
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
                  ) : isUploaded ? (
                    <video
                      src={item.videoUrl}
                      preload="metadata"
                      playsInline
                      muted
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Video className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${getLabelBadgeClass(item.label)}`}
                      >
                        {item.label}
                      </span>
                      <span className="font-semibold text-ink-muted">
                        {yt ? 'YouTube' : 'Uploaded video'}
                      </span>
                      {item.hidden && (
                        <span className="font-semibold text-ink-muted">· Hidden</span>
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
