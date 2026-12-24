import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Trash2,
} from 'lucide-react';
import {
  deleteTrainerRegistrationAdmin,
  downloadTrainerRegistrationsCsv,
  updateTrainerRegistrationAdmin,
} from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import { buildWhatsAppUrl } from '../../data/siteData';
import type {
  TrainerAvailability,
  TrainerRegistrationRecord,
  TrainerRegistrationStatus,
} from '../../types';

const STATUS_OPTIONS: TrainerRegistrationStatus[] = [
  'New',
  'Contacted',
  'Selected',
  'Rejected',
];

const AVAILABILITY_OPTIONS: TrainerAvailability[] = [
  'Weekdays',
  'Weekends',
  'Both Weekdays & Weekends',
  'Full-time',
  'Part-time / Hourly',
];

const STATUS_STYLES: Record<TrainerRegistrationStatus, string> = {
  New: 'bg-primary-tint text-primary border-primary/40',
  Contacted: 'bg-accent-tint text-accent-text border-accent-border',
  Selected: 'bg-success-tint text-success-dark border-success/40',
  Rejected: 'bg-error/10 text-error border-error/40',
};

function isSafeExternalUrl(url: string): boolean {
  return /^https:\/\//i.test(url.trim());
}

interface AdminTrainerRegistrationsProps {
  records: TrainerRegistrationRecord[];
  onChanged: () => Promise<void>;
}

export function AdminTrainerRegistrations({
  records,
  onChanged,
}: AdminTrainerRegistrationsProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<string>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<TrainerRegistrationStatus>('New');
  const [draftNotes, setDraftNotes] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (availabilityFilter !== 'All' && item.availability !== availabilityFilter) return false;
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.qualification.toLowerCase().includes(q) ||
        item.phone.includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.availability.toLowerCase().includes(q) ||
        item.subjects.some((s) => s.toLowerCase().includes(q)) ||
        item.gradesPreferred.some((g) => g.toLowerCase().includes(q)) ||
        item.message.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter, availabilityFilter]);

  const openEditor = (item: TrainerRegistrationRecord) => {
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
      await updateTrainerRegistrationAdmin(id, {
        status: draftStatus,
        notes: draftNotes,
      });
      setEditingId(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'Trainer registration updated.' });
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
      await deleteTrainerRegistrationAdmin(id);
      setConfirmDeleteId(null);
      if (expandedId === id) setExpandedId(null);
      if (editingId === id) setEditingId(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'Trainer registration deleted.' });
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
            <label htmlFor="admin-trainer-search" className="sr-only">
              Search trainer registrations
            </label>
            <input
              id="admin-trainer-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, city, subject, phone, email..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-rule bg-background text-ink text-base"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="admin-trainer-availability" className="sr-only">
              Filter by availability
            </label>
            <select
              id="admin-trainer-availability"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink text-sm font-semibold"
            >
              <option value="All">All availability</option>
              {AVAILABILITY_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <label htmlFor="admin-trainer-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="admin-trainer-status"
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
              onClick={() => downloadTrainerRegistrationsCsv(filtered)}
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
          No trainer registrations match the current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const isExpanded = expandedId === item.id;
            const isEditing = editingId === item.id;
            const safeResume = isSafeExternalUrl(item.resumeUrl) ? item.resumeUrl.trim() : '';

            return (
              <article
                key={item.id}
                className="rounded-2xl bg-surface border border-rule p-5 sm:p-6 shadow-soft"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <GraduationCap className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
                      <h3 className="text-lg font-bold text-ink">{item.fullName}</h3>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-tint border border-rule text-ink">
                        {item.availability}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                          STATUS_STYLES[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <p className="text-sm text-ink-muted">
                      <strong className="text-ink">{item.qualification}</strong> ·{' '}
                      <span className="tabular-nums">
                        {item.experienceYears} {item.experienceYears === 1 ? 'yr' : 'yrs'} exp
                      </span>{' '}
                      ·{' '}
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
                        <span>{item.city}</span>
                      </span>
                      <span>Grades: {item.gradesPreferred.join(', ')}</span>
                      <span>{new Date(item.createdAtMs).toLocaleDateString('en-IN')}</span>
                    </p>

                    <p className="text-sm font-semibold text-primary">
                      Subjects: {item.subjects.join(', ')}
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
                        `Hello ${item.fullName}, thank you for applying as a trainer with Topper Shiksha (${item.city}).`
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
                        aria-label={`Delete trainer registration for ${item.fullName}`}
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
                    <div>
                      <dt className="font-semibold text-ink-muted">Submitted on</dt>
                      <dd className="mt-0.5 text-ink">
                        {new Date(item.createdAtMs).toLocaleString('en-IN')}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mobile</span>
                      </dt>
                      <dd className="mt-0.5 text-ink tabular-nums">
                        <a href={`tel:+91${item.phone}`} className="underline">
                          +91 {item.phone}
                        </a>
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
                      <dt className="font-semibold text-ink-muted">Qualification</dt>
                      <dd className="mt-0.5 text-ink font-semibold">{item.qualification}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted">Experience</dt>
                      <dd className="mt-0.5 text-ink tabular-nums font-semibold">
                        {item.experienceYears} {item.experienceYears === 1 ? 'year' : 'years'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted">Availability</dt>
                      <dd className="mt-0.5 text-ink font-semibold">{item.availability}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted">City</dt>
                      <dd className="mt-0.5 text-ink">{item.city}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-semibold text-ink-muted">Preferred grades</dt>
                      <dd className="mt-0.5 text-ink">{item.gradesPreferred.join(', ')}</dd>
                    </div>
                    <div className="sm:col-span-3">
                      <dt className="font-semibold text-ink-muted">Subjects</dt>
                      <dd className="mt-0.5 text-ink font-semibold">{item.subjects.join(', ')}</dd>
                    </div>
                    {safeResume && (
                      <div className="sm:col-span-3">
                        <dt className="font-semibold text-ink-muted">Resume link</dt>
                        <dd className="mt-0.5">
                          <a
                            href={safeResume}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-primary font-semibold underline break-all"
                          >
                            <span>{safeResume}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        </dd>
                      </div>
                    )}
                    {item.message && (
                      <div className="sm:col-span-3">
                        <dt className="font-semibold text-ink-muted">Applicant message</dt>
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
                        htmlFor={`trainer-status-${item.id}`}
                        className="block text-sm font-semibold text-ink mb-1"
                      >
                        Status
                      </label>
                      <select
                        id={`trainer-status-${item.id}`}
                        value={draftStatus}
                        onChange={(e) =>
                          setDraftStatus(e.target.value as TrainerRegistrationStatus)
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
                        htmlFor={`trainer-notes-${item.id}`}
                        className="block text-sm font-semibold text-ink mb-1"
                      >
                        Follow-up notes
                      </label>
                      <input
                        id={`trainer-notes-${item.id}`}
                        type="text"
                        maxLength={2000}
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        placeholder="Add interview or follow-up notes..."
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
