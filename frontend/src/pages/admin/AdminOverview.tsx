import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  Building2,
  Clapperboard,
  ClipboardCheck,
  Clock,
  Database,
  GraduationCap,
  Images,
  Inbox,
  Mail,
  MessageSquareQuote,
  Phone,
  Video,
} from 'lucide-react';
import { importStarterCatalogAdmin } from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import type {
  EnquiryRecord,
  ManagedCourse,
  ManagedGalleryItem,
  ManagedKitItem,
  ManagedReviewVideo,
  ManagedTestimonial,
  ManagedVideo,
  RegistrationRecord,
  SchoolRegistrationRecord,
  TrainerRegistrationRecord,
} from '../../types';

export type AdminOverviewTab =
  | 'overview'
  | 'enquiries'
  | 'registrations'
  | 'schoolRegistrations'
  | 'trainerRegistrations'
  | 'courses'
  | 'kits'
  | 'gallery'
  | 'videos'
  | 'testimonials'
  | 'reviewVideos';

interface AdminOverviewProps {
  userEmail?: string;
  enquiries: EnquiryRecord[];
  registrations: RegistrationRecord[];
  schoolRegistrations: SchoolRegistrationRecord[];
  trainerRegistrations: TrainerRegistrationRecord[];
  courses: ManagedCourse[];
  kits: ManagedKitItem[];
  gallery: ManagedGalleryItem[];
  videos: ManagedVideo[];
  testimonials: ManagedTestimonial[];
  reviewVideos: ManagedReviewVideo[];
  onGoToTab: (tab: AdminOverviewTab) => void;
  onRefreshAll: () => Promise<void>;
}

interface RingMetric {
  id: string;
  label: string;
  percent: number;
  detail: string;
  tab: AdminOverviewTab;
}

interface ActivityEntry {
  id: string;
  kind: 'enquiries' | 'registrations' | 'schoolRegistrations' | 'trainerRegistrations';
  title: string;
  subtitle: string;
  status: string;
  createdAtMs: number;
}

type ActivityFilter = 'all' | 'enquiries' | 'registrations' | 'schoolRegistrations' | 'trainerRegistrations';

