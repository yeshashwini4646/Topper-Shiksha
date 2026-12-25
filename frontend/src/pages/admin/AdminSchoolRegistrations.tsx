import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  deleteSchoolRegistrationAdmin,
  downloadSchoolRegistrationsCsv,
  updateSchoolRegistrationAdmin,
} from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import { buildWhatsAppUrl } from '../../data/siteData';
import type {
  SchoolBoard,
  SchoolRegistrationRecord,
  SchoolRegistrationStatus,
} from '../../types';

const STATUS_OPTIONS: SchoolRegistrationStatus[] = [
  'New',
  'Contacted',
  'Confirmed',
  'Rejected',
];

const BOARD_OPTIONS: SchoolBoard[] = ['CBSE', 'ICSE', 'State', 'Other'];

const STATUS_STYLES: Record<SchoolRegistrationStatus, string> = {
  New: 'bg-primary-tint text-primary border-primary/40',
  Contacted: 'bg-accent-tint text-accent-text border-accent-border',
  Confirmed: 'bg-success-tint text-success-dark border-success/40',
  Rejected: 'bg-error/10 text-error border-error/40',
};

interface AdminSchoolRegistrationsProps {
  records: SchoolRegistrationRecord[];
  onChanged: () => Promise<void>;
}

function formatClassesLabel(classes: number[]): string {
  if (!classes || classes.length === 0) return '—';
  return [...classes]
    .sort((a, b) => a - b)
    .map((c) => `Class ${c}`)
    .join(', ');
}

