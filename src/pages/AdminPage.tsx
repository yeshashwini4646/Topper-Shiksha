import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  BookOpen,
  ClipboardCheck,
  ExternalLink,
  Images,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquareQuote,
  RefreshCw,
  Video,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  formatAuthError,
  formatReadableError,
  isQuotaExceededError,
  isVerifiedAdmin,
  signInWithGooglePopup,
  signOutUser,
} from '../lib/firebase';
import {
  fetchAllCoursesAdmin,
  fetchAllEnquiriesAdmin,
  fetchAllRegistrationsAdmin,
  fetchAllTestimonialsAdmin,
  fetchPublicGallery,
  fetchPublicVideos,
} from '../lib/db';
import { usePublicData } from '../contexts/PublicDataContext';
import { AdminOverview } from './admin/AdminOverview';
import { AdminEnquiries } from './admin/AdminEnquiries';
import { AdminRegistrations } from './admin/AdminRegistrations';
import { AdminCourses } from './admin/AdminCourses';
import { AdminGallery } from './admin/AdminGallery';
import { AdminVideos } from './admin/AdminVideos';
import { AdminTestimonials } from './admin/AdminTestimonials';
import { usePageSeo } from '../utils/seo';
import type {
  EnquiryRecord,
  ManagedCourse,
  ManagedGalleryItem,
  ManagedTestimonial,
  ManagedVideo,
  RegistrationRecord,
} from '../types';

type AdminTab =
  | 'overview'
  | 'enquiries'
  | 'registrations'
  | 'courses'
  | 'gallery'
  | 'videos'
  | 'testimonials';

const TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'registrations', label: 'Registrations', icon: ClipboardCheck },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'gallery', label: 'Gallery', icon: Images },
  { id: 'videos', label: 'Videos', icon: Video },
  { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote },
];

interface AdminPageProps {
  onNavigate: (path: string) => void;
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  usePageSeo({
    title: 'Admin Dashboard – Topper Shiksha',
    description: 'Authorised admin console for managing Topper Shiksha enquiries, registrations, courses, gallery, and testimonials.',
  });

  const { refresh: refreshPublicData } = usePublicData();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [courses, setCourses] = useState<ManagedCourse[]>([]);
  const [gallery, setGallery] = useState<ManagedGalleryItem[]>([]);
  const [videos, setVideos] = useState<ManagedVideo[]>([]);
  const [testimonials, setTestimonials] = useState<ManagedTestimonial[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const authorized = isVerifiedAdmin(user);

  const loadAll = useCallback(async () => {
    if (!authorized) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [enq, reg, crs, gal, vid, tst] = await Promise.all([
        fetchAllEnquiriesAdmin(),
        fetchAllRegistrationsAdmin(),
        fetchAllCoursesAdmin(),
        fetchPublicGallery(),
        fetchPublicVideos(),
        fetchAllTestimonialsAdmin(),
      ]);
      setEnquiries(enq);
      setRegistrations(reg);
      setCourses(crs);
      setGallery(gal);
      setVideos(vid);
      setTestimonials(tst);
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
    await signOutUser();
    setEnquiries([]);
    setRegistrations([]);
    setCourses([]);
    setGallery([]);
    setVideos([]);
    setTestimonials([]);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <p className="text-base font-semibold text-ink-muted">Checking sign-in status...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-tint flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full rounded-2xl bg-surface border border-rule p-8 shadow-soft text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-highlight mb-5">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold text-ink">Admin Sign In</h1>
          <p className="mt-3 text-base text-ink-muted leading-relaxed">
            Restricted strictly to <strong className="text-ink">{ADMIN_EMAIL}</strong>. Access is enforced by Firebase Security Rules.
          </p>

          {authError && (
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-error font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </p>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className="mt-6 w-full btn-primary min-h-[52px]"
          >
            {signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}
          </button>

          {typeof window !== 'undefined' && window.self !== window.top && (
            <p className="mt-3 text-xs text-ink-muted leading-relaxed">
              Pop-up blocked in preview?{' '}
              <a
                href="/admin"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary underline underline-offset-4"
              >
                Open Admin login in a new tab
              </a>
              .
            </p>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-4 text-sm font-semibold text-primary underline underline-offset-4 min-h-[40px]"
          >
            Return to Topper Shiksha website
          </button>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-tint flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full rounded-2xl bg-surface border border-error/40 p-8 shadow-soft text-center">
          <AlertCircle className="h-12 w-12 text-error mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-ink">Access denied</h1>
          <p className="mt-3 text-base text-ink-muted leading-relaxed">
            Signed in as <strong className="text-ink break-all">{user.email || 'unknown'}</strong>. Only the verified{' '}
            <strong className="text-ink">{ADMIN_EMAIL}</strong> account is authorised to access this dashboard.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button type="button" onClick={handleSignOut} className="w-full btn-primary">
              Sign out & switch account
            </button>
            <button type="button" onClick={() => onNavigate('/')} className="w-full btn-secondary">
              Back to public site
            </button>
          </div>
        </div>
      </div>
    );
  }

  const newEnqCount = enquiries.filter((e) => e.status === 'New').length;

  return (
    <div className="min-h-screen bg-background">
      {/* Admin top bar */}
      <header className="sticky top-0 z-30 bg-primary text-white border-b border-white/15">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-[var(--font-heading)] text-xl font-bold text-white">
              Topper Shiksha Admin
            </span>
            <span className="hidden sm:inline-block text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/15 text-white truncate max-w-[220px]">
              {user.email}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loadingData}
              onClick={loadAll}
              className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-lg bg-white/10 text-white text-sm font-semibold hover:bg-white/20"
            >
              <RefreshCw
                className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-white/10 text-white text-sm font-semibold hover:bg-white/20"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Site</span>
            </a>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-button text-ink text-sm font-bold hover:bg-button-hover"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* Responsive tabs */}
        <nav
          aria-label="Admin sections"
          className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 border-b border-rule"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-primary text-white'
                    : 'bg-surface border border-rule text-ink hover:bg-tint'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
                {id === 'enquiries' && newEnqCount > 0 && (
                  <span
                    className={`ml-1 px-2 py-0.5 rounded-lg text-xs font-bold tabular-nums ${
                      active ? 'bg-highlight text-ink' : 'bg-highlight/40 text-ink'
                    }`}
                  >
                    {newEnqCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {dataError && (
          <div className="mb-6 rounded-xl bg-error/10 border border-error/40 p-4 flex items-start gap-3 text-error">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm font-semibold">{dataError}</p>
          </div>
        )}

        {loadingData && enquiries.length === 0 && courses.length === 0 ? (
          <div className="rounded-2xl bg-surface border border-rule p-12 text-center text-ink-muted">
            Loading admin dashboard...
          </div>
        ) : tab === 'overview' ? (
          <AdminOverview
            enquiries={enquiries}
            registrations={registrations}
            courses={courses}
            gallery={gallery}
            testimonials={testimonials}
            onGoToTab={setTab}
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
        ) : tab === 'courses' ? (
          <AdminCourses courses={courses} onChanged={loadAll} />
        ) : tab === 'gallery' ? (
          <AdminGallery items={gallery} onChanged={loadAll} />
        ) : tab === 'videos' ? (
          <AdminVideos videos={videos} onChanged={loadAll} />
        ) : (
          <AdminTestimonials testimonials={testimonials} onChanged={loadAll} />
        )}
      </div>
    </div>
  );
}
