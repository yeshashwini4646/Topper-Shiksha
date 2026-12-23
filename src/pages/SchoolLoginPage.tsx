import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  auth,
  completeSchoolEmailLinkSignIn,
  formatReadableError,
  formatSchoolAuthError,
  getSavedSchoolEmailForLink,
  isQuotaExceededError,
  isSchoolEmailLinkUrl,
  sendSchoolEmailLink,
  signInWithGooglePopup,
  signOutUser,
} from '../lib/firebase';
import { fetchMyConfirmedSchoolRegistrations } from '../lib/db';
import { buildWhatsAppUrl } from '../data/siteData';
import { BrandLogo } from '../components/BrandLogo';
import { usePageSeo } from '../utils/seo';
import type { SchoolRegistrationRecord } from '../types';

interface SchoolLoginPageProps {
  onNavigate: (path: string) => void;
}

function formatClassesLabel(classes: number[]): string {
  if (!classes || classes.length === 0) return '—';
  return [...classes]
    .sort((a, b) => a - b)
    .map((c) => `Class ${c}`)
    .join(', ');
}

export function SchoolLoginPage({ onNavigate }: SchoolLoginPageProps) {
  usePageSeo({
    title: 'School Portal Login – Topper Shiksha',
    description:
      'Confirmed partner schools can sign in to view their Topper Shiksha registration details, selected programs, and partnership status.',
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [emailInput, setEmailInput] = useState('');
  const [linkSentTo, setLinkSentTo] = useState<string | null>(null);
  const [needsLinkEmailConfirm, setNeedsLinkEmailConfirm] = useState(false);
  const [linkConfirmEmail, setLinkConfirmEmail] = useState('');
  const [completingLink, setCompletingLink] = useState(false);

  const [sendingLink, setSendingLink] = useState(false);
  const [signingInGoogle, setSigningInGoogle] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loadingRecords, setLoadingRecords] = useState(false);
  const [recordsError, setRecordsError] = useState<string | null>(null);
  const [records, setRecords] = useState<SchoolRegistrationRecord[]>([]);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  const handledLinkRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        setAuthError(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Automatically complete email-link sign-in if opened from an auth link
  useEffect(() => {
    if (handledLinkRef.current) return;
    if (!isSchoolEmailLinkUrl()) return;
    handledLinkRef.current = true;

    const savedEmail = getSavedSchoolEmailForLink();
    if (!savedEmail) {
      setNeedsLinkEmailConfirm(true);
      return;
    }

    setCompletingLink(true);
    setAuthError(null);
    void completeSchoolEmailLinkSignIn(savedEmail)
      .then(() => {
        window.history.replaceState({}, '', '/school-login');
      })
      .catch((err) => {
        setAuthError(formatSchoolAuthError(err));
        setNeedsLinkEmailConfirm(true);
      })
      .finally(() => {
        setCompletingLink(false);
      });
  }, []);

  const loadSchoolRecords = useCallback(async (email: string) => {
    setLoadingRecords(true);
    setRecordsError(null);
    try {
      const data = await fetchMyConfirmedSchoolRegistrations(email);
      setRecords(data);
    } catch (err) {
      setRecordsError(
        isQuotaExceededError(err)
          ? `Service daily limit reached (${formatReadableError(err)}). Please try again tomorrow or contact us on WhatsApp.`
          : formatReadableError(err)
      );
    } finally {
      setLoadingRecords(false);
      setHasLoadedOnce(true);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (user && user.emailVerified && user.email) {
      void loadSchoolRecords(user.email);
    } else {
      setRecords([]);
      setHasLoadedOnce(false);
      setRecordsError(null);
    }
  }, [authReady, user, loadSchoolRecords]);

  const handleSendEmailLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingLink) return;
    setAuthError(null);
    setLinkSentTo(null);
    setSendingLink(true);
    try {
      const normalized = emailInput.trim().toLowerCase();
      await sendSchoolEmailLink(normalized);
      setLinkSentTo(normalized);
    } catch (err) {
      setAuthError(formatSchoolAuthError(err));
    } finally {
      setSendingLink(false);
    }
  };

  const handleCompleteEmailLinkManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (completingLink) return;
    setAuthError(null);
    setCompletingLink(true);
    try {
      await completeSchoolEmailLinkSignIn(linkConfirmEmail);
      setNeedsLinkEmailConfirm(false);
      window.history.replaceState({}, '', '/school-login');
    } catch (err) {
      setAuthError(formatSchoolAuthError(err));
    } finally {
      setCompletingLink(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (signingInGoogle) return;
    setSigningInGoogle(true);
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthError(formatSchoolAuthError(err));
    } finally {
      setSigningInGoogle(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setRecordsError(null);
    try {
      await signOutUser();
      setRecords([]);
      setHasLoadedOnce(false);
      setLinkSentTo(null);
      setNeedsLinkEmailConfirm(false);
    } catch (err) {
      setAuthError(formatSchoolAuthError(err));
    }
  };

  if (!authReady || (completingLink && !user)) {
    return (
      <div className="min-h-screen bg-tint flex items-center justify-center p-6">
        <p className="text-base font-semibold text-ink-muted">
          {completingLink ? 'Completing sign-in...' : 'Checking sign-in status...'}
        </p>
      </div>
    );
  }

  // Signed-out view: Email-link + Google sign-in
  if (!user) {
    return (
      <div className="min-h-screen bg-tint flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full rounded-2xl bg-surface border border-rule p-6 sm:p-8 shadow-soft">
          <div className="text-center">
            <div className="flex justify-center mb-5">
              <BrandLogo variant="light" />
            </div>
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent-tint border border-accent-border text-accent-text mb-4">
              <Building2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">
              School Portal Sign In
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-ink-muted leading-relaxed">
              Once your school registration is marked <strong className="text-ink">Confirmed</strong>, sign in with the same email address you registered with.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-5 rounded-xl bg-error/10 border border-error/40 p-3.5 flex items-start gap-2.5 text-sm text-error font-medium"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          {needsLinkEmailConfirm ? (
            <form onSubmit={handleCompleteEmailLinkManual} className="mt-6 space-y-4">
              <div className="rounded-xl bg-primary-tint border border-primary/30 p-3.5 text-sm text-ink">
                Please confirm the email address you used to request this sign-in link.
              </div>
              <div>
                <label
                  htmlFor="school-link-confirm-email"
                  className="block text-sm font-semibold text-ink mb-1.5"
                >
                  Registered school email
                </label>
                <input
                  id="school-link-confirm-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="principal@school.edu.in"
                  value={linkConfirmEmail}
                  onChange={(e) => setLinkConfirmEmail(e.target.value)}
                  className="w-full min-h-[50px] px-4 rounded-lg border border-rule bg-background text-ink text-base focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <button
                type="submit"
                disabled={completingLink}
                className="w-full btn-primary min-h-[50px] disabled:opacity-60"
              >
                {completingLink ? 'Verifying...' : 'Complete sign-in'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setNeedsLinkEmailConfirm(false);
                  window.history.replaceState({}, '', '/school-login');
                }}
                className="w-full text-sm font-semibold text-ink-muted hover:text-ink underline underline-offset-4 min-h-[40px]"
              >
                Request a new link instead
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-5">
              {linkSentTo ? (
                <div
                  role="status"
                  className="rounded-xl bg-success-tint border border-success/40 p-4 text-sm text-ink space-y-2"
                >
                  <p className="flex items-center gap-2 font-bold text-success-dark">
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>Sign-in link sent!</span>
                  </p>
                  <p className="text-ink-muted leading-relaxed">
                    We sent a one-time sign-in link to <strong className="text-ink break-all">{linkSentTo}</strong>. Open the email (also check Spam/Promotions) and tap the link to access your school dashboard.
                  </p>
                  <button
                    type="button"
                    onClick={() => setLinkSentTo(null)}
                    className="text-sm font-semibold text-primary underline underline-offset-4 pt-1"
                  >
                    Send to a different email
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSendEmailLink} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="school-login-email"
                      className="block text-sm font-semibold text-ink mb-1.5"
                    >
                      Registered school email
                    </label>
                    <input
                      id="school-login-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="principal@school.edu.in"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className="w-full min-h-[50px] px-4 rounded-lg border border-rule bg-background text-ink placeholder:text-ink-muted/75 text-base focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sendingLink}
                    className="w-full btn-primary min-h-[50px] disabled:opacity-60"
                  >
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{sendingLink ? 'Sending link...' : 'Send sign-in link'}</span>
                  </button>
                </form>
              )}

              <div className="relative flex items-center py-1" aria-hidden="true">
                <div className="flex-1 border-t border-rule" />
                <span className="px-3 text-xs font-bold uppercase tracking-wider text-ink-muted">
                  or
                </span>
                <div className="flex-1 border-t border-rule" />
              </div>

              <button
                type="button"
                disabled={signingInGoogle}
                onClick={handleGoogleSignIn}
                className="w-full btn-secondary min-h-[50px] disabled:opacity-60"
              >
                {signingInGoogle ? 'Opening Google Sign-In...' : 'Sign in with Google'}
              </button>

              {typeof window !== 'undefined' && window.self !== window.top && (
                <p className="text-xs text-ink-muted text-center leading-relaxed">
                  Pop-up blocked in preview?{' '}
                  <a
                    href="/school-login"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    Open School login in a new tab
                  </a>
                  .
                </p>
              )}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-rule flex flex-col items-center gap-2 text-center">
            <p className="text-sm text-ink-muted">
              Not registered yet?{' '}
              <button
                type="button"
                onClick={() => onNavigate('/school-registration')}
                className="font-bold text-primary underline underline-offset-4 hover:text-primary-hover cursor-pointer"
              >
                Register your school
              </button>
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-sm font-semibold text-ink-muted hover:text-ink underline underline-offset-4 min-h-[36px] cursor-pointer"
            >
              Return to Topper Shiksha website
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Signed in without a verified email
  if (!user.emailVerified || !user.email) {
    return (
      <div className="min-h-screen bg-tint flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full rounded-2xl bg-surface border border-error/40 p-8 shadow-soft text-center">
          <Lock className="h-11 w-11 text-error mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-primary">Email verification required</h1>
          <p className="mt-3 text-base text-ink-muted leading-relaxed">
            To protect school records, only a verified email address can access the School Portal. Please sign in using an email sign-in link or a verified Google account.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button type="button" onClick={handleSignOut} className="w-full btn-primary">
              Sign out &amp; switch account
            </button>
            <button type="button" onClick={() => onNavigate('/')} className="w-full btn-secondary">
              Back to public site
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated School Dashboard (read-only view of ONLY their own Confirmed record(s))
  return (
    <div className="min-h-screen bg-tint">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md text-ink border-b border-rule shadow-[0_2px_12px_rgba(29,95,209,0.06)]">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo variant="light" />
            <span className="font-[var(--font-heading)] text-base sm:text-lg font-bold text-ink-muted whitespace-nowrap">
              School Portal
            </span>
            <span className="hidden md:inline-block text-xs font-semibold px-2.5 py-1 rounded-lg bg-tint border border-rule text-ink-muted truncate max-w-[240px]">
              {user.email}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loadingRecords}
              onClick={() => user.email && loadSchoolRecords(user.email)}
              className="btn-secondary min-h-[40px] px-4 text-xs"
            >
              <RefreshCw
                className={`h-4 w-4 ${loadingRecords ? 'animate-spin' : ''}`}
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
              className="btn-secondary min-h-[40px] px-4 text-xs"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Site</span>
            </a>
            <button
              type="button"
              onClick={handleSignOut}
              className="btn-primary min-h-[40px] px-4 text-xs"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-accent-text uppercase tracking-wide">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Verified Partner Access</span>
            </p>
            <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              Your School Dashboard
            </h1>
            <p className="mt-1 text-sm sm:text-base text-ink-muted">
              Signed in as <strong className="text-ink break-all">{user.email}</strong>
            </p>
          </div>
        </div>

        {recordsError && (
          <div
            role="alert"
            className="rounded-xl bg-error/10 border border-error/40 p-4 flex items-start gap-3 text-sm text-error font-semibold"
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{recordsError}</span>
          </div>
        )}

        {loadingRecords && !hasLoadedOnce ? (
          <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted shadow-soft">
            Loading your school details...
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-2xl bg-surface border border-rule p-6 sm:p-10 shadow-soft text-center max-w-2xl mx-auto">
            <Building2 className="h-12 w-12 text-primary/70 mx-auto mb-4" aria-hidden="true" />
            <h2 className="text-2xl font-bold text-primary">
              No confirmed school registration found
            </h2>
            <p className="mt-3 text-base text-ink-muted leading-relaxed">
              We could not find a <strong className="text-ink">Confirmed</strong> school registration matching{' '}
              <strong className="text-ink break-all">{user.email}</strong>. If you have already registered, please wait until Topper Shiksha marks your registration as Confirmed, or make sure you signed in with the exact same email address.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href={buildWhatsAppUrl(
                  `Hello Topper Shiksha, I signed in to the School Portal with ${user.email} and would like to check our school registration confirmation status.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp w-full sm:w-auto min-h-[48px]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Contact on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('/school-registration')}
                className="btn-secondary w-full sm:w-auto min-h-[48px]"
              >
                Register a school
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[44px] px-3 text-sm font-semibold text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
              >
                Use another email
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {records.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl bg-surface border border-rule p-6 sm:p-8 shadow-soft space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-rule">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-success-tint border border-success/40 text-success-dark text-xs font-bold">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.status}</span>
                      </span>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-tint border border-rule text-ink">
                        {item.board} Board
                      </span>
                    </div>
                    <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-primary leading-tight">
                      {item.schoolName}
                    </h2>
                    <p className="mt-1.5 text-sm text-ink-muted flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {item.city} – {item.pincode}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          Registered on {new Date(item.createdAtMs).toLocaleDateString('en-IN')}
                        </span>
                      </span>
                    </p>
                  </div>

                  <a
                    href={buildWhatsAppUrl(
                      `Hello Topper Shiksha, this is ${item.contactName} from ${item.schoolName} (${item.board}, ${item.city}). I have a question regarding our confirmed school partnership.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp min-h-[46px] shrink-0"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>WhatsApp Support</span>
                  </a>
                </div>

                {/* Selected Programs */}
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-accent-text mb-3">
                    Programs Interested In
                  </h3>
                  <div className="flex flex-wrap gap-2.5">
                    {item.programs.map((program) => (
                      <span
                        key={program}
                        className="inline-flex items-center px-4 py-2 rounded-xl bg-primary-tint border border-primary/25 text-primary text-sm font-bold"
                      >
                        {program}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Full read-only school details */}
                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 rounded-xl bg-tint border border-rule p-5 text-sm">
                  <div className="sm:col-span-2 lg:col-span-2">
                    <dt className="font-semibold text-ink-muted">Full address</dt>
                    <dd className="mt-1 text-base font-bold text-ink">
                      {item.address}, {item.city} – {item.pincode}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink-muted flex items-center gap-1.5">
                      <Users className="h-4 w-4" aria-hidden="true" />
                      <span>Approx. students</span>
                    </dt>
                    <dd className="mt-1 text-base font-bold text-ink tabular-nums">
                      {item.studentCount.toLocaleString('en-IN')}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink-muted">Contact person</dt>
                    <dd className="mt-1 text-base font-bold text-ink">
                      {item.contactName}
                      <span className="block text-sm font-medium text-ink-muted">
                        {item.designation}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink-muted flex items-center gap-1.5">
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      <span>Mobile number</span>
                    </dt>
                    <dd className="mt-1 text-base font-bold text-ink tabular-nums">
                      +91 {item.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink-muted flex items-center gap-1.5">
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      <span>Email address</span>
                    </dt>
                    <dd className="mt-1 text-base font-bold text-ink break-all">
                      {item.email}
                    </dd>
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <dt className="font-semibold text-ink-muted">Classes selected</dt>
                    <dd className="mt-1 text-base font-bold text-ink">
                      {formatClassesLabel(item.classes)}
                    </dd>
                  </div>
                  {item.message && (
                    <div className="sm:col-span-2 lg:col-span-3 pt-2 border-t border-rule">
                      <dt className="font-semibold text-ink-muted">Message submitted</dt>
                      <dd className="mt-1 text-base text-ink whitespace-pre-wrap">
                        {item.message}
                      </dd>
                    </div>
                  )}
                </dl>

                <p className="text-xs sm:text-sm text-ink-muted">
                  This is a read-only view of your confirmed registration. To update any school details or programs, please message our partnerships team on WhatsApp.
                </p>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
