import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FolderDown,
  Info,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteGalleryItemAdmin,
  importSiteImagesToGalleryAdmin,
  reorderGalleryAdmin,
  updateGalleryCategoryAdmin,
  updateGalleryShowOnHomeAdmin,
  uploadGalleryImageAdmin,
} from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import {
  buildGalleryTabCollections,
  isCertificateTabItem,
  isShownOnHome,
} from '../../utils/galleryFilter';
import type { ManagedGalleryItem } from '../../types';

const GALLERY_CATEGORY_OPTIONS = [
  'Moments',
  'Certificates',
  'Classroom',
  'Showcase',
  'Awards',
  'Feedback',
  'Events',
] as const;

function formatCategoryOption(opt: string): string {
  if (opt === 'Certificates') return 'Certificates (Certificates tab)';
  if (opt === 'Moments') return 'Moments (Moments tab)';
  return opt;
}

interface AdminGalleryProps {
  items: ManagedGalleryItem[];
  onChanged: () => Promise<void>;
}

export function AdminGallery({ items, onChanged }: AdminGalleryProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Moments');
  const [caption, setCaption] = useState('');
  const [alt, setAlt] = useState('');
  const [showOnHome, setShowOnHome] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const tabCollections = useMemo(() => buildGalleryTabCollections(items), [items]);
  const heldBackIds = useMemo(() => {
    const ids = new Set<string>();
    if (tabCollections.certificates.heldBack) ids.add(tabCollections.certificates.heldBack.id);
    if (tabCollections.moments.heldBack) ids.add(tabCollections.moments.heldBack.id);
    return ids;
  }, [tabCollections]);
  const hasOddTab = Boolean(
    tabCollections.certificates.heldBack || tabCollections.moments.heldBack
  );

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback({ type: 'err', text: 'Please choose an image file first.' });
      return;
    }
    if (!title.trim()) {
      setFeedback({ type: 'err', text: 'Please enter a title for the image.' });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const maxOrder = items.reduce((max, item) => Math.max(max, item.order), -1);
      await uploadGalleryImageAdmin(
        selectedFile,
        {
          title: title.trim(),
          category: category.trim() || 'Moments',
          caption: caption.trim(),
          alt: alt.trim() || title.trim(),
          order: maxOrder + 1,
          showOnHome,
        },
        (msg) => setFeedback({ type: 'ok', text: msg })
      );
      setSelectedFile(null);
      setTitle('');
      setCaption('');
      setAlt('');
      setShowOnHome(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await onChanged();
      setFeedback({ type: 'ok', text: 'Image uploaded and added to gallery.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setUploading(false);
    }
  };

  const handleImportSiteImages = async () => {
    setImporting(true);
    setFeedback(null);
    try {
      const { added, skipped } = await importSiteImagesToGalleryAdmin();
      await onChanged();
      if (added === 0) {
        setFeedback({
          type: 'ok',
          text: `All ${skipped} site images from public/images are already in the gallery. No duplicates created.`,
        });
      } else {
        setFeedback({
          type: 'ok',
          text: `Imported ${added} site ${added === 1 ? 'image' : 'images'} from public/images${
            skipped > 0 ? ` (skipped ${skipped} already present)` : ''
          }.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setImporting(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const itemA = items[index];
    const itemB = items[targetIndex];
    setBusyId(itemA.id);
    setFeedback(null);
    try {
      const orderA = itemA.order === itemB.order ? index : itemA.order;
      const orderB = itemA.order === itemB.order ? targetIndex : itemB.order;
      await reorderGalleryAdmin({ id: itemA.id, order: orderA }, { id: itemB.id, order: orderB });
      await onChanged();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCategoryChange = async (item: ManagedGalleryItem, nextCategory: string) => {
    if (!nextCategory || nextCategory === item.category) return;
    setBusyId(item.id);
    setFeedback(null);
    try {
      await updateGalleryCategoryAdmin(item.id, nextCategory);
      await onChanged();
      setFeedback({
        type: 'ok',
        text: isCertificateTabItem({ category: nextCategory })
          ? `"${item.title}" moved to the Certificates tab.`
          : `"${item.title}" shown in the Moments tab (${nextCategory}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleShowOnHome = async (item: ManagedGalleryItem) => {
    const nextValue = !isShownOnHome(item);
    setBusyId(item.id);
    setFeedback(null);
    try {
      await updateGalleryShowOnHomeAdmin(item.id, nextValue);
      await onChanged();
      setFeedback({
        type: 'ok',
        text: nextValue
          ? `"${item.title}" is now shown on the Home page.`
          : `"${item.title}" is now hidden from the Home page.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: ManagedGalleryItem) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      await deleteGalleryItemAdmin(item);
      setConfirmDeleteId(null);
      await onChanged();
      const note = item.storagePath?.startsWith('cloudinary:')
        ? ' To free storage space, you can also delete it from your Cloudinary Media Library.'
        : '';
      setFeedback({ type: 'ok', text: `Gallery item removed from website.${note}` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleUpload}
        className="rounded-2xl bg-surface border border-rule p-6 shadow-soft space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-ink">Upload gallery image</h2>
            <p className="text-sm text-ink-muted">
              Upload new images (JPEG, PNG, or WebP under 5 MB; large images are compressed automatically), or import existing site images from public/images (logos excluded).
            </p>
          </div>
          <button
            type="button"
            disabled={importing || uploading}
            onClick={handleImportSiteImages}
            className="btn-secondary min-h-[44px] shrink-0"
          >
            <FolderDown className="h-4 w-4" aria-hidden="true" />
            <span>{importing ? 'Importing...' : 'Import site images'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="gal-file" className="block text-sm font-semibold text-ink mb-1">
              Image file
            </label>
            <input
              ref={fileInputRef}
              id="gal-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-ink file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:bg-tint file:text-ink file:font-semibold hover:file:bg-rule"
            />
          </div>

          <div>
            <label htmlFor="gal-title" className="block text-sm font-semibold text-ink mb-1">
              Title
            </label>
            <input
              id="gal-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Robotics Workshop"
              className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink"
            />
          </div>

          <div>
            <label htmlFor="gal-cat" className="block text-sm font-semibold text-ink mb-1">
              Gallery tab / category
            </label>
            <select
              id="gal-cat"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink"
            >
              {GALLERY_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {formatCategoryOption(opt)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="gal-caption" className="block text-sm font-semibold text-ink mb-1">
              Caption (optional)
            </label>
            <input
              id="gal-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink"
            />
          </div>

          <div>
            <label htmlFor="gal-alt" className="block text-sm font-semibold text-ink mb-1">
              Alt text (optional)
            </label>
            <input
              id="gal-alt"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="inline-flex items-center gap-3 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={showOnHome}
                onClick={() => setShowOnHome((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                  showOnHome
                    ? 'bg-primary border-primary'
                    : 'bg-rule border-rule'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    showOnHome ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="text-sm font-semibold text-ink">
                Show on Home
              </span>
            </label>
          </div>
        </div>

        <button type="submit" disabled={uploading} className="btn-primary min-h-[48px]">
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{uploading ? 'Uploading...' : 'Upload image'}</span>
        </button>

        {feedback && (
          <p
            role="status"
            className={`flex items-center gap-2 text-sm font-semibold ${
              feedback.type === 'ok' ? 'text-success-dark' : 'text-error'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </p>
        )}
      </form>

      {hasOddTab && (
        <div
          role="status"
          className="rounded-2xl bg-[#FFF8E3] border border-[#F5DE9A] p-4 sm:p-5 flex items-start gap-3 text-sm text-ink shadow-soft"
        >
          <Info className="h-5 w-5 text-highlight-text shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-bold text-highlight-text">
              Even-row display active — oldest photo held back (not deleted)
            </p>
            {tabCollections.certificates.heldBack && (
              <p>
                <strong>Certificates tab</strong> has{' '}
                {tabCollections.certificates.all.length} photos (odd). Holding back{' '}
                <strong>“{tabCollections.certificates.heldBack.title}”</strong> until another
                certificate photo is uploaded. Showing {tabCollections.certificates.visible.length}{' '}
                on the site.
              </p>
            )}
            {tabCollections.moments.heldBack && (
              <p>
                <strong>Moments tab</strong> has {tabCollections.moments.all.length} photos (odd).
                Holding back <strong>“{tabCollections.moments.heldBack.title}”</strong> until
                another moment photo is uploaded. Showing {tabCollections.moments.visible.length}{' '}
                on the site.
              </p>
            )}
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
          No gallery items yet. Click “Import site images” above to add existing files from public/images, or upload a new image.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item, idx) => (
            <article
              key={item.id}
              className="rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft flex flex-col"
            >
              <div className="aspect-[5/4] bg-tint overflow-hidden">
                <img
                  src={item.src}
                  alt={item.alt || item.title}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-ink-muted">
                      #{idx + 1} · {item.category}
                    </p>
                    {!isShownOnHome(item) ? (
                      <span className="text-[11px] font-bold text-accent-text">
                        Hidden on Home
                      </span>
                    ) : isCertificateTabItem(item) ? (
                      <span className="text-[11px] font-bold text-primary">
                        Certificates tab
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-ink-muted">
                        Moments tab
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-ink">{item.title}</h3>
                  {heldBackIds.has(item.id) && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFF8E3] border border-[#F5DE9A] text-xs font-bold text-highlight-text">
                      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Held back (odd count) · not deleted</span>
                    </p>
                  )}
                  {item.caption && (
                    <p className="mt-1 text-sm text-ink-muted line-clamp-2">{item.caption}</p>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-rule bg-background px-3 py-2">
                    <span className="text-xs font-semibold text-ink">Show on Home</span>
                    <button
                      type="button"
                      role="switch"
                      aria-label={`Show ${item.title} on Home`}
                      aria-checked={isShownOnHome(item)}
                      disabled={busyId === item.id}
                      onClick={() => void handleToggleShowOnHome(item)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 cursor-pointer ${
                        isShownOnHome(item)
                          ? 'bg-primary border-primary'
                          : 'bg-rule border-rule'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                          isShownOnHome(item) ? 'translate-x-5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="mt-3">
                    <label
                      htmlFor={`gal-item-cat-${item.id}`}
                      className="block text-xs font-semibold text-ink-muted mb-1"
                    >
                      Gallery tab / category
                    </label>
                    <select
                      id={`gal-item-cat-${item.id}`}
                      disabled={busyId === item.id}
                      value={item.category}
                      onChange={(e) => void handleCategoryChange(item, e.target.value)}
                      className="w-full min-h-[38px] px-2.5 rounded-lg border border-rule bg-background text-ink text-sm"
                    >
                      {!GALLERY_CATEGORY_OPTIONS.includes(
                        item.category as (typeof GALLERY_CATEGORY_OPTIONS)[number]
                      ) && (
                        <option value={item.category}>{item.category}</option>
                      )}
                      {GALLERY_CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {formatCategoryOption(opt)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-rule">
                  <button
                    type="button"
                    aria-label={`Move ${item.title} up`}
                    disabled={idx === 0 || busyId === item.id}
                    onClick={() => handleMove(idx, -1)}
                    className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink disabled:opacity-40 hover:bg-tint"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${item.title} down`}
                    disabled={idx === items.length - 1 || busyId === item.id}
                    onClick={() => handleMove(idx, 1)}
                    className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink disabled:opacity-40 hover:bg-tint"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleDelete(item)}
                        className="min-h-[40px] px-3 rounded-lg bg-error text-white text-sm font-bold"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-sm text-ink-muted"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete ${item.title}`}
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="ml-auto inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
