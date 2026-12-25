import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Database,
  Inbox,
  MessageSquareQuote,
} from 'lucide-react';
import { importStarterCatalogAdmin } from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import type {
  EnquiryRecord,
  ManagedCourse,
  ManagedGalleryItem,
  ManagedTestimonial,
  RegistrationRecord,
} from '../../types';

interface AdminOverviewProps {
  enquiries: EnquiryRecord[];
  registrations: RegistrationRecord[];
  courses: ManagedCourse[];
  gallery: ManagedGalleryItem[];
  testimonials: ManagedTestimonial[];
  onGoToTab: (tab: 'enquiries' | 'registrations' | 'courses' | 'gallery' | 'testimonials') => void;
  onRefreshAll: () => Promise<void>;
}

export function AdminOverview({
  enquiries,
  registrations,
  courses,
  gallery,
  testimonials,
  onGoToTab,
  onRefreshAll,
}: AdminOverviewProps) {
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const newEnquiriesCount = useMemo(
    () => enquiries.filter((e) => e.status === 'New').length,
    [enquiries]
  );

  const visibleCoursesCount = useMemo(
    () => courses.filter((c) => !c.hidden).length,
    [courses]
  );

  const approvedTestimonialsCount = useMemo(
    () => testimonials.filter((t) => t.approved).length,
    [testimonials]
  );

  const popularCourses = useMemo(() => {
    const counts = new Map<string, { title: string; enquiries: number; registrations: number }>();
    for (const e of enquiries) {
      const current = counts.get(e.courseSlug) || {
        title: e.courseTitle || e.courseSlug,
        enquiries: 0,
        registrations: 0,
      };
      current.enquiries += 1;
      counts.set(e.courseSlug, current);
    }
    for (const r of registrations) {
      const current = counts.get(r.courseSlug) || {
        title: r.courseTitle || r.courseSlug,
        enquiries: 0,
        registrations: 0,
      };
      current.registrations += 1;
      counts.set(r.courseSlug, current);
    }
    return Array.from(counts.entries())
      .map(([slug, data]) => ({
        slug,
        ...data,
        total: data.enquiries + data.registrations,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [enquiries, registrations]);

  const maxTotal = popularCourses[0]?.total || 1;
  const recentEnquiries = enquiries.slice(0, 5);

  const needsCourses = courses.length === 0;
  const needsGallery = gallery.length === 0;
  const needsTestimonials = testimonials.length === 0;
  const showStarterImport = needsCourses || needsGallery || needsTestimonials;

  const handleImportStarter = async () => {
    setImporting(true);
    setImportError(null);
    setImportMessage(null);
    try {
      const count = await importStarterCatalogAdmin({
        includeCourses: needsCourses,
        includeGallery: needsGallery,
        includeTestimonials: needsTestimonials,
      });
      await onRefreshAll();
      setImportMessage(`Imported ${count} starter records into Firestore.`);
    } catch (err) {
      setImportError(formatReadableError(err));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onGoToTab('enquiries')}
          className="text-left rounded-2xl bg-surface border border-rule p-6 shadow-soft hover:shadow-soft-hover transition-shadow"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink-muted">New enquiries</p>
            <Inbox className="h-5 w-5 text-accent-text" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[var(--font-heading)] text-4xl font-bold text-ink tabular-nums">
            {newEnquiriesCount}
          </p>
          <p className="mt-1 text-sm text-ink-muted tabular-nums">
            {enquiries.length} total received
          </p>
        </button>

        <button
          type="button"
          onClick={() => onGoToTab('registrations')}
          className="text-left rounded-2xl bg-surface border border-rule p-6 shadow-soft hover:shadow-soft-hover transition-shadow"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink-muted">Registrations</p>
            <ClipboardCheck className="h-5 w-5 text-success-dark" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[var(--font-heading)] text-4xl font-bold text-ink tabular-nums">
            {registrations.length}
          </p>
          <p className="mt-1 text-sm text-ink-muted tabular-nums">
            {registrations.filter((r) => r.feeStatus === 'Paid').length} fee paid
          </p>
        </button>

        <button
          type="button"
          onClick={() => onGoToTab('courses')}
          className="text-left rounded-2xl bg-surface border border-rule p-6 shadow-soft hover:shadow-soft-hover transition-shadow"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink-muted">Visible courses</p>
            <BookOpen className="h-5 w-5 text-accent-text" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[var(--font-heading)] text-4xl font-bold text-ink tabular-nums">
            {visibleCoursesCount}
          </p>
          <p className="mt-1 text-sm text-ink-muted tabular-nums">
            {courses.length} total in catalog
          </p>
        </button>

        <button
          type="button"
          onClick={() => onGoToTab('testimonials')}
          className="text-left rounded-2xl bg-surface border border-rule p-6 shadow-soft hover:shadow-soft-hover transition-shadow"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink-muted">Approved reviews</p>
            <MessageSquareQuote className="h-5 w-5 text-accent-text" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[var(--font-heading)] text-4xl font-bold text-ink tabular-nums">
            {approvedTestimonialsCount}
          </p>
          <p className="mt-1 text-sm text-ink-muted tabular-nums">
            {testimonials.length} total saved
          </p>
        </button>
      </div>

      {/* One-time starter data import (explicit admin action only) */}
      {showStarterImport && (
        <div className="rounded-2xl bg-tint border border-rule p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <Database className="h-6 w-6 text-accent-text shrink-0 mt-1" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-ink">
                Initialise empty public collections
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Missing in Firestore:{' '}
                {[
                  needsCourses && '6 default courses',
                  needsGallery && '16 site images',
                  needsTestimonials && '4 starter testimonials',
                ]
                  .filter(Boolean)
                  .join(', ')}
                . Import them once so public pages immediately display content.
              </p>
              {importMessage && (
                <p className="mt-2 text-sm font-semibold text-success-dark">{importMessage}</p>
              )}
              {importError && (
                <p className="mt-2 text-sm font-semibold text-error">{importError}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={handleImportStarter}
            className="btn-primary shrink-0"
          >
            {importing ? 'Importing...' : 'Import starter data'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Popular courses */}
        <div className="lg:col-span-6 rounded-2xl bg-surface border border-rule p-6 shadow-soft">
          <h2 className="text-xl font-bold text-ink">Popular courses</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Combined enquiries and registrations by course.
          </p>

          {popularCourses.length === 0 ? (
            <p className="mt-6 text-base text-ink-muted">
              No enquiries or registrations recorded yet.
            </p>
          ) : (
            <ul className="mt-6 space-y-4">
              {popularCourses.map((item) => {
                const widthPct = Math.max(8, Math.round((item.total / maxTotal) * 100));
                return (
                  <li key={item.slug}>
                    <div className="flex items-center justify-between gap-2 text-sm mb-1.5">
                      <span className="font-bold text-ink truncate">{item.title}</span>
                      <span className="text-ink-muted tabular-nums shrink-0">
                        {item.enquiries} enq · {item.registrations} reg
                      </span>
                    </div>
                    <div className="h-3 rounded-lg bg-tint overflow-hidden">
                      <div
                        className="h-full rounded-lg bg-primary transition-all duration-200"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Recent enquiries */}
        <div className="lg:col-span-6 rounded-2xl bg-surface border border-rule p-6 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-ink">Recent enquiries</h2>
            <button
              type="button"
              onClick={() => onGoToTab('enquiries')}
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline min-h-[32px]"
            >
              <span>View all</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {recentEnquiries.length === 0 ? (
            <p className="mt-6 text-base text-ink-muted">
              Submitted parent enquiries will appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-rule">
              {recentEnquiries.map((item) => (
                <li key={item.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-base font-bold text-ink truncate">
                      {item.childName} (Class {item.childClass})
                    </p>
                    <p className="text-sm text-ink-muted truncate">
                      {item.courseTitle} · Parent: {item.parentName}
                    </p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-tint text-ink shrink-0">
                    {item.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
