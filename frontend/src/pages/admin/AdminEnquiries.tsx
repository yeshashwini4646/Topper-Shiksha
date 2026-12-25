import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Box,
  CalendarCheck,
  CheckCircle2,
  Download,
  MessageCircle,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  convertEnquiryToRegistration,
  deleteEnquiryAdmin,
  downloadEnquiriesCsv,
  updateEnquiryAdmin,
} from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import { buildWhatsAppUrl } from '../../data/siteData';
import type { EnquiryRecord, EnquiryStatus, FeeStatus } from '../../types';

const STATUS_OPTIONS: EnquiryStatus[] = ['New', 'Contacted', 'Enrolled', 'Closed'];

const STATUS_STYLES: Record<EnquiryStatus, string> = {
  New: 'bg-primary-tint text-primary border-primary/40',
  Contacted: 'bg-accent-tint text-accent-text border-accent-border',
  Enrolled: 'bg-success-tint text-success-dark border-success/40',
  Closed: 'bg-background text-ink-muted border-rule',
};

interface AdminEnquiriesProps {
  enquiries: EnquiryRecord[];
  onChanged: () => Promise<void>;
}

export function AdminEnquiries({ enquiries, onChanged }: AdminEnquiriesProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [courseFilter, setCourseFilter] = useState<string>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<EnquiryStatus>('New');
  const [draftNotes, setDraftNotes] = useState('');
  const [convertingEnquiry, setConvertingEnquiry] = useState<EnquiryRecord | null>(null);
  const [convertBatch, setConvertBatch] = useState('');
  const [convertFeeAmount, setConvertFeeAmount] = useState('0');
  const [convertFeeStatus, setConvertFeeStatus] = useState<FeeStatus>('Pending');
  const [convertNotes, setConvertNotes] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const courseOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of enquiries) {
      map.set(e.courseSlug, e.courseTitle);
    }
    return Array.from(map.entries());
  }, [enquiries]);

  const demoCount = useMemo(
    () =>
      enquiries.filter(
        (item) => item.enquiryType === 'Demo' || item.enquiryType === 'Free trial'
      ).length,
    [enquiries]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      const normalizedType =
        item.enquiryType === 'Demo' || item.enquiryType === 'Free trial' ? 'Demo' : 'General';
      if (typeFilter !== 'All' && normalizedType !== typeFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (courseFilter !== 'All' && item.courseSlug !== courseFilter) return false;
      if (!q) return true;
      return (
        item.childName.toLowerCase().includes(q) ||
        item.parentName.toLowerCase().includes(q) ||
        item.phone.includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.courseTitle.toLowerCase().includes(q) ||
        (item.kitName || '').toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q) ||
        normalizedType.toLowerCase().includes(q)
      );
    });
  }, [enquiries, search, typeFilter, statusFilter, courseFilter]);

  const openEditor = (item: EnquiryRecord) => {
    setEditingId(item.id);
    setDraftStatus(item.status);
    setDraftNotes(item.notes);
    setFeedback(null);
  };

  const handleSave = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      await updateEnquiryAdmin(id, { status: draftStatus, notes: draftNotes });
      setEditingId(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'Enquiry updated.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      await deleteEnquiryAdmin(id);
      setConfirmDeleteId(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'Enquiry deleted.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatReadableError(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  const openConvert = (item: EnquiryRecord) => {
    setConvertingEnquiry(item);
    setConvertBatch(item.preferredBatchTime || 'Weekday evenings');
    setConvertFeeAmount('0');
    setConvertFeeStatus('Pending');
    setConvertNotes(item.notes || '');
    setFeedback(null);
  };

  const handleConvertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertingEnquiry) return;
    setBusyId(convertingEnquiry.id);
    setFeedback(null);
    try {
      await convertEnquiryToRegistration(convertingEnquiry, {
        batch: convertBatch.trim() || convertingEnquiry.preferredBatchTime,
        feeAmount: Number(convertFeeAmount) || 0,
        feeStatus: convertFeeStatus,
        notes: convertNotes,
      });
      setConvertingEnquiry(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'Converted to registration and marked Enrolled.' });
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
      <div className="rounded-2xl bg-surface border border-rule p-4 sm:p-6 shadow-soft space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="admin-enq-search" className="sr-only">
              Search enquiries
            </label>
            <input
              id="admin-enq-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search child, parent, phone, course..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-rule bg-background text-ink text-base"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="admin-enq-type" className="sr-only">
              Filter by enquiry type
            </label>
            <select
              id="admin-enq-type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-semibold"
            >
              <option value="All">All types</option>
              <option value="Demo">Demo ({demoCount})</option>
              <option value="General">General</option>
            </select>

            <label htmlFor="admin-enq-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="admin-enq-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-semibold"
            >
              <option value="All">All statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <label htmlFor="admin-enq-course" className="sr-only">
              Filter by course
            </label>
            <select
              id="admin-enq-course"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-semibold"
            >
              <option value="All">All courses</option>
              {courseOptions.map(([slug, title]) => (
                <option key={slug} value={slug}>
                  {title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => downloadEnquiriesCsv(filtered)}
              disabled={filtered.length === 0}
              className="btn-secondary min-h-[44px] px-4 text-sm disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export CSV ({filtered.length})</span>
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

      {/* Convert to registration panel */}
      {convertingEnquiry && (
        <form
          onSubmit={handleConvertSubmit}
          className="rounded-2xl bg-tint border border-primary/30 p-6 shadow-soft space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-ink">
                Convert to registration: {convertingEnquiry.childName}
              </h3>
              <p className="text-sm text-ink-muted">
                {convertingEnquiry.courseTitle} · Parent: {convertingEnquiry.parentName} (+91{' '}
                {convertingEnquiry.phone})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConvertingEnquiry(null)}
              className="text-sm font-semibold text-ink-muted hover:text-ink underline min-h-[36px]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="conv-batch" className="block text-sm font-semibold text-ink mb-1">
                Batch schedule
              </label>
              <input
                id="conv-batch"
                type="text"
                required
                value={convertBatch}
                onChange={(e) => setConvertBatch(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base"
              />
            </div>
            <div>
              <label htmlFor="conv-fee" className="block text-sm font-semibold text-ink mb-1">
                Fee amount (INR)
              </label>
              <input
                id="conv-fee"
                type="number"
                min="0"
                step="1"
                value={convertFeeAmount}
                onChange={(e) => setConvertFeeAmount(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="conv-status" className="block text-sm font-semibold text-ink mb-1">
                Fee status
              </label>
              <select
                id="conv-status"
                value={convertFeeStatus}
                onChange={(e) => setConvertFeeStatus(e.target.value as FeeStatus)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-surface text-ink text-base"
              >
                <option value="Pending">Pending</option>
                <option value="Partial">Partial</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="conv-notes" className="block text-sm font-semibold text-ink mb-1">
              Registration notes
            </label>
            <textarea
              id="conv-notes"
              rows={2}
              value={convertNotes}
              onChange={(e) => setConvertNotes(e.target.value)}
              className="w-full p-3 rounded-lg border border-rule bg-surface text-ink text-base"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busyId === convertingEnquiry.id}
              className="btn-primary"
            >
              {busyId === convertingEnquiry.id ? 'Converting...' : 'Confirm registration'}
            </button>
            <button
              type="button"
              onClick={() => setConvertingEnquiry(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
          No enquiries match the current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <article
                key={item.id}
                className="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-ink">
                        {item.childName} (Class {item.childClass})
                      </h3>
                      {(item.enquiryType === 'Demo' || item.enquiryType === 'Free trial') && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-accent-tint border border-accent-border text-accent-text">
                          <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Demo</span>
                        </span>
                      )}
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                          STATUS_STYLES[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                      {item.kitName && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-primary-tint border border-primary/40 text-primary">
                          <Box className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Kit: {item.kitName}</span>
                        </span>
                      )}
                      {item.phoneVerified && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-success-tint border border-success/40 text-success-dark">
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Phone verified</span>
                        </span>
                      )}
                      {item.registrationId && (
                        <span className="text-xs font-semibold text-success-dark">
                          Registered
                        </span>
                      )}
                    </div>
                    <p className="text-base font-semibold text-primary">
                      {item.courseTitle}
                    </p>
                    <p className="text-sm text-ink-muted">
                      Parent: <strong className="text-ink">{item.parentName}</strong> ·{' '}
                      <a href={`tel:+91${item.phone}`} className="underline tabular-nums">
                        +91 {item.phone}
                      </a>
                      {item.email && <> · {item.email}</>}
                    </p>
                    <p className="text-sm text-ink-muted">
                      Preferred batch: {item.preferredBatchTime} ·{' '}
                      {new Date(item.createdAtMs).toLocaleDateString('en-IN')}
                    </p>
                    {item.message && (
                      <p className="mt-2 text-sm text-ink bg-background border border-rule rounded-lg p-3">
                        {item.message}
                      </p>
                    )}
                    {item.notes && !isEditing && (
                      <p className="mt-2 text-sm text-ink-muted">
                        <strong className="text-ink">Notes:</strong> {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={buildWhatsAppUrl(
                        `Hello ${item.parentName}, thank you for enquiring about ${
                          item.kitName && item.courseTitle !== item.kitName
                            ? `${item.courseTitle} (${item.kitName})`
                            : item.courseTitle
                        } for ${item.childName} (Class ${item.childClass}) at Topper Shiksha.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp min-h-[44px] px-3 text-sm"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>

                    {!item.registrationId && (
                      <button
                        type="button"
                        onClick={() => openConvert(item)}
                        className="btn-primary min-h-[44px] px-3 text-sm"
                      >
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                        <span>Convert</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingId(null) : openEditor(item))}
                      className="btn-secondary min-h-[44px] px-3 text-sm"
                    >
                      {isEditing ? 'Close' : 'Edit status / notes'}
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleDelete(item.id)}
                          className="min-h-[44px] px-3 rounded-lg bg-error text-white text-sm font-bold"
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[44px] px-2 text-sm text-ink-muted"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete enquiry for ${item.childName}`}
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error transition-colors"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-4 pt-4 border-t border-rule grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`status-${item.id}`}
                        className="block text-sm font-semibold text-ink mb-1"
                      >
                        Status
                      </label>
                      <select
                        id={`status-${item.id}`}
                        value={draftStatus}
                        onChange={(e) => setDraftStatus(e.target.value as EnquiryStatus)}
                        className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-base"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-6">
                      <label
                        htmlFor={`notes-${item.id}`}
                        className="block text-sm font-semibold text-ink mb-1"
                      >
                        Follow-up notes
                      </label>
                      <input
                        id={`notes-${item.id}`}
                        type="text"
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        placeholder="Add callback notes..."
                        className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-base"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleSave(item.id)}
                        className="w-full btn-primary min-h-[44px]"
                      >
                        {busyId === item.id ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