export function AdminSchoolRegistrations({
  records,
  onChanged,
}: AdminSchoolRegistrationsProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [boardFilter, setBoardFilter] = useState<string>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<SchoolRegistrationStatus>('New');
  const [draftNotes, setDraftNotes] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (boardFilter !== 'All' && item.board !== boardFilter) return false;
      if (!q) return true;
      return (
        item.schoolName.toLowerCase().includes(q) ||
        item.board.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.pincode.includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.contactName.toLowerCase().includes(q) ||
        item.designation.toLowerCase().includes(q) ||
        item.phone.includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.programs.some((p) => p.toLowerCase().includes(q)) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter, boardFilter]);

  const openEditor = (item: SchoolRegistrationRecord) => {
    setEditingId(item.id);
    setExpandedId(item.id);
    setDraftStatus(item.status);
    setDraftNotes(item.notes);
    setFeedback(null);
  };

  const handleSave = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      await updateSchoolRegistrationAdmin(id, {
        status: draftStatus,
        notes: draftNotes,
      });
      setEditingId(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'School registration updated.' });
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
      await deleteSchoolRegistrationAdmin(id);
      setConfirmDeleteId(null);
      if (expandedId === id) setExpandedId(null);
      if (editingId === id) setEditingId(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'School registration deleted.' });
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
            <label htmlFor="admin-school-search" className="sr-only">
              Search school registrations
            </label>
            <input
              id="admin-school-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search school, city, contact, phone, program..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-rule bg-background text-ink text-base"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="admin-school-board" className="sr-only">
              Filter by board
            </label>
            <select
              id="admin-school-board"
              value={boardFilter}
              onChange={(e) => setBoardFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-semibold"
            >
              <option value="All">All boards</option>
              {BOARD_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <label htmlFor="admin-school-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="admin-school-status"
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

            <button
              type="button"
              onClick={() => downloadSchoolRegistrationsCsv(filtered)}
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

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
          No school registrations match the current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const isExpanded = expandedId === item.id;
            const isEditing = editingId === item.id;
            return (
              <article
                key={item.id}
                className="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Building2 className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
                      <h3 className="text-lg font-bold text-ink">{item.schoolName}</h3>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-tint border border-rule text-ink">
                        {item.board}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                          STATUS_STYLES[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                      {item.phoneVerified && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-success-tint border border-success/40 text-success-dark">
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Phone verified</span>
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-ink-muted">
                      <strong className="text-ink">{item.contactName}</strong> ({item.designation}) ·{' '}
                      <a href={`tel:+91${item.phone}`} className="underline tabular-nums">
                        +91 {item.phone}
                      </a>{' '}
                      ·{' '}
                      <a href={`mailto:${item.email}`} className="underline break-all">
                        {item.email}
                      </a>
                    </p>

                    <p className="text-sm text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {item.city} – {item.pincode}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>~{item.studentCount.toLocaleString('en-IN')} students</span>
                      </span>
                      <span>
                        {new Date(item.createdAtMs).toLocaleDateString('en-IN')}
                      </span>
                    </p>

                    <p className="text-sm font-semibold text-primary">
                      Programs: {item.programs.join(', ')}
                    </p>

                    {item.notes && !isEditing && (
                      <p className="text-sm text-ink-muted">
                        <strong className="text-ink">Notes:</strong> {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      className="btn-secondary min-h-[44px] px-3 text-sm"
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{isExpanded ? 'Hide details' : 'Full details'}</span>
                    </button>

                    <a
                      href={buildWhatsAppUrl(
                        `Hello ${item.contactName}, thank you for registering ${item.schoolName} (${item.board}, ${item.city}) to partner with Topper Shiksha.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp min-h-[44px] px-3 text-sm"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingId(null) : openEditor(item))}
                      className="btn-primary min-h-[44px] px-3 text-sm"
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
                        aria-label={`Delete registration for ${item.schoolName}`}
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error transition-colors"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <dl className="mt-4 pt-4 border-t border-rule grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                    <div className="sm:col-span-2">
                      <dt className="font-semibold text-ink-muted">Full address</dt>
                      <dd className="mt-0.5 text-ink">
                        {item.address}, {item.city} – {item.pincode}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted">Submitted on</dt>
                      <dd className="mt-0.5 text-ink">
                        {new Date(item.createdAtMs).toLocaleString('en-IN')}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted">Contact person</dt>
                      <dd className="mt-0.5 text-ink font-semibold">
                        {item.contactName} ({item.designation})
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mobile</span>
                      </dt>
                      <dd className="mt-0.5 text-ink tabular-nums flex flex-wrap items-center gap-2">
                        <a href={`tel:+91${item.phone}`} className="underline">
                          +91 {item.phone}
                        </a>
                        {item.phoneVerified && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md bg-success-tint border border-success/40 text-success-dark">
                            <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Phone verified</span>
                          </span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Email</span>
                      </dt>
                      <dd className="mt-0.5 text-ink break-all">
                        <a href={`mailto:${item.email}`} className="underline">
                          {item.email}
                        </a>
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted">Approx. students</dt>
                      <dd className="mt-0.5 text-ink tabular-nums font-semibold">
                        {item.studentCount.toLocaleString('en-IN')}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-semibold text-ink-muted">Classes selected</dt>
                      <dd className="mt-0.5 text-ink">{formatClassesLabel(item.classes)}</dd>
                    </div>
                    <div className="sm:col-span-3">
                      <dt className="font-semibold text-ink-muted">Programs interested in</dt>
                      <dd className="mt-0.5 text-ink font-semibold">
                        {item.programs.join(', ')}
                      </dd>
                    </div>
                    {item.message && (
                      <div className="sm:col-span-3">
                        <dt className="font-semibold text-ink-muted">School message</dt>
                        <dd className="mt-1 text-ink bg-background border border-rule rounded-lg p-3 whitespace-pre-wrap">
                          {item.message}
                        </dd>
                      </div>
                    )}
                  </dl>
                )}

                {isEditing && (
                  <div className="mt-4 pt-4 border-t border-rule grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`school-status-${item.id}`}
                        className="block text-sm font-semibold text-ink mb-1"
                      >
                        Status
                      </label>
                      <select
                        id={`school-status-${item.id}`}
                        value={draftStatus}
                        onChange={(e) =>
                          setDraftStatus(e.target.value as SchoolRegistrationStatus)
                        }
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
                        htmlFor={`school-notes-${item.id}`}
                        className="block text-sm font-semibold text-ink mb-1"
                      >
                        Follow-up notes
                      </label>
                      <input
                        id={`school-notes-${item.id}`}
                        type="text"
                        maxLength={2000}
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        placeholder="Add callback or proposal notes..."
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
