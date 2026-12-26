import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  Bell,
  BookOpen,
  Box,
  Building2,
  Clapperboard,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  Images,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquareQuote,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Video,
  X,
} from 'lucide-react';
import {
  auth,
  formatAuthError,
  formatReadableError,
  isQuotaExceededError,
  signInWithGooglePopup,
  signOutUser,
  verifyAdminWithServer,
} from '../lib/firebase';
import {
  fetchAllCoursesAdmin,
  fetchAllEnquiriesAdmin,
  fetchAllKitsAdmin,
  fetchAllRegistrationsAdmin,
  fetchAllReviewVideosAdmin,
  fetchAllSchoolRegistrationsAdmin,
  fetchAllTestimonialsAdmin,
  fetchAllTrainerRegistrationsAdmin,
  fetchPublicGallery,
  fetchPublicVideos,
} from '../lib/db';
import { usePublicData } from '../contexts/PublicDataContext';
import { AdminOverview } from './admin/AdminOverview';
import { AdminEnquiries } from './admin/AdminEnquiries';
import { AdminRegistrations } from './admin/AdminRegistrations';
import { AdminSchoolRegistrations } from './admin/AdminSchoolRegistrations';
import { AdminTrainerRegistrations } from './admin/AdminTrainerRegistrations';
import { AdminCourses } from './admin/AdminCourses';
import { AdminKits } from './admin/AdminKits';
import { AdminGallery } from './admin/AdminGallery';
import { AdminVideos } from './admin/AdminVideos';
import { AdminTestimonials } from './admin/AdminTestimonials';
import { AdminReviewVideos } from './admin/AdminReviewVideos';
import { BrandLogo } from '../components/BrandLogo';
import { SITE_INFO } from '../data/siteData';
import { usePageSeo } from '../utils/seo';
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
} from '../types';

type AdminTab =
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

const TABS: { id: AdminTab; label: string; ariaLabel?: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'registrations', label: 'Registrations', icon: ClipboardCheck },
  { id: 'schoolRegistrations', label: 'Schools', ariaLabel: 'School Registrations', icon: Building2 },
  { id: 'trainerRegistrations', label: 'Trainers', ariaLabel: 'Trainer Registrations', icon: GraduationCap },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'kits', label: 'Kits', icon: Box },
  { id: 'gallery', label: 'Gallery', icon: Images },
  { id: 'videos', label: 'Videos', icon: Video },
  { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { id: 'reviewVideos', label: 'Review Videos', icon: Clapperboard },
];

interface SearchResult {
  id: string;
  label: string;
  sublabel: string;
  tab: AdminTab;
}

function getEmailInitials(email?: string | null): string {
  if (!email) return 'AD';
  const local = email.split('@')[0] || 'AD';
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return local.slice(0, 2).toUpperCase();
}

interface AdminPageProps {
  onNavigate: (path: string) => void;
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  usePageSeo({
    title: 'Admin Dashboard – Topper Shiksha',
    description:
      'Authorised admin console for managing Topper Shiksha enquiries, registrations, courses, gallery, and testimonials.',
  });

