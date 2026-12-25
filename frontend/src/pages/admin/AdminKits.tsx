import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deleteKitItemAdmin,
  reorderKitsAdmin,
  saveKitItemAdmin,
  toggleKitHiddenAdmin,
  uploadKitPhotoAdmin,
} from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import type { KitItemKind, ManagedKitItem } from '../../types';

interface AdminKitsProps {
  kits: ManagedKitItem[];
  onChanged: () => Promise<void>;
}

interface KitFormState {
  kind: KitItemKind;
  title: string;
  badge: string;
  description: string;
  image: string;
  storagePath: string;
  imageAlt: string;
  sampleImages: string[];
  sampleStoragePaths: string[];
  hidden: boolean;
  featured: boolean;
  sortOrder: number;
}

const EMPTY_FORM: KitFormState = {
  kind: 'kit',
  title: '',
  badge: '',
  description: '',
  image: '',
  storagePath: '',
  imageAlt: '',
  sampleImages: [],
  sampleStoragePaths: [],
  hidden: false,
  featured: false,
  sortOrder: 0,
};

export function AdminKits({ kits, onChanged }: AdminKitsProps) {
  const mainFileRef = useRef<HTMLInputElement | null>(null);
  const sampleFilesRef = useRef<HTMLInputElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<KitFormState>(EMPTY_FORM);
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingSamples, setUploadingSamples] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const kitItems = kits
    .filter((k) => k.kind === 'kit')
    .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
  const categoryItems = kits
    .filter((k) => k.kind === 'category')
    .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));

  const openNewForm = (kind: KitItemKind) => {
    const siblings = kind === 'kit' ? kitItems : categoryItems;
    const maxOrder = siblings.reduce((max, item) => Math.max(max, item.sortOrder), -1);
    setEditingId(null);
    setForm({ ...EMPTY_FORM, kind, sortOrder: maxOrder + 1 });
    setFormOpen(true);
    setFeedback(null);
  };

  const openEditForm = (item: ManagedKitItem) => {
    setEditingId(item.id);
    setForm({
      kind: item.kind,
      title: item.title,
      badge: item.badge,
      description: item.description,
      image: item.image || '',
      storagePath: item.storagePath || '',
      imageAlt: item.imageAlt || '',
      sampleImages: [...item.sampleImages],
      sampleStoragePaths: [...item.sampleStoragePaths],
      hidden: item.hidden,
      featured: item.kind === 'kit' && Boolean(item.featured),
      sortOrder: item.sortOrder,
    });
    setFormOpen(true);
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    if (mainFileRef.current) mainFileRef.current.value = '';
    if (sampleFilesRef.current) sampleFilesRef.current.value = '';
  };

  const handleMainPhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingMain(true);
    setFeedback(null);
    try {
      const uploaded = await uploadKitPhotoAdmin(file, (msg) =>
        setFeedback({ type: 'ok', text: msg })
      );
      setForm((prev) => ({
        ...prev,
        image: uploaded.url,
        storagePath: uploaded.storagePath,
      }));
      setFeedback({ type: 'ok', text: 'Main photo uploaded.' });
    } catch (err) {
      setFeedback({ type: 'err', text: formatReadableError(err) });
    } finally {
      setUploadingMain(false);
      if (mainFileRef.current) mainFileRef.current.value = '';
    }
  };

  const handleSamplePhotosUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remaining = Math.max(0, 6 - form.sampleImages.length);
    if (remaining === 0) {
      setFeedback({ type: 'err', text: 'You can attach up to 6 sample project photos per kit.' });
      return;
    }

    const files = Array.from(fileList).slice(0, remaining);
    setUploadingSamples(true);
    setFeedback(null);
    const uploadedUrls: string[] = [];
    const uploadedPaths: string[] = [];
    try {
      for (const file of files) {
        const res = await uploadKitPhotoAdmin(file, (msg) =>
          setFeedback({ type: 'ok', text: msg })
        );
        uploadedUrls.push(res.url);
        uploadedPaths.push(res.storagePath);
      }
      setForm((prev) => ({
        ...prev,
        sampleImages: [...prev.sampleImages, ...uploadedUrls].slice(0, 6),
        sampleStoragePaths: [...prev.sampleStoragePaths, ...uploadedPaths].slice(0, 6),
      }));
      setFeedback({
        type: 'ok',
        text: `Uploaded ${uploadedUrls.length} sample project ${uploadedUrls.length === 1 ? 'photo' : 'photos'}.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: formatReadableError(err) });
    } finally {
      setUploadingSamples(false);
      if (sampleFilesRef.current) sampleFilesRef.current.value = '';
    }
  };

  const handleRemoveSample = (index: number) => {
    setForm((prev) => ({
      ...prev,
      sampleImages: prev.sampleImages.filter((_, idx) => idx !== index),
      sampleStoragePaths: prev.sampleStoragePaths.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      setFeedback({ type: 'err', text: 'Please enter a name (at least 2 characters).' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await saveKitItemAdmin(
        {
          kind: form.kind,
          title: form.title.trim(),
          badge: form.kind === 'kit' ? form.badge.trim() : '',
          description: form.description.trim(),
          image: form.image.trim(),
          storagePath: form.storagePath.trim(),
          imageAlt: form.imageAlt.trim() || form.title.trim(),
          sampleImages: form.kind === 'kit' ? form.sampleImages : [],
          sampleStoragePaths: form.kind === 'kit' ? form.sampleStoragePaths : [],
          hidden: form.hidden,
          featured: form.kind === 'kit' ? form.featured : false,
          sortOrder: form.sortOrder,
        },
        editingId || undefined
      );
      const savedKind = form.kind === 'kit' ? 'Kit card' : 'Category tile';
      closeForm();
      await onChanged();
      setFeedback({
        type: 'ok',
        text: editingId ? `${savedKind} updated.` : `${savedKind} added.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: formatReadableError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHidden = async (item: ManagedKitItem) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      await toggleKitHiddenAdmin(item.id, !item.hidden);
      await onChanged();
      setFeedback({
        type: 'ok',
        text: !item.hidden ? `"${item.title}" hidden from website.` : `"${item.title}" is now visible.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: formatReadableError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (group: ManagedKitItem[], index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= group.length) return;
    const itemA = group[index];
    const itemB = group[targetIndex];
    setBusyId(itemA.id);
    setFeedback(null);
    try {
      const orderA = itemA.sortOrder === itemB.sortOrder ? index : itemA.sortOrder;
      const orderB = itemA.sortOrder === itemB.sortOrder ? targetIndex : itemB.sortOrder;
      await reorderKitsAdmin({ id: itemA.id, sortOrder: orderA }, { id: itemB.id, sortOrder: orderB });
      await onChanged();
    } catch (err) {
      setFeedback({ type: 'err', text: formatReadableError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: ManagedKitItem) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      await deleteKitItemAdmin(item);
      setConfirmDeleteId(null);
      if (editingId === item.id) closeForm();
      await onChanged();
      const hasCloudinary =
        Boolean(item.storagePath?.startsWith('cloudinary:')) ||
        item.sampleStoragePaths.some((p) => p.startsWith('cloudinary:'));
      const note = hasCloudinary
        ? ' To free storage space, you can also delete the files from your Cloudinary Media Library.'
        : '';
      setFeedback({ type: 'ok', text: `"${item.title}" removed from website.${note}` });
    } catch (err) {
      setFeedback({ type: 'err', text: formatReadableError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const renderGroup = (title: string, hint: string, group: ManagedKitItem[], kind: KitItemKind) => (
    <section className="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <p className="text-sm text-ink-muted">{hint}</p>
        </div>
        <button
          type="button"
          onClick={() => openNewForm(kind)}
          className="btn-secondary min-h-[44px] px-4 text-sm self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{kind === 'kit' ? 'Add kit card' : 'Add category tile'}</span>
        </button>
      </div>

      {group.length === 0 ? (
        <div className="rounded-xl bg-tint border border-dashed border-rule p-6 text-center text-sm text-ink-muted">
          {kind === 'kit'
            ? 'No kit cards yet. The home page shows 3 clear placeholders until you add kits here.'
            : 'No custom category tiles yet. Default placeholders (Modules, Components, Kits, Building Blocks) appear on the home page until you add tiles here.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {group.map((item, idx) => (
            <article
              key={item.id}
              className={`rounded-xl bg-background border p-4 flex flex-col gap-3 ${
                item.hidden ? 'border-rule/60 opacity-75' : 'border-rule'
              }`}
            >
              <div className="aspect-[4/3] rounded-lg overflow-hidden bg-tint border border-rule relative">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.imageAlt || item.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-ink-muted text-xs font-semibold gap-1">
                    <ImagePlus className="h-6 w-6 text-accent-text/80" aria-hidden="true" />
                    <span>No photo yet</span>
                  </div>
                )}
                {item.badge && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-highlight text-ink text-xs font-bold shadow-soft">
                    {item.badge}
                  </span>
                )}
                {(item.hidden || (item.kind === 'kit' && item.featured)) && (
                  <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
                    {item.kind === 'kit' && item.featured && (
                      <span className="px-2 py-0.5 rounded bg-primary text-white text-xs font-bold shadow-soft">
                        Featured
                      </span>
                    )}
                    {item.hidden && (
                      <span className="px-2 py-0.5 rounded bg-white/95 border border-rule text-ink-muted text-xs font-semibold">
                        Hidden
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-bold text-ink leading-snug">{item.title}</h4>
                {item.kind === 'kit' && (
                  <p className="text-xs text-ink-muted mt-0.5">
                    {item.sampleImages.length} sample project {item.sampleImages.length === 1 ? 'photo' : 'photos'}
                  </p>
                )}
              </div>

              <div className="mt-auto pt-2 flex flex-wrap items-center gap-2 border-t border-rule">
                <button
                  type="button"
                  disabled={busyId === item.id || idx === 0}
                  onClick={() => handleMove(group, idx, -1)}
                  aria-label={`Move ${item.title} earlier`}
                  className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-rule bg-surface text-ink disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id || idx === group.length - 1}
                  onClick={() => handleMove(group, idx, 1)}
                  aria-label={`Move ${item.title} later`}
                  className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-rule bg-surface text-ink disabled:opacity-40"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => openEditForm(item)}
                  className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-rule bg-surface text-ink text-xs font-semibold hover:border-primary/50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleToggleHidden(item)}
                  className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-rule bg-surface text-ink text-xs font-semibold hover:border-primary/50"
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

                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleDelete(item)}
                      className="h-9 px-2.5 rounded-lg bg-error text-white text-xs font-bold"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="h-9 px-1.5 text-xs text-ink-muted"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="inline-flex items-center justify-center h-9 w-9 ml-auto rounded-lg border border-rule bg-surface text-ink-muted hover:text-error hover:border-error"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">Robotics Kits &amp; Category Tiles</h2>
          <p className="text-sm text-ink-muted">
            Manage the “Get started with our kits” section on the home page. Upload photos under 5 MB (JPEG, PNG, or WebP).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openNewForm('kit')}
            className="btn-primary min-h-[44px] px-4 text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add kit card</span>
          </button>
          <button
            type="button"
            onClick={() => openNewForm('category')}
            className="btn-secondary min-h-[44px] px-4 text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add category tile</span>
          </button>
        </div>
      </div>

      {feedback && (
        <p
          role="status"
          className={`flex items-center gap-2 rounded-xl border p-4 text-sm font-semibold ${
            feedback.type === 'ok'
              ? 'bg-success-tint border-success/40 text-success-dark'
              : 'bg-error/10 border-error/40 text-error'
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

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-surface border border-primary/40 p-6 shadow-soft space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-ink">
                {editingId
                  ? `Edit ${form.kind === 'kit' ? 'kit card' : 'category tile'}`
                  : `New ${form.kind === 'kit' ? 'kit card' : 'category tile'}`}
              </h3>
              <p className="text-sm text-ink-muted">
                Visible items appear publicly on the home page.
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-rule text-ink-muted hover:text-ink"
              aria-label="Close form"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="kit-kind" className="block text-sm font-semibold text-ink mb-1">
                Item type
              </label>
              <select
                id="kit-kind"
                value={form.kind}
                onChange={(e) => {
                  const nextKind = e.target.value as KitItemKind;
                  setForm((prev) => ({
                    ...prev,
                    kind: nextKind,
                    featured: nextKind === 'kit' ? prev.featured : false,
                  }));
                }}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-base"
              >
                <option value="kit">Kit card (Row 1 — 3 per row)</option>
                <option value="category">Category tile (Row 2 — 4 per row)</option>
              </select>
            </div>

            <div>
              <label htmlFor="kit-title" className="block text-sm font-semibold text-ink mb-1">
                {form.kind === 'kit' ? 'Kit name' : 'Category tile label'}{' '}
                <span className="text-error">*</span>
              </label>
              <input
                id="kit-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder={form.kind === 'kit' ? 'e.g., Starter Robotics Kit' : 'e.g., Modules'}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-base"
              />
            </div>

            {form.kind === 'kit' && (
              <div>
                <label htmlFor="kit-badge" className="block text-sm font-semibold text-ink mb-1">
                  Top-left badge <span className="text-ink-muted font-normal">(optional)</span>
                </label>
                <input
                  id="kit-badge"
                  type="text"
                  maxLength={40}
                  value={form.badge}
                  onChange={(e) => setForm((prev) => ({ ...prev, badge: e.target.value }))}
                  placeholder="e.g., 101+ Projects"
                  className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-base"
                />
              </div>
            )}

            <div>
              <label htmlFor="kit-alt" className="block text-sm font-semibold text-ink mb-1">
                Image alt text <span className="text-ink-muted font-normal">(optional)</span>
              </label>
              <input
                id="kit-alt"
                type="text"
                maxLength={200}
                value={form.imageAlt}
                onChange={(e) => setForm((prev) => ({ ...prev, imageAlt: e.target.value }))}
                placeholder="Describe the photo for accessibility"
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-base"
              />
            </div>

            {form.kind === 'kit' && (
              <div className="sm:col-span-2">
                <label htmlFor="kit-desc" className="block text-sm font-semibold text-ink mb-1">
                  Short description <span className="text-ink-muted font-normal">(optional)</span>
                </label>
                <textarea
                  id="kit-desc"
                  rows={2}
                  maxLength={400}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="One short line about what students can build..."
                  className="w-full p-3 rounded-lg border border-rule bg-background text-ink text-base"
                />
              </div>
            )}
          </div>

          {/* Main photo upload */}
          <div className="rounded-xl bg-background border border-rule p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink">
                  {form.kind === 'kit' ? 'Main kit box photo' : 'Square category photo'}
                </p>
                <p className="text-xs text-ink-muted">JPEG, PNG, or WebP under 5 MB (large images are compressed automatically).</p>
              </div>
              <label className="btn-secondary min-h-[40px] px-3 text-sm cursor-pointer">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{uploadingMain ? 'Uploading...' : form.image ? 'Replace photo' : 'Upload photo'}</span>
                <input
                  ref={mainFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingMain}
                  onChange={(e) => void handleMainPhotoUpload(e.target.files?.[0])}
                  className="sr-only"
                />
              </label>
            </div>
            {form.image && (
              <div className="flex items-center gap-3">
                <img
                  src={form.image}
                  alt={form.imageAlt || form.title || 'Preview'}
                  className="h-20 w-24 rounded-lg object-cover border border-rule"
                />
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, image: '', storagePath: '' }))}
                  className="text-xs font-semibold text-error hover:underline"
                >
                  Remove photo
                </button>
              </div>
            )}
          </div>

          {/* Sample project photos (kits only) */}
          {form.kind === 'kit' && (
            <div className="rounded-xl bg-background border border-rule p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-ink">
                    Sample project photos ({form.sampleImages.length} / 6)
                  </p>
                  <p className="text-xs text-ink-muted">
                    First 3 appear in the strip under the kit box photo.
                  </p>
                </div>
                <label className="btn-secondary min-h-[40px] px-3 text-sm cursor-pointer">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>{uploadingSamples ? 'Uploading...' : 'Add sample photos'}</span>
                  <input
                    ref={sampleFilesRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingSamples || form.sampleImages.length >= 6}
                    onChange={(e) => void handleSamplePhotosUpload(e.target.files)}
                    className="sr-only"
                  />
                </label>
              </div>

              {form.sampleImages.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {form.sampleImages.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative aspect-square rounded-lg overflow-hidden border border-rule">
                      <img src={url} alt={`Sample project ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveSample(idx)}
                        aria-label={`Remove sample photo ${idx + 1}`}
                        className="absolute top-1 right-1 h-6 w-6 rounded bg-white/95 text-ink flex items-center justify-center border border-rule shadow-soft"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-8">
            {form.kind === 'kit' && (
              <div className="space-y-1">
                <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Show as featured kit</span>
                </label>
                <p className="text-xs text-ink-muted pl-6">
                  Only one kit can be featured. Checking this unfeatures any other kit.
                </p>
              </div>
            )}

            <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={form.hidden}
                onChange={(e) => setForm((prev) => ({ ...prev, hidden: e.target.checked }))}
                className="h-4 w-4 accent-primary"
              />
              <span>Hide from public website</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || uploadingMain || uploadingSamples}
              className="btn-primary min-h-[44px]"
            >
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Save item'}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="btn-secondary min-h-[44px]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {renderGroup(
        'Row 1: Robotics Kit Cards',
        'Shown 3 per row on desktop and 1 per row on mobile.',
        kitItems,
        'kit'
      )}

      {renderGroup(
        'Row 2: Category Tiles',
        'Shown 4 per row on desktop and 2 per row on mobile (e.g., Modules, Components, Kits, Building Blocks).',
        categoryItems,
        'category'
      )}
    </div>
  );
}
