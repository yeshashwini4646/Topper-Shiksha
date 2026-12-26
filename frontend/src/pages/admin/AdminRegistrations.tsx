import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  createRegistrationAdmin,
  deleteRegistrationAdmin,
  updateRegistrationAdmin,
} from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import type { FeeStatus, ManagedCourse, RegistrationRecord } from '../../types';

const FEE_BADGES: Record<FeeStatus, string> = {
  Pending: 'bg-primary-tint text-primary border-primary/40',
  Partial: 'bg-accent-tint text-accent-text border-accent-border',
  Paid: 'bg-success-tint text-success-dark border-success/40',
};

interface AdminRegistrationsProps {
  registrations: RegistrationRecord[];
  courses: ManagedCourse[];
  onChanged: () => Promise<void>;
}

const EMPTY_FORM = {
  childName: '',
  childClass: '6',
  parentName: '',
  phone: '',
  email: '',
  courseSlug: '',
  batch: '',
  feeAmount: '0',
  feeStatus: 'Pending' as FeeStatus,
  notes: '',
};

export function AdminRegistrations({
  registrations,
  courses,
  onChanged,
}: AdminRegistrationsProps) {
  const [search, setSearch] = useState('');
  const [feeFilter, setFeeFilter] = useState<string>('All');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registrations.filter((r) => {
      if (feeFilter !== 'All' && r.feeStatus !== feeFilter) return false;
      if (!q) return true;
      return (
        r.childName.toLowerCase().includes(q) ||
        r.parentName.toLowerCase().includes(q) ||
        r.phone.includes(q) ||
        r.courseTitle.toLowerCase().includes(q) ||
        r.batch.toLowerCase().includes(q)
      );
    });
  }, [registrations, search, feeFilter]);

  const openNew = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      courseSlug: courses[0]?.slug || 'robotics',
    });
    setShowForm(true);
    setFeedback(null);
  };

  const openEdit = (r: RegistrationRecord) => {
    setEditingId(r.id);
    setForm({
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
    });
    setShowForm(true);
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = form.phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setFeedback({ type: 'err', text: 'Enter a valid 10-digit Indian mobile number.' });
      return;
    }

    const matchedCourse = courses.find((c) => c.slug === form.courseSlug);
    const courseTitle =
      matchedCourse?.title ||
      (form.courseSlug === 'summer-camp' ? 'Summer Camp' : form.courseSlug);

    setBusy(true);
    setFeedback(null);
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
        setFeedback({ type: 'ok', text: 'Registration updated.' });
      } else {
        await createRegistrationAdmin(payload);
        setFeedback({ type: 'ok', text: 'Registration added.' });
      }
      setShowForm(false);
      setEditingId(null);
      await onChanged();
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
      await deleteRegistrationAdmin(id);
      setConfirmDeleteId(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'Registration deleted.' });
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
      <div className="rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search registrations"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, parent, course, batch..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-rule bg-background text-ink text-base"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by fee status"
              value={feeFilter}
              onChange={(e) => setFeeFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-semibold"
            >
              <option value="All">All fee statuses</option>
              <option value="Pending">Pending</option>
              <option value="Partial">Partial</option>
              <option value="Paid">Paid</option>
            </select>

            <button type="button" onClick={openNew} className="btn-primary min-h-[44px] text-sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add registration</span>
            </button>
          </div>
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
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-tint border border-primary/30 p-6 shadow-soft space-y-4"
        >
          <h3 className="text-xl font-bold text-ink">
            {editingId ? 'Edit registration' : 'New registration'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Child’s name</label>
              <input
                required
                minLength={2}
                value={form.childName}
                onChange={(e) => setForm((p) => ({ ...p, childName: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Class</label>
              <input
                required
                value={form.childClass}
                onChange={(e) => setForm((p) => ({ ...p, childClass: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Course</label>
              <select
                required
                value={form.courseSlug}
                onChange={(e) => setForm((p) => ({ ...p, courseSlug: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base"
              >
                {courses.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.title}
                  </option>
                ))}
                <option value="summer-camp">Summer Camp</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Parent name</label>
              <input
                required
                minLength={2}
                value={form.parentName}
                onChange={(e) => setForm((p) => ({ ...p, parentName: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Mobile (10-digit)</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Email (optional)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Batch</label>
              <input
                required
                value={form.batch}
                onChange={(e) => setForm((p) => ({ ...p, batch: e.target.value }))}
                placeholder="e.g., Sat–Sun 10:00 AM"
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Fee amount (INR)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.feeAmount}
                onChange={(e) => setForm((p) => ({ ...p, feeAmount: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Fee status</label>
              <select
                value={form.feeStatus}
                onChange={(e) => setForm((p) => ({ ...p, feeStatus: e.target.value as FeeStatus }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base"
              >
                <option value="Pending">Pending</option>
                <option value="Partial">Partial</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-sm font-semibold text-ink mb-1">Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                className="w-full p-3 rounded-lg border border-rule bg-surface text-ink text-base"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? 'Saving...' : editingId ? 'Save changes' : 'Save registration'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
          No registrations yet. Convert an enquiry or add one manually.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-ink">
                    {item.childName} (Class {item.childClass})
                  </h3>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                      FEE_BADGES[item.feeStatus]
                    }`}
                  >
                    Fee: {item.feeStatus}
                  </span>
                </div>
                <p className="text-base font-semibold text-primary">
                  {item.courseTitle} · {item.batch}
                </p>
                <p className="text-sm text-ink-muted tabular-nums">
                  Fee: ₹{item.feeAmount.toLocaleString('en-IN')} · Parent: {item.parentName} (+91{' '}
                  {item.phone})
                </p>
                {item.notes && <p className="text-sm text-ink-muted">Notes: {item.notes}</p>}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="btn-secondary min-h-[44px] px-3 text-sm"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(item.id)}
                      className="min-h-[44px] px-3 rounded-lg bg-error text-white text-sm font-bold"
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
                    aria-label={`Delete registration for ${item.childName}`}
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