  const { refresh: refreshPublicData } = usePublicData();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [authCheckDone, setAuthCheckDone] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [schoolRegistrations, setSchoolRegistrations] = useState<SchoolRegistrationRecord[]>([]);
  const [trainerRegistrations, setTrainerRegistrations] = useState<TrainerRegistrationRecord[]>([]);
  const [courses, setCourses] = useState<ManagedCourse[]>([]);
  const [kits, setKits] = useState<ManagedKitItem[]>([]);
  const [gallery, setGallery] = useState<ManagedGalleryItem[]>([]);
  const [videos, setVideos] = useState<ManagedVideo[]>([]);
  const [testimonials, setTestimonials] = useState<ManagedTestimonial[]>([]);
  const [reviewVideos, setReviewVideos] = useState<ManagedReviewVideo[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthorized(false);
      setAuthCheckDone(!nextUser);
      if (nextUser) {
        setAuthError(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setAuthorized(false);
      setAuthCheckDone(true);
      return;
    }

    let cancelled = false;
    setAuthCheckDone(false);
    void verifyAdminWithServer(user).then((allowed) => {
      if (cancelled) return;
      setAuthorized(allowed);
      setAuthCheckDone(true);
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadAll = useCallback(async () => {
    if (!authorized) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [enq, reg, schReg, trnReg, crs, kts, gal, vid, tst, revVid] = await Promise.all([
        fetchAllEnquiriesAdmin(),
        fetchAllRegistrationsAdmin(),
        fetchAllSchoolRegistrationsAdmin(),
        fetchAllTrainerRegistrationsAdmin().catch(() => [] as TrainerRegistrationRecord[]),
        fetchAllCoursesAdmin(),
        fetchAllKitsAdmin(),
        fetchPublicGallery(),
        fetchPublicVideos(),
        fetchAllTestimonialsAdmin(),
        fetchAllReviewVideosAdmin().catch(() => [] as ManagedReviewVideo[]),
      ]);
      setEnquiries(enq);
      setRegistrations(reg);
      setSchoolRegistrations(schReg);
      setTrainerRegistrations(trnReg);
      setCourses(crs);
      setKits(kts);
      setGallery(gal);
      setVideos(vid);
      setTestimonials(tst);
      setReviewVideos(revVid);
      await refreshPublicData();
    } catch (err) {
      setDataError(
        isQuotaExceededError(err)
          ? `Firestore daily quota exceeded (${formatReadableError(err)}).`
          : formatReadableError(err)
      );
    } finally {
      setLoadingData(false);
    }
  }, [authorized, refreshPublicData]);

  useEffect(() => {
    if (authReady && authorized) {
      void loadAll();
    }
  }, [authReady, authorized, loadAll]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    try {
      await signOutUser();
      setAuthorized(false);
      setAuthCheckDone(true);
      setEnquiries([]);
      setRegistrations([]);
      setSchoolRegistrations([]);
      setTrainerRegistrations([]);
      setCourses([]);
      setKits([]);
      setGallery([]);
      setVideos([]);
      setTestimonials([]);
      setReviewVideos([]);
      setDataError(null);
      setTab('overview');
      setMobileMenuOpen(false);
      setSearchQuery('');
    } catch (err) {
      const msg = formatAuthError(err);
      setAuthError(msg);
      setDataError(`Could not sign out: ${msg}`);
    }
  };

  const selectTab = (next: AdminTab) => {
    setTab(next);
    setMobileMenuOpen(false);
  };

  const searchResults = useMemo<SearchResult[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: SearchResult[] = [];

    for (const t of TABS) {
      const fullLabel = t.ariaLabel || t.label;
      if (fullLabel.toLowerCase().includes(q)) {
        results.push({ id: `tab-${t.id}`, label: fullLabel, sublabel: 'Section', tab: t.id });
      }
    }
    for (const e of enquiries) {
      if (
        e.childName?.toLowerCase().includes(q) ||
        e.parentName?.toLowerCase().includes(q) ||
        e.courseTitle?.toLowerCase().includes(q) ||
        e.phone?.toLowerCase().includes(q)
      ) {
        results.push({
          id: `enq-${e.id}`,
          label: `${e.childName || e.parentName}`,
          sublabel: `Enquiry · ${e.courseTitle || e.status}`,
          tab: 'enquiries',
        });
      }
    }
    for (const r of registrations) {
      if (
        r.childName?.toLowerCase().includes(q) ||
        r.parentName?.toLowerCase().includes(q) ||
        r.courseTitle?.toLowerCase().includes(q)
      ) {
        results.push({
          id: `reg-${r.id}`,
          label: r.childName || r.parentName,
          sublabel: `Registration · ${r.courseTitle || r.feeStatus}`,
          tab: 'registrations',
        });
      }
    }
    for (const s of schoolRegistrations) {
      if (
        s.schoolName?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q) ||
        s.contactName?.toLowerCase().includes(q)
      ) {
        results.push({
          id: `sch-${s.id}`,
          label: s.schoolName,
          sublabel: `School · ${s.city || s.status}`,
          tab: 'schoolRegistrations',
        });
      }
    }
    for (const t of trainerRegistrations) {
      if (
        t.fullName?.toLowerCase().includes(q) ||
        t.city?.toLowerCase().includes(q) ||
        t.email?.toLowerCase().includes(q)
      ) {
        results.push({
          id: `trn-${t.id}`,
          label: t.fullName,
          sublabel: `Trainer · ${t.city || t.status}`,
          tab: 'trainerRegistrations',
        });
      }
    }
    for (const c of courses) {
      if (c.title?.toLowerCase().includes(q) || c.slug?.toLowerCase().includes(q)) {
        results.push({
          id: `crs-${c.slug}`,
          label: c.title,
          sublabel: `Course · ${c.classRange}`,
          tab: 'courses',
        });
      }
    }

    return results.slice(0, 7);
  }, [courses, enquiries, registrations, schoolRegistrations, searchQuery, trainerRegistrations]);

  if (!authReady || (user && !authCheckDone)) {
    return (
      <div className="min-h-screen bg-[#F0F3F9] flex items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-[0_10px_30px_rgba(40,56,125,0.08)] text-center space-y-3 animate-pulse">
          <div className="h-10 w-10 rounded-full bg-[#E8EDF7] mx-auto" />
          <div className="h-4 w-44 rounded bg-[#E8EDF7] mx-auto" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F0F3F9] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 shadow-[0_12px_36px_rgba(40,56,125,0.10)] text-center">
          <div className="flex justify-center mb-6">
            <BrandLogo variant="light" />
          </div>
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FC] text-[#4658A8] mb-4">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold text-[#24305E]">Admin Sign In</h1>
          <p className="mt-3 text-sm text-[#5B6B8C] leading-relaxed">
            Restricted strictly to authorised admin accounts. Access is enforced by server verification and Firebase Security Rules.
          </p>

          {authError && (
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-[#C9353B] font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </p>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className="mt-6 w-full inline-flex items-center justify-center min-h-[50px] px-6 rounded-full bg-[#4658A8] hover:bg-[#384996] text-white font-semibold text-sm shadow-[0_8px_20px_rgba(70,88,168,0.28)] transition-all disabled:opacity-60 cursor-pointer"
          >
            {signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}
          </button>

          {typeof window !== 'undefined' && window.self !== window.top && (
            <p className="mt-4 text-xs text-[#667594] leading-relaxed">
              Pop-up blocked in preview?{' '}
              <a
                href="/admin"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#4658A8] underline underline-offset-4"
              >
                Open Admin login in a new tab
              </a>
              .
            </p>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-4 text-sm font-semibold text-[#5B6B8C] hover:text-[#24305E] underline underline-offset-4 min-h-[40px] cursor-pointer"
          >
            Return to Topper Shiksha website
          </button>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#F0F3F9] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 shadow-[0_12px_36px_rgba(40,56,125,0.10)] text-center">
          <AlertCircle className="h-12 w-12 text-[#C9353B] mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-[#24305E]">Access denied</h1>
          <p className="mt-3 text-sm text-[#5B6B8C] leading-relaxed">
            This account is not authorised.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-[#4658A8] hover:bg-[#384996] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Sign out &amp; switch account
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="w-full inline-flex items-center justify-center min-h-[48px] px-6 rounded-full border border-[#D4DCEE] text-[#24305E] hover:bg-[#F3F6FC] font-semibold text-sm transition-colors cursor-pointer"
            >
              Back to public site
            </button>
          </div>
        </div>
      </div>
    );
  }

  const newEnqCount = enquiries.filter((e) => e.status === 'New').length;
  const newSchoolCount = schoolRegistrations.filter((s) => s.status === 'New').length;
  const newTrainerCount = trainerRegistrations.filter((t) => t.status === 'New').length;
  const totalNewAlerts = newEnqCount + newSchoolCount + newTrainerCount;

  const badgeForTab = (id: AdminTab): number => {
    if (id === 'enquiries') return newEnqCount;
    if (id === 'schoolRegistrations') return newSchoolCount;
    if (id === 'trainerRegistrations') return newTrainerCount;
    return 0;
  };

  const activeTabMeta = TABS.find((t) => t.id === tab) || TABS[0];

  const renderSidebarContent = (isDrawer: boolean) => (
    <div className="flex h-full bg-[#4658A8] text-white select-none">
      {/* Slim periwinkle left accent rail matching reference */}
      <div className="w-[46px] shrink-0 bg-[#5E76E5] flex flex-col items-center py-4 justify-between">
        <div className="flex flex-col items-center gap-2">
          {!isDrawer && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/90 hover:bg-white/15 transition-colors cursor-pointer"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          )}
          {isDrawer && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/90 hover:bg-white/15 transition-colors cursor-pointer"
            >
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          )}

          <div className="w-5 h-px bg-white/25 my-1" aria-hidden="true" />

          {TABS.slice(0, 6).map(({ id, label, ariaLabel, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={`rail-${id}`}
                type="button"
                onClick={() => selectTab(id)}
                aria-label={ariaLabel || label}
                title={ariaLabel || label}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#4658A8]'
                    : 'text-white/85 hover:bg-white/15 hover:text-white'
                }`}
              >
                <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            disabled={loadingData}
            onClick={loadAll}
            aria-label="Refresh data"
            title="Refresh data"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/85 hover:bg-white/15 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCw
              className={`h-[17px] w-[17px] ${loadingData ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            aria-label="Open public website"
            title="Open public website"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/85 hover:bg-white/15 transition-colors"
          >
            <ExternalLink className="h-[17px] w-[17px]" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Main indigo nav panel */}
      {(!sidebarCollapsed || isDrawer) && (
        <div className="flex-1 min-w-0 flex flex-col py-5 pl-3">
          {/* Brand lockup using original unmodified logo on crisp white tile */}
          <div className="pr-4 mb-6 flex items-center gap-2.5 min-w-0">
            <img
              src={SITE_INFO.logoLight}
              alt={SITE_INFO.brandName}
              className="h-9 w-9 rounded-xl object-contain bg-white p-0.5 shrink-0 shadow-sm"
            />
            <div className="min-w-0 leading-tight">
              <p className="text-[15px] font-bold text-white truncate">Topper Shiksha</p>
              <p className="text-[11px] text-white/75 truncate">Admin</p>
            </div>
          </div>

          {/* Nav items with signature flush white cutout active tab */}
          <nav
            aria-label="Admin sections"
            className="flex-1 overflow-y-auto space-y-1 pr-0"
          >
            {TABS.map(({ id, label, ariaLabel, icon: Icon }) => {
              const active = tab === id;
              const badge = badgeForTab(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectTab(id)}
                  aria-label={ariaLabel || label}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 min-h-[42px] pl-4 pr-4 text-sm whitespace-nowrap transition-all duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#F0F3F9] text-[#354695] font-bold rounded-l-full shadow-[-2px_0_12px_rgba(25,38,95,0.08)]'
                      : 'text-white/90 font-medium hover:bg-white/10 hover:text-white rounded-l-full'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </span>
                  {badge > 0 && (
                    <span
                      className={`text-[11px] font-bold tabular-nums shrink-0 ${
                        active ? 'text-[#4658A8]' : 'text-white/95'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Bottom Sign out */}
          <div className="pt-4 mt-4 border-t border-white/15 pr-4">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 min-h-[42px] px-4 rounded-xl text-sm font-semibold text-white/95 hover:bg-white/12 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F0F3F9] flex text-[#24305E]">
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[46px]' : 'w-[264px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1B2552]/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[268px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Top Header Bar */}
        <header className="sticky top-0 z-30 bg-[#F0F3F9]/92 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
            {/* Left: mobile menu toggle + functional search bar */}
            <div className="flex items-center gap-3 flex-1 min-w-0 max-w-md">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open admin menu"
                className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#24305E] shadow-[0_2px_10px_rgba(40,56,125,0.06)] shrink-0 cursor-pointer"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <div ref={searchWrapRef} className="relative flex-1 min-w-0">
                <Search
                  className="h-4 w-4 text-[#667594] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label className="sr-only" htmlFor="admin-global-search">
                  Search dashboard
                </label>
                <input
                  id="admin-global-search"
                  type="search"
                  placeholder="Search enquiries, courses, schools..."
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-4 pr-10 rounded-full bg-white text-sm text-[#24305E] placeholder:text-[#7E8CA8] shadow-[0_2px_12px_rgba(40,56,125,0.05)] border border-transparent focus:border-[#9AA9E8] focus:outline-none"
                />

                {searchFocused && searchQuery.trim() && (
                  <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-white shadow-[0_14px_36px_rgba(32,48,112,0.14)] border border-[#E4EAF5] overflow-hidden z-40">
                    {searchResults.length === 0 ? (
                      <p className="px-4 py-3 text-xs text-[#667594]">
                        No matches found for &ldquo;{searchQuery.trim()}&rdquo;.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#F0F3F9]">
                        {searchResults.map((res) => (
                          <li key={res.id}>
                            <button
                              type="button"
                              onClick={() => {
                                selectTab(res.tab);
                                setSearchFocused(false);
                                setSearchQuery('');
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-[#F3F6FC] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#24305E] truncate">
                                  {res.label}
                                </p>
                                <p className="text-[11px] text-[#667594] truncate">
                                  {res.sublabel}
                                </p>
                              </div>
                              <span className="text-[11px] font-semibold text-[#4658A8] shrink-0">
                                Open
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right: real utility controls + admin profile */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                disabled={loadingData}
                onClick={loadAll}
                aria-label="Refresh dashboard data"
                title="Refresh"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#24305E] hover:bg-[#E7ECF7] shadow-[0_2px_10px_rgba(40,56,125,0.05)] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => selectTab('enquiries')}
                aria-label={
                  totalNewAlerts > 0
                    ? `${totalNewAlerts} new submissions waiting review`
                    : 'Open enquiries'
                }
                title="New submissions"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#24305E] hover:bg-[#E7ECF7] shadow-[0_2px_10px_rgba(40,56,125,0.05)] transition-colors cursor-pointer"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {totalNewAlerts > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#4658A8] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {totalNewAlerts > 99 ? '99+' : totalNewAlerts}
                  </span>
                )}
              </button>

              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="hidden sm:inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white text-xs font-semibold text-[#24305E] hover:bg-[#E7ECF7] shadow-[0_2px_10px_rgba(40,56,125,0.05)] transition-colors whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Site</span>
              </a>

              <div className="flex items-center gap-2.5 pl-1">
                <span
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#4658A8] text-white text-xs font-bold shrink-0"
                  aria-hidden="true"
                >
                  {getEmailInitials(user.email)}
                </span>
                <span className="hidden md:block text-sm font-semibold text-[#24305E] max-w-[190px] truncate">
                  {user.email}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pb-10">
          <div className="max-w-[1440px] mx-auto">
            {dataError && (
              <div className="mb-6 rounded-2xl bg-white border border-[#C9353B]/35 p-4 flex items-start gap-3 text-[#C9353B] shadow-sm">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm font-semibold">{dataError}</p>
              </div>
            )}

            {tab !== 'overview' && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#667594]">
                    Admin / {activeTabMeta.ariaLabel || activeTabMeta.label}
                  </p>
                  <h1 className="text-2xl font-bold text-[#24305E] leading-tight">
                    {activeTabMeta.ariaLabel || activeTabMeta.label}
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => selectTab('overview')}
                  className="inline-flex items-center min-h-[38px] px-4 rounded-full bg-white text-xs font-semibold text-[#4658A8] hover:bg-[#E7ECF7] shadow-[0_2px_10px_rgba(40,56,125,0.05)] transition-colors cursor-pointer"
                >
                  Back to Dashboard
                </button>
              </div>
            )}

            {loadingData && enquiries.length === 0 && courses.length === 0 ? (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 animate-pulse" aria-hidden="true">
                <div className="xl:col-span-8 space-y-6">
                  <div className="h-36 rounded-3xl bg-white/80" />
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 h-72 rounded-3xl bg-white/80" />
                    <div className="lg:col-span-5 h-72 rounded-3xl bg-white/80" />
                  </div>
                </div>
                <div className="xl:col-span-4 space-y-6">
                  <div className="h-72 rounded-3xl bg-white/80" />
                  <div className="h-56 rounded-3xl bg-white/80" />
                </div>
              </div>
            ) : tab === 'overview' ? (
              <AdminOverview
                userEmail={user.email || undefined}
                enquiries={enquiries}
                registrations={registrations}
                schoolRegistrations={schoolRegistrations}
                trainerRegistrations={trainerRegistrations}
                courses={courses}
                kits={kits}
                gallery={gallery}
                videos={videos}
                testimonials={testimonials}
                reviewVideos={reviewVideos}
                onGoToTab={selectTab}
                onRefreshAll={loadAll}
              />
            ) : tab === 'enquiries' ? (
              <AdminEnquiries enquiries={enquiries} onChanged={loadAll} />
            ) : tab === 'registrations' ? (
              <AdminRegistrations
                registrations={registrations}
                courses={courses}
                onChanged={loadAll}
              />
            ) : tab === 'schoolRegistrations' ? (
              <AdminSchoolRegistrations
                records={schoolRegistrations}
                onChanged={loadAll}
              />
            ) : tab === 'trainerRegistrations' ? (
              <AdminTrainerRegistrations
                records={trainerRegistrations}
                onChanged={loadAll}
              />
            ) : tab === 'courses' ? (
              <AdminCourses courses={courses} onChanged={loadAll} />
            ) : tab === 'kits' ? (
              <AdminKits kits={kits} onChanged={loadAll} />
            ) : tab === 'gallery' ? (
              <AdminGallery items={gallery} onChanged={loadAll} />
            ) : tab === 'videos' ? (
              <AdminVideos videos={videos} onChanged={loadAll} />
            ) : tab === 'testimonials' ? (
              <AdminTestimonials testimonials={testimonials} onChanged={loadAll} />
            ) : (
              <AdminReviewVideos items={reviewVideos} onChanged={loadAll} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