function formatShortTime(ms: number): string {
  if (!ms || !Number.isFinite(ms)) return '—';
  const date = new Date(ms);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatShortDate(ms: number): string {
  if (!ms || !Number.isFinite(ms)) return 'Recent';
  const date = new Date(ms);
  return date.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

function getInitials(name: string): string {
  const parts = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function abbreviateCourseTitle(title: string): string {
  const clean = (title || 'Course').trim();
  if (clean.length <= 13) return clean;
  const words = clean.split(/\s+/);
  if (words.length >= 2) {
    return words.slice(0, 2).join(' ').slice(0, 14);
  }
  return clean.slice(0, 12);
}

function ProgressRing({ metric, onClick }: { metric: RingMetric; onClick: () => void }) {
  const size = 68;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, metric.percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center text-center p-2 rounded-2xl hover:bg-[#F3F6FC] transition-colors cursor-pointer focus-visible:outline-[#4658A8]"
    >
      <div className="relative h-[68px] w-[68px] flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E7ECF7"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#5A72E4"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-300 group-hover:stroke-[#3F51A1]"
          />
        </svg>
        <span className="absolute text-sm font-bold text-[#24305E] tabular-nums">
          {clamped}%
        </span>
      </div>
      <p className="mt-2 text-xs font-semibold text-[#2E3A59] leading-tight line-clamp-1">
        {metric.label}
      </p>
      <p className="mt-0.5 text-[11px] text-[#667594] tabular-nums">{metric.detail}</p>
    </button>
  );
}

const AVATAR_TONES = [
  'bg-[#E6ECFF] text-[#3B4FA0]',
  'bg-[#E4F7F4] text-[#0E7C72]',
  'bg-[#FFF3DC] text-[#8A5A00]',
  'bg-[#F1EAFE] text-[#5B3E9E]',
  'bg-[#FFEBF0] text-[#9E2F50]',
];

export function AdminOverview({
  userEmail,
  enquiries,
  registrations,
  schoolRegistrations,
  trainerRegistrations,
  courses,
  kits,
  gallery,
  videos,
  testimonials,
  reviewVideos,
  onGoToTab,
  onRefreshAll,
}: AdminOverviewProps) {
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');

  const newEnquiriesCount = useMemo(
    () => enquiries.filter((e) => e.status === 'New').length,
    [enquiries]
  );

  const newSchoolsCount = useMemo(
    () => schoolRegistrations.filter((s) => s.status === 'New').length,
    [schoolRegistrations]
  );

  const newTrainersCount = useMemo(
    () => trainerRegistrations.filter((t) => t.status === 'New').length,
    [trainerRegistrations]
  );

  const visibleCoursesCount = useMemo(
    () => courses.filter((c) => !c.hidden).length,
    [courses]
  );

  const paidRegistrationsCount = useMemo(
    () => registrations.filter((r) => r.feeStatus === 'Paid').length,
    [registrations]
  );

  const approvedTestimonialsCount = useMemo(
    () => testimonials.filter((t) => t.approved).length,
    [testimonials]
  );

  const reviewedEnquiriesCount = enquiries.length - newEnquiriesCount;
  const reviewedSchoolsCount = schoolRegistrations.length - newSchoolsCount;
  const reviewedTrainersCount = trainerRegistrations.length - newTrainersCount;

  const totalPendingTasks = newEnquiriesCount + newSchoolsCount + newTrainersCount;
  const totalInteractions = enquiries.length + registrations.length;

  const popularCourses = useMemo(() => {
    const counts = new Map<string, { title: string; enquiries: number; registrations: number }>();
    for (const e of enquiries) {
      const key = e.courseSlug || e.courseTitle || 'general';
      const current = counts.get(key) || {
        title: e.courseTitle || e.courseSlug || 'General',
        enquiries: 0,
        registrations: 0,
      };
      current.enquiries += 1;
      counts.set(key, current);
    }
    for (const r of registrations) {
      const key = r.courseSlug || r.courseTitle || 'general';
      const current = counts.get(key) || {
        title: r.courseTitle || r.courseSlug || 'General',
        enquiries: 0,
        registrations: 0,
      };
      current.registrations += 1;
      counts.set(key, current);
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
  const recentEnquiries = enquiries.slice(0, 4);

  const ringMetrics = useMemo<RingMetric[]>(() => {
    const pct = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);
    return [
      {
        id: 'enquiries',
        label: 'Enquiries',
        percent: pct(reviewedEnquiriesCount, enquiries.length),
        detail: `${reviewedEnquiriesCount}/${enquiries.length} reviewed`,
        tab: 'enquiries',
      },
      {
        id: 'registrations',
        label: 'Fee Paid',
        percent: pct(paidRegistrationsCount, registrations.length),
        detail: `${paidRegistrationsCount}/${registrations.length} paid`,
        tab: 'registrations',
      },
      {
        id: 'courses',
        label: 'Courses',
        percent: pct(visibleCoursesCount, courses.length),
        detail: `${visibleCoursesCount}/${courses.length} visible`,
        tab: 'courses',
      },
      {
        id: 'testimonials',
        label: 'Reviews',
        percent: pct(approvedTestimonialsCount, testimonials.length),
        detail: `${approvedTestimonialsCount}/${testimonials.length} live`,
        tab: 'testimonials',
      },
      {
        id: 'schools',
        label: 'Schools',
        percent: pct(reviewedSchoolsCount, schoolRegistrations.length),
        detail: `${reviewedSchoolsCount}/${schoolRegistrations.length} reviewed`,
        tab: 'schoolRegistrations',
      },
      {
        id: 'trainers',
        label: 'Trainers',
        percent: pct(reviewedTrainersCount, trainerRegistrations.length),
        detail: `${reviewedTrainersCount}/${trainerRegistrations.length} reviewed`,
        tab: 'trainerRegistrations',
      },
    ];
  }, [
    approvedTestimonialsCount,
    courses.length,
    enquiries.length,
    paidRegistrationsCount,
    registrations.length,
    reviewedEnquiriesCount,
    reviewedSchoolsCount,
    reviewedTrainersCount,
    schoolRegistrations.length,
    testimonials.length,
    trainerRegistrations.length,
    visibleCoursesCount,
  ]);

  const activityItems = useMemo<ActivityEntry[]>(() => {
    const combined: ActivityEntry[] = [];
    for (const e of enquiries) {
      combined.push({
        id: `enq-${e.id}`,
        kind: 'enquiries',
        title: e.childName ? `${e.childName} (Class ${e.childClass})` : e.parentName || 'Enquiry',
        subtitle: e.courseTitle || 'Course enquiry',
        status: e.status,
        createdAtMs: e.createdAtMs || e.updatedAtMs || 0,
      });
    }
    for (const r of registrations) {
      combined.push({
        id: `reg-${r.id}`,
        kind: 'registrations',
        title: r.childName ? `${r.childName} enrolled` : 'Student registration',
        subtitle: r.courseTitle || 'Course registration',
        status: r.feeStatus,
        createdAtMs: r.createdAtMs || r.updatedAtMs || 0,
      });
    }
    for (const s of schoolRegistrations) {
      combined.push({
        id: `sch-${s.id}`,
        kind: 'schoolRegistrations',
        title: s.schoolName || 'School inquiry',
        subtitle: s.city ? `${s.city} · ${s.studentCount || 0} students` : 'School partnership',
        status: s.status,
        createdAtMs: s.createdAtMs || s.updatedAtMs || 0,
      });
    }
    for (const t of trainerRegistrations) {
      combined.push({
        id: `trn-${t.id}`,
        kind: 'trainerRegistrations',
        title: t.fullName || 'Trainer application',
        subtitle: t.city || 'Trainer registration',
        status: t.status,
        createdAtMs: t.createdAtMs || t.updatedAtMs || 0,
      });
    }

    const filtered =
      activityFilter === 'all'
        ? combined
        : combined.filter((item) => item.kind === activityFilter);

    return filtered.sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 4);
  }, [activityFilter, enquiries, registrations, schoolRegistrations, trainerRegistrations]);

  const contentRows = useMemo(
    () => [
      {
        tab: 'courses' as AdminOverviewTab,
        label: 'Courses catalog',
        meta: `${visibleCoursesCount} visible · ${courses.length} total`,
        icon: BookOpen,
        iconBg: 'bg-[#E8EEFF] text-[#4255A6]',
      },
      {
        tab: 'kits' as AdminOverviewTab,
        label: 'Robotics kits',
        meta: `${kits.filter((k) => !k.hidden).length} visible · ${kits.length} total`,
        icon: Box,
        iconBg: 'bg-[#E5F7F5] text-[#0E7C72]',
      },
      {
        tab: 'gallery' as AdminOverviewTab,
        label: 'Photo gallery',
        meta: `${gallery.length} saved photos`,
        icon: Images,
        iconBg: 'bg-[#FFF4DE] text-[#8A5A00]',
      },
      {
        tab: 'videos' as AdminOverviewTab,
        label: 'Videos & Shorts',
        meta: `${videos.length} saved videos`,
        icon: Video,
        iconBg: 'bg-[#F0EBFF] text-[#5B3E9E]',
      },
      {
        tab: 'reviewVideos' as AdminOverviewTab,
        label: 'Review videos',
        meta: `${reviewVideos.length} parent & student clips`,
        icon: Clapperboard,
        iconBg: 'bg-[#FFEBF0] text-[#9E2F50]',
      },
    ],
    [courses.length, gallery.length, kits, reviewVideos.length, videos.length, visibleCoursesCount]
  );

  const greetingName = useMemo(() => {
    if (!userEmail) return 'Admin';
    const local = userEmail.split('@')[0] || 'Admin';
    const clean = local.replace(/[._-]+\d*/g, ' ').trim();
    const first = clean.split(/\s+/)[0] || 'Admin';
    return first.charAt(0).toUpperCase() + first.slice(1);
  }, [userEmail]);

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

  const activityIcon = (kind: ActivityEntry['kind']) => {
    if (kind === 'enquiries') return Inbox;
    if (kind === 'registrations') return ClipboardCheck;
    if (kind === 'schoolRegistrations') return Building2;
    return GraduationCap;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left / Main column */}
      <div className="xl:col-span-8 space-y-6 min-w-0">
        {/* Welcome Banner */}
        <section className="rounded-3xl bg-white p-6 sm:px-8 sm:py-6 shadow-[0_6px_24px_rgba(40,56,125,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-6 overflow-hidden">
          <div className="max-w-lg">
            <h1 className="text-2xl sm:text-[28px] font-bold text-[#24305E] tracking-tight leading-tight">
              Hello {greetingName}!
            </h1>
            <p className="mt-2.5 text-sm sm:text-[15px] text-[#5B6B8C] leading-relaxed">
              {totalPendingTasks > 0 ? (
                <>
                  You have{' '}
                  <strong className="font-semibold text-[#24305E] tabular-nums">
                    {totalPendingTasks}
                  </strong>{' '}
                  new {totalPendingTasks === 1 ? 'submission' : 'submissions'} to review:{' '}
                  <span className="tabular-nums">
                    {newEnquiriesCount} {newEnquiriesCount === 1 ? 'enquiry' : 'enquiries'}
                    {' · '}
                    {newSchoolsCount} {newSchoolsCount === 1 ? 'school' : 'schools'}
                    {' · '}
                    {newTrainersCount} {newTrainersCount === 1 ? 'trainer' : 'trainers'}
                  </span>
                  .
                </>
              ) : (
                'All enquiries, school requests, and trainer applications are reviewed.'
              )}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onGoToTab('enquiries')}
                className="text-sm font-semibold text-[#4E64CC] underline underline-offset-4 hover:text-[#334494] transition-colors cursor-pointer"
              >
                Review enquiries
              </button>
              <button
                type="button"
                onClick={() => onGoToTab('registrations')}
                className="text-sm font-semibold text-[#5B6B8C] hover:text-[#24305E] transition-colors cursor-pointer"
              >
                View registrations ({registrations.length})
              </button>
            </div>
          </div>

          <div className="hidden sm:flex shrink-0 w-[180px] md:w-[210px] aspect-[4/3] items-center justify-center rounded-2xl bg-[#F4F7FE] p-2">
            <img
              src="/images/trainer-registration.png"
              alt="Topper Shiksha classroom teaching illustration"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
        </section>

        {/* Optional starter data import banner */}
        {showStarterImport && (
          <section className="rounded-3xl bg-[#EBF0FC] border border-[#D4DDF6] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[#4658A8] shrink-0">
                <Database className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#24305E]">
                  Initialise empty public collections
                </h2>
                <p className="mt-1 text-sm text-[#546382]">
                  Missing in Firestore:{' '}
                  {[
                    needsCourses && '6 default courses',
                    needsGallery && '16 site images',
                    needsTestimonials && '4 starter testimonials',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  .
                </p>
                {importMessage && (
                  <p className="mt-1.5 text-sm font-semibold text-[#0E7C72]">{importMessage}</p>
                )}
                {importError && (
                  <p className="mt-1.5 text-sm font-semibold text-[#C9353B]">{importError}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={importing}
              onClick={handleImportStarter}
              className="inline-flex items-center justify-center min-h-[42px] px-5 rounded-full bg-[#4658A8] hover:bg-[#374890] text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {importing ? 'Importing...' : 'Import starter data'}
            </button>
          </section>
        )}

        {/* Middle Row: Performance (Popular courses bar chart) + At a glance (rings) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Course Activity Bar Chart */}
          <section className="lg:col-span-7 flex flex-col min-w-0">
            <div className="flex items-center justify-between gap-3 mb-3 px-1">
              <h2 className="text-base font-bold text-[#24305E]">Course demand</h2>
              <span className="text-xs font-medium text-[#667594]">
                All records
              </span>
            </div>

            <div className="flex-1 rounded-3xl bg-white p-6 shadow-[0_6px_24px_rgba(40,56,125,0.05)] flex flex-col justify-between">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#5B6B8C]">Combined interest:</p>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <p className="text-4xl font-bold text-[#24305E] tracking-tight tabular-nums">
                      {totalInteractions}
                    </p>
                    <p className="text-xs text-[#667594] leading-snug max-w-[140px]">
                      enquiries &amp; registrations across courses
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onGoToTab('courses')}
                  className="inline-flex items-center justify-center min-h-[36px] px-4 rounded-full border border-[#D4DCEE] text-xs font-semibold text-[#24305E] hover:bg-[#F3F6FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  All courses
                </button>
              </div>

              {popularCourses.length === 0 ? (
                <div className="mt-8 flex-1 flex flex-col items-center justify-center rounded-2xl bg-[#F5F7FC] py-10 px-4 text-center">
                  <BookOpen className="h-7 w-7 text-[#8292B5] mb-2" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#24305E]">No course activity yet</p>
                  <p className="mt-1 text-xs text-[#667594]">
                    Enquiries and student registrations will appear as bars here.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-7 grid grid-cols-3 sm:grid-cols-6 gap-3 items-end min-h-[176px]">
                    {popularCourses.map((item) => {
                      const heightPct = Math.max(18, Math.round((item.total / maxTotal) * 100));
                      const regPct = item.total > 0 ? Math.round((item.registrations / item.total) * 100) : 0;
                      const enqPct = 100 - regPct;
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => onGoToTab('enquiries')}
                          title={`${item.title}: ${item.enquiries} enquiries, ${item.registrations} registrations`}
                          className="group flex flex-col items-center h-full justify-end cursor-pointer focus-visible:outline-[#4658A8]"
                        >
                          <span className="text-[11px] font-bold text-[#24305E] tabular-nums mb-1.5">
                            {item.total}
                          </span>
                          <div className="w-7 sm:w-8 h-[112px] flex items-end justify-center">
                            <div
                              className="w-full rounded-lg overflow-hidden flex flex-col transition-transform duration-150 group-hover:scale-y-[1.04] origin-bottom"
                              style={{ height: `${heightPct}%` }}
                            >
                              {item.enquiries > 0 && (
                                <div
                                  className="w-full bg-[#6881EB]"
                                  style={{ height: `${enqPct}%` }}
                                />
                              )}
                              {item.registrations > 0 && (
                                <div
                                  className="w-full bg-[#4355A5]"
                                  style={{ height: `${regPct}%` }}
                                />
                              )}
                            </div>
                          </div>
                          <span className="mt-2.5 text-[11px] font-medium text-[#5B6B8C] leading-tight text-center line-clamp-2 min-h-[28px]">
                            {abbreviateCourseTitle(item.title)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#EDF1F8] flex items-center gap-5 text-[11px] font-medium text-[#5B6B8C]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#6881EB]" aria-hidden="true" />
                      Enquiries ({enquiries.length})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#4355A5]" aria-hidden="true" />
                      Registrations ({registrations.length})
                    </span>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* At a glance — 2x3 Progress Rings */}
          <section className="lg:col-span-5 flex flex-col min-w-0">
            <div className="flex items-center justify-between gap-3 mb-3 px-1">
              <h2 className="text-base font-bold text-[#24305E]">At a glance</h2>
              <span className="text-xs font-medium text-[#667594]">
                Live status
              </span>
            </div>

            <div className="flex-1 rounded-3xl bg-white p-4 sm:p-5 shadow-[0_6px_24px_rgba(40,56,125,0.05)] flex items-center">
              <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-x-2 gap-y-3">
                {ringMetrics.map((metric) => (
                  <ProgressRing
                    key={metric.id}
                    metric={metric}
                    onClick={() => onGoToTab(metric.tab)}
                  />
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Bottom Panel: Recent enquiries (mirroring Linked Teachers rows) */}
        <section>
          <div className="flex items-center justify-between gap-3 mb-3 px-1">
            <h2 className="text-base font-bold text-[#24305E]">Recent enquiries</h2>
            <button
              type="button"
              onClick={() => onGoToTab('enquiries')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4E64CC] underline underline-offset-4 hover:text-[#334494] transition-colors cursor-pointer"
            >
              <span>See all</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentEnquiries.length === 0 ? (
            <div className="rounded-3xl bg-white p-8 shadow-[0_6px_24px_rgba(40,56,125,0.05)] text-center">
              <p className="text-sm font-semibold text-[#24305E]">No parent enquiries yet</p>
              <p className="mt-1 text-xs text-[#667594]">
                New enquiries submitted from the website will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentEnquiries.map((item, idx) => {
                const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white px-4 py-3.5 shadow-[0_4px_16px_rgba(40,56,125,0.04)] flex items-center justify-between gap-4 hover:bg-[#FAFBFD] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onGoToTab('enquiries')}
                      className="flex items-center gap-3.5 min-w-0 text-left flex-1 cursor-pointer focus-visible:outline-[#4658A8]"
                    >
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold shrink-0 ${avatarTone}`}
                        aria-hidden="true"
                      >
                        {getInitials(item.childName || item.parentName)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#24305E] truncate">
                          {item.childName || item.parentName}{' '}
                          {item.childClass && (
                            <span className="font-medium text-[#5B6B8C]">
                              (Class {item.childClass})
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#667594] truncate">
                          {item.courseTitle || 'Course enquiry'} · Parent: {item.parentName} ·{' '}
                          <span className="font-semibold text-[#4658A8]">{item.status}</span>
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.email && (
                        <a
                          href={`mailto:${item.email}`}
                          aria-label={`Email ${item.parentName}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#24305E] hover:bg-[#EDF1F9] hover:text-[#4658A8] transition-colors"
                        >
                          <Mail className="h-4 w-4" aria-hidden="true" />
                        </a>
                      )}
                      {item.phone && (
                        <a
                          href={`tel:${item.phone}`}
                          aria-label={`Call ${item.parentName}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#24305E] hover:bg-[#EDF1F9] hover:text-[#4658A8] transition-colors"
                        >
                          <Phone className="h-4 w-4" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Right Column: Activity timeline + Content library */}
      <aside className="xl:col-span-4 space-y-6 min-w-0">
        {/* Recent Activity Timeline Card */}
        <section className="rounded-3xl bg-white p-5 sm:p-6 shadow-[0_6px_24px_rgba(40,56,125,0.05)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#24305E]">Recent activity</h2>
              <p className="text-xs text-[#667594] mt-0.5 tabular-nums">
                {activityItems.length}{' '}
                {activityItems.length === 1 ? 'latest item' : 'latest items'}
              </p>
            </div>
            <label className="sr-only" htmlFor="overview-activity-filter">
              Filter recent activity
            </label>
            <select
              id="overview-activity-filter"
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value as ActivityFilter)}
              className="rounded-full bg-[#EDF1F9] px-3 py-1.5 text-xs font-semibold text-[#24305E] border-0 cursor-pointer focus-visible:outline-[#4658A8]"
            >
              <option value="all">All</option>
              <option value="enquiries">Enquiries</option>
              <option value="registrations">Registrations</option>
              <option value="schoolRegistrations">Schools</option>
              <option value="trainerRegistrations">Trainers</option>
            </select>
          </div>

          {activityItems.length === 0 ? (
            <div className="mt-6 rounded-2xl bg-[#F4F6FB] p-6 text-center">
              <p className="text-sm font-semibold text-[#24305E]">Nothing here yet</p>
              <p className="mt-1 text-xs text-[#667594]">
                Submissions will appear on this timeline as they arrive.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {activityItems.map((entry, idx) => {
                const isHighlighted = idx === 0;
                const Icon = activityIcon(entry.kind);
                return (
                  <div key={entry.id} className="flex items-stretch gap-3">
                    <div className="w-11 shrink-0 pt-3 text-right">
                      <p className="text-[11px] font-semibold text-[#5B6B8C] tabular-nums leading-none">
                        {formatShortTime(entry.createdAtMs)}
                      </p>
                      <p className="mt-1 text-[10px] text-[#8391AE] tabular-nums leading-none">
                        {formatShortDate(entry.createdAtMs)}
                      </p>
                    </div>

                    <div className="flex flex-col items-center shrink-0">
                      <span
                        className={`w-[3px] flex-1 rounded-full ${
                          isHighlighted ? 'bg-[#5E76E6]' : 'bg-[#DCE3F2]'
                        }`}
                        aria-hidden="true"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onGoToTab(entry.kind)}
                      className={`flex-1 min-w-0 rounded-2xl px-3.5 py-3 text-left flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-[#4658A8] ${
                        isHighlighted
                          ? 'bg-[#627BE8] text-white hover:bg-[#526BD9]'
                          : 'bg-[#F0F3FA] text-[#24305E] hover:bg-[#E6ECF7]'
                      }`}
                    >
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full shrink-0 ${
                          isHighlighted ? 'bg-white text-[#4658A8]' : 'bg-[#DDE4F4] text-[#4658A8]'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{entry.title}</p>
                        <p
                          className={`mt-0.5 text-[11px] flex items-center gap-1 truncate ${
                            isHighlighted ? 'text-white/90' : 'text-[#5B6B8C]'
                          }`}
                        >
                          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {entry.subtitle} · {entry.status}
                          </span>
                        </p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Content Library Card (mirroring Upcoming events) */}
        <section>
          <div className="flex items-center justify-between gap-3 mb-3 px-1">
            <h2 className="text-base font-bold text-[#24305E]">Content library</h2>
            <button
              type="button"
              onClick={() => onGoToTab('testimonials')}
              className="text-xs font-semibold text-[#4E64CC] underline underline-offset-4 hover:text-[#334494] transition-colors cursor-pointer"
            >
              Reviews ({approvedTestimonialsCount})
            </button>
          </div>

          <div className="space-y-2.5">
            {contentRows.map(({ tab, label, meta, icon: Icon, iconBg }) => (
              <button
                key={tab}
                type="button"
                onClick={() => onGoToTab(tab)}
                className="w-full rounded-2xl bg-white px-3.5 py-3 shadow-[0_4px_16px_rgba(40,56,125,0.04)] flex items-center justify-between gap-3 hover:bg-[#FAFBFD] transition-colors text-left cursor-pointer focus-visible:outline-[#4658A8]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full shrink-0 ${iconBg}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#24305E] truncate">{label}</p>
                    <p className="text-[11px] text-[#667594] tabular-nums truncate">{meta}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#8391AE] shrink-0" aria-hidden="true" />
              </button>
            ))}

            <button
              type="button"
              onClick={() => onGoToTab('testimonials')}
              className="w-full rounded-2xl bg-white px-3.5 py-3 shadow-[0_4px_16px_rgba(40,56,125,0.04)] flex items-center justify-between gap-3 hover:bg-[#FAFBFD] transition-colors text-left cursor-pointer focus-visible:outline-[#4658A8]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full shrink-0 bg-[#E6EEFF] text-[#3B4FA0]"
                  aria-hidden="true"
                >
                  <MessageSquareQuote className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#24305E] truncate">Testimonials</p>
                  <p className="text-[11px] text-[#667594] tabular-nums truncate">
                    {approvedTestimonialsCount} approved · {testimonials.length} total
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#8391AE] shrink-0" aria-hidden="true" />
            </button>
          </div>
        </section>
      </aside>
    </div>
  );
}
