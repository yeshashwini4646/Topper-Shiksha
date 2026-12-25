import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteTestimonialAdmin,
  saveTestimonialAdmin,
  toggleTestimonialApprovedAdmin,
  type TestimonialInput,
} from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import type { ManagedTestimonial } from '../../types';

interface AdminTestimonialsProps {
  testimonials: ManagedTestimonial[];
  onChanged: () => Promise<void>;
}

const STUDENT_FEEDBACK_PHOTOS = [
  { label: 'Photo 1', url: '/images/student%20feedback%201.png' },
  { label: 'Photo 2', url: '/images/student%20feedback%202.png' },
  { label: 'Photo 3', url: '/images/student%20feedback%203.png' },
  { label: 'Photo 4', url: '/images/student%20feedback%204.png' },
] as const;

const EMPTY_FORM: TestimonialInput = {
  quote: '',
  author: '',
  role: 'Student',
  course: '',
  city: 'Bangalore',
  type: 'student',
  image: '',
  imageAlt: '',
  rating: undefined,
  approved: false,
};

export function AdminTestimonials({ testimonials, onChanged }: AdminTestimonialsProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TestimonialInput>(EMPTY_FORM);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setFeedback(null);
  };

  const openEdit = (t: ManagedTestimonial) => {
    setEditingId(t.id);
    setForm({
      quote: t.quote,
      author: t.author,
      role: t.role,
      course: t.course,
      city: t.city,
      type: t.type,
      image: t.image || '',
      imageAlt: t.imageAlt || '',
      rating: t.rating,
      approved: t.approved,
    });
    setShowForm(true);
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await saveTestimonialAdmin(form, editingId || undefined);
      setShowForm(false);
      setEditingId(null);
      await onChanged();
      setFeedback({ type: 'ok', text: editingId ? 'Testimonial updated.' : 'Testimonial added.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleApprove = async (t: ManagedTestimonial) => {
    setBusy(true);
    setFeedback(null);
    try {
      await toggleTestimonialApprovedAdmin(t.id, !t.approved);
      await onChanged();
      setFeedback({
        type: 'ok',
        text: !t.approved ? 'Testimonial approved and published.' : 'Testimonial moved to pending.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await deleteTestimonialAdmin(id);
      setConfirmDeleteId(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'Testimonial deleted.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">Manage testimonials</h2>
          <p className="text-sm text-ink-muted">
            Only approved testimonials are publicly readable via Firestore rules.
          </p>
        </div>
        <button type="button" onClick={openNew} className="btn-primary min-h-[44px] shrink-0">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add testimonial</span>
        </button>
      </div>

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

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-tint border border-primary/30 p-6 shadow-soft space-y-4"
        >
          <h3 className="text-xl font-bold text-ink">
            {editingId ? 'Edit testimonial' : 'New testimonial'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-ink mb-1">Quote</label>
              <textarea
                required
                minLength={5}
                maxLength={800}
                rows={3}
                value={form.quote}
                onChange={(e) => setForm((p) => ({ ...p, quote: e.target.value }))}
                className="w-full p-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Author</label>
              <input
                required
                minLength={2}
                value={form.author}
                onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Role</label>
              <input
                required
                minLength={2}
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                placeholder="Parent of Class 6 student"
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Course</label>
              <input
                required
                minLength={2}
                value={form.course}
                onChange={(e) => setForm((p) => ({ ...p, course: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">City</label>
              <input
                required
                minLength={2}
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((p) => ({ ...p, type: e.target.value as 'parent' | 'student' }))
                }
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              >
                <option value="parent">Parent</option>
                <option value="student">Student</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">
                Rating (optional)
              </label>
              <select
                value={form.rating ? String(form.rating) : ''}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    rating: e.target.value ? Number(e.target.value) : undefined,
                  }))
                }
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              >
                <option value="">No rating shown</option>
                <option value="5">5 stars</option>
                <option value="4">4 stars</option>
                <option value="3">3 stars</option>
                <option value="2">2 stars</option>
                <option value="1">1 star</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-ink mb-1">
                Photo URL / path (optional)
              </label>
              <input
                value={form.image}
                onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                placeholder="/images/student%20feedback%201.png or https://..."
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-ink-muted">Quick select:</span>
                {STUDENT_FEEDBACK_PHOTOS.map((photo) => {
                  const selected = form.image === photo.url;
                  return (
                    <button
                      key={photo.url}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, image: photo.url }))}
                      className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                        selected
                          ? 'bg-primary text-white border-primary'
                          : 'bg-surface text-ink border-rule hover:border-primary'
                      }`}
                    >
                      {photo.label}
                    </button>
                  );
                })}
              </div>
              {form.image && (
                <div className="mt-3 w-20 aspect-[4/5] rounded-lg overflow-hidden border border-rule bg-surface">
                  <img
                    src={form.image}
                    alt="Selected review photo preview"
                    className="h-full w-full object-contain"
                  />
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.approved}
                  onChange={(e) => setForm((p) => ({ ...p, approved: e.target.checked }))}
                  className="h-5 w-5 accent-primary"
                />
                <span className="text-sm font-semibold text-ink">
                  Approve for public display
                </span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? 'Saving...' : editingId ? 'Save changes' : 'Add testimonial'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {testimonials.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
          No testimonials yet. Add one above or import starter data from Overview.
        </div>
      ) : (
        <div className="space-y-4">
          {testimonials.map((t) => (
            <article
              key={t.id}
              className="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                        t.approved
                          ? 'bg-success-tint text-success-dark border-success/40'
                          : 'bg-primary-tint text-primary border-primary/40'
                      }`}
                    >
                      {t.approved ? 'Approved' : 'Pending'}
                    </span>
                    <span className="text-xs font-semibold text-ink-muted">
                      {t.type === 'student' ? 'Student' : 'Parent'} · {t.course} · {t.city}
                    </span>
                    {t.rating && (
                      <span
                        className="inline-flex items-center gap-0.5 text-highlight"
                        aria-label={`${t.rating} out of 5 stars`}
                      >
                        {Array.from({ length: t.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        ))}
                      </span>
                    )}
                  </div>
                  <p className="text-base text-ink font-medium leading-relaxed">“{t.quote}”</p>
                  <p className="mt-2 text-sm font-bold text-ink">
                    {t.author}{' '}
                    <span className="font-normal text-ink-muted">({t.role})</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleApprove(t)}
                    className={`min-h-[40px] px-3 rounded-lg border text-sm font-semibold inline-flex items-center gap-1.5 ${
                      t.approved
                        ? 'border-rule bg-background text-ink hover:bg-tint'
                        : 'border-success bg-success text-on-accent hover:bg-success-hover'
                    }`}
                  >
                    {t.approved ? (
                      <>
                        <X className="h-4 w-4" aria-hidden="true" />
                        <span>Unapprove</span>
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Approve</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    className="btn-secondary min-h-[40px] px-3 text-sm"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  {confirmDeleteId === t.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(t.id)}
                        className="min-h-[40px] px-3 rounded-lg bg-error text-white text-sm font-bold"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-sm text-ink-muted"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete testimonial by ${t.author}`}
                      onClick={() => setConfirmDeleteId(t.id)}
                      className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error"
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
