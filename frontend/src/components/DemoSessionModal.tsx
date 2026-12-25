import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  MessageCircle,
  X,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { submitPublicEnquiry } from '../lib/db';
import {
  formatReadableError,
  isQuotaExceededError,
  normalizeIndianPhone,
} from '../lib/firebase';
import type { CourseItem } from '../types';
import {
  getBadgeClassName,
  getCourseBadges,
  getCourseGradeGroup,
  GRADE_GROUPS,
} from '../utils/courseMeta';

export interface DemoSessionRequest {
  course: CourseItem;
  defaultGrade?: string;
}

interface DemoSessionModalProps {
  request: DemoSessionRequest | null;
  onClose: () => void;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateAndTime(dateStr: string, timeStr: string): string {
  let dateLabel = dateStr;
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (!Number.isNaN(dt.getTime())) {
      dateLabel = dt.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  }

  let timeLabel = timeStr;
  const tParts = timeStr.split(':');
  if (tParts.length >= 2) {
    const h24 = Number(tParts[0]);
    const min = tParts[1].padStart(2, '0');
    if (Number.isFinite(h24)) {
      const period = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      timeLabel = `${h12}:${min} ${period}`;
    }
  }

  return `${dateLabel}, ${timeLabel}`;
}

function resolveDefaultGrade(course: CourseItem, requested?: string): string {
  if (requested && course.classes.includes(Number(requested))) {
    return String(requested);
  }
  const groupId = getCourseGradeGroup(course);
  const group = GRADE_GROUPS.find((g) => g.id === groupId);
  if (group) return group.defaultClass;
  if (course.classes.length > 0) return String(course.classes[0]);
  return '1';
}

interface FormErrors {
  parentName?: string;
  studentName?: string;
  phone?: string;
  preferredDate?: string;
  preferredTime?: string;
  consent?: string;
}

export function DemoSessionModal({ request, onClose }: DemoSessionModalProps) {
  const course = request?.course || null;
  const badges = useMemo(() => (course ? getCourseBadges(course) : []), [course]);
  const gradeOptions = useMemo(() => {
    if (!course) return [];
    const sorted = [...course.classes].sort((a, b) => a - b);
    return sorted.length > 0 ? sorted : [1, 2, 3, 4, 5, 6, 7, 8, 9];
  }, [course]);

  const [grade, setGrade] = useState('1');
  const [parentName, setParentName] = useState('');
  const [studentName, setStudentName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const parentInputRef = useRef<HTMLInputElement | null>(null);
  const todayIso = useMemo(() => getTodayIsoDate(), []);

  useEffect(() => {
    if (!request) return;
    setGrade(resolveDefaultGrade(request.course, request.defaultGrade));
    setParentName('');
    setStudentName('');
    setPhone('');
    setPreferredDate('');
    setPreferredTime('');
    setConsent(false);
    setErrors({});
    setIsSubmitting(false);
    setSubmitError(null);
    setSubmitted(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      parentInputRef.current?.focus();
    }, 40);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [request, onClose]);

  if (!request || !course) return null;

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!parentName.trim() || parentName.trim().length < 2) {
      next.parentName = 'Please enter parent or guardian name.';
    }
    if (!studentName.trim() || studentName.trim().length < 2) {
      next.studentName = 'Please enter student name.';
    }
    const cleanPhone = normalizeIndianPhone(phone);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      next.phone = 'Enter a valid 10-digit Indian mobile number (starts with 6–9).';
    }
    if (!preferredDate) {
      next.preferredDate = 'Please select a preferred date.';
    } else if (preferredDate < todayIso) {
      next.preferredDate = 'Please choose today or a future date.';
    }
    if (!preferredTime) {
      next.preferredTime = 'Please select a preferred time.';
    }
    if (!consent) {
      next.consent = 'Please confirm that we may contact you to confirm the demo.';
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    const keys = Object.keys(nextErrors) as (keyof FormErrors)[];
    if (keys.length > 0) {
      const idMap: Record<keyof FormErrors, string> = {
        parentName: 'demo-parent-name',
        studentName: 'demo-student-name',
        phone: 'demo-mobile',
        preferredDate: 'demo-date',
        preferredTime: 'demo-time',
        consent: 'demo-consent',
      };
      requestAnimationFrame(() => document.getElementById(idMap[keys[0]])?.focus());
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    const formattedSchedule = formatDateAndTime(preferredDate, preferredTime);

    try {
      await submitPublicEnquiry({
        childName: studentName.trim(),
        childClass: grade,
        courseSlug: course.slug,
        courseTitle: course.title,
        parentName: parentName.trim(),
        phone: normalizeIndianPhone(phone),
        email: '',
        preferredBatchTime: formattedSchedule,
        message: `Demo session request for ${course.title} (${course.classRange}). Preferred date & time: ${formattedSchedule}.`,
        consent: true,
        enquiryType: 'Demo',
      });
      setSubmitted(true);
    } catch (error) {
      const detail = formatReadableError(error);
      setSubmitError(
        isQuotaExceededError(error)
          ? `Our booking service has reached its daily limit (${detail}). Please message us on WhatsApp or call us.`
          : `Could not book your demo session: ${detail}`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formattedSlot =
    preferredDate && preferredTime ? formatDateAndTime(preferredDate, preferredTime) : '';
  const cleanPhone = normalizeIndianPhone(phone);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-ink/55 backdrop-blur-sm"
      />

      <div className="relative z-10 w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-surface border border-rule shadow-soft menu-open-anim">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 px-5 py-4 sm:px-6 bg-surface border-b border-rule">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-accent-text">
              <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Demo Session</span>
            </p>
            <h2
              id="demo-modal-title"
              className="mt-1 font-[var(--font-heading)] text-xl sm:text-2xl font-bold text-primary leading-tight"
            >
              Book a Demo Session
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close demo session form"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rule text-ink-muted hover:text-ink hover:bg-tint shrink-0 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {submitted ? (
            <div className="space-y-5" role="status" aria-live="polite">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-7 w-7 text-success-dark shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="inline-flex items-center gap-1.5 mb-1.5 px-2.5 py-0.5 rounded-lg bg-accent-tint border border-accent-border text-accent-text text-xs font-bold">
                    Demo
                  </span>
                  <h3 className="text-xl font-bold text-primary leading-tight">
                    Demo session request received!
                  </h3>
                  <p className="mt-1.5 text-sm sm:text-base text-ink-muted leading-relaxed">
                    We have noted your demo request for{' '}
                    <strong className="text-ink">{studentName.trim()}</strong> (Grade {grade}) in{' '}
                    <strong className="text-ink">{course.title}</strong>. Our team will confirm your slot soon.
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-tint border border-rule p-4 text-sm">
                <div>
                  <dt className="font-semibold text-ink-muted">Course</dt>
                  <dd className="mt-0.5 font-bold text-ink">{course.title}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-muted">Grade</dt>
                  <dd className="mt-0.5 font-bold text-ink">Grade {grade}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-muted">Parent</dt>
                  <dd className="mt-0.5 font-bold text-ink">{parentName.trim()}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-muted">Mobile</dt>
                  <dd className="mt-0.5 font-bold text-ink tabular-nums">+91 {cleanPhone}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-semibold text-ink-muted">Preferred date &amp; time</dt>
                  <dd className="mt-0.5 font-bold text-ink">{formattedSlot}</dd>
                </div>
              </dl>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={buildWhatsAppUrl(
                    `Hello Topper Shiksha, I booked a Demo Session for ${studentName.trim()} (Grade ${grade}) for ${course.title} (${course.classRange}). Preferred slot: ${formattedSlot}. Parent: ${parentName.trim()}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-whatsapp flex-1 min-h-[46px] text-sm"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Confirm on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-secondary min-h-[46px] px-5 text-sm"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Pre-filled Course & Grade */}
              <div className="rounded-xl bg-tint border border-rule p-4 space-y-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                    Selected course
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <p className="text-base font-bold text-primary leading-snug">{course.title}</p>
                    {badges.map((badge) => (
                      <span
                        key={badge}
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide ${getBadgeClassName(badge)}`}
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="demo-grade"
                    className="block text-xs font-bold uppercase tracking-wide text-ink-muted mb-1"
                  >
                    Grade (pre-filled for {course.classRange})
                  </label>
                  <select
                    id="demo-grade"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg border border-rule bg-surface text-ink text-sm font-semibold focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    {gradeOptions.map((num) => (
                      <option key={num} value={String(num)}>
                        Grade {num}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="demo-parent-name"
                    className="block text-sm font-semibold text-ink mb-1.5"
                  >
                    Parent name <span className="text-error">*</span>
                  </label>
                  <input
                    ref={parentInputRef}
                    id="demo-parent-name"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g., Priya Nair"
                    value={parentName}
                    onChange={(e) => {
                      setParentName(e.target.value);
                      if (errors.parentName) setErrors((p) => ({ ...p, parentName: undefined }));
                    }}
                    aria-invalid={Boolean(errors.parentName)}
                    className={`w-full min-h-[46px] px-3.5 rounded-lg border bg-background text-ink placeholder:text-ink-muted/75 text-base focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.parentName ? 'border-error' : 'border-rule focus:border-primary'
                    }`}
                  />
                  {errors.parentName && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.parentName}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="demo-student-name"
                    className="block text-sm font-semibold text-ink mb-1.5"
                  >
                    Student name <span className="text-error">*</span>
                  </label>
                  <input
                    id="demo-student-name"
                    type="text"
                    autoComplete="given-name"
                    placeholder="e.g., Aarav"
                    value={studentName}
                    onChange={(e) => {
                      setStudentName(e.target.value);
                      if (errors.studentName) setErrors((p) => ({ ...p, studentName: undefined }));
                    }}
                    aria-invalid={Boolean(errors.studentName)}
                    className={`w-full min-h-[46px] px-3.5 rounded-lg border bg-background text-ink placeholder:text-ink-muted/75 text-base focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.studentName ? 'border-error' : 'border-rule focus:border-primary'
                    }`}
                  />
                  {errors.studentName && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.studentName}</span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="demo-mobile"
                  className="block text-sm font-semibold text-ink mb-1.5"
                >
                  Mobile number <span className="text-error">*</span>
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-rule bg-tint text-ink font-semibold text-sm tabular-nums">
                    +91
                  </span>
                  <input
                    id="demo-mobile"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setPhone(digits);
                      if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    aria-invalid={Boolean(errors.phone)}
                    className={`w-full min-h-[46px] px-3.5 rounded-r-lg border bg-background text-ink placeholder:text-ink-muted/75 text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.phone ? 'border-error' : 'border-rule focus:border-primary'
                    }`}
                  />
                </div>
                {errors.phone && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.phone}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="demo-date"
                    className="block text-sm font-semibold text-ink mb-1.5"
                  >
                    Preferred date <span className="text-error">*</span>
                  </label>
                  <input
                    id="demo-date"
                    type="date"
                    min={todayIso}
                    value={preferredDate}
                    onChange={(e) => {
                      setPreferredDate(e.target.value);
                      if (errors.preferredDate) setErrors((p) => ({ ...p, preferredDate: undefined }));
                    }}
                    aria-invalid={Boolean(errors.preferredDate)}
                    className={`w-full min-h-[46px] px-3.5 rounded-lg border bg-background text-ink text-base focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.preferredDate ? 'border-error' : 'border-rule focus:border-primary'
                    }`}
                  />
                  {errors.preferredDate && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.preferredDate}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="demo-time"
                    className="block text-sm font-semibold text-ink mb-1.5"
                  >
                    Preferred time <span className="text-error">*</span>
                  </label>
                  <input
                    id="demo-time"
                    type="time"
                    value={preferredTime}
                    onChange={(e) => {
                      setPreferredTime(e.target.value);
                      if (errors.preferredTime) setErrors((p) => ({ ...p, preferredTime: undefined }));
                    }}
                    aria-invalid={Boolean(errors.preferredTime)}
                    className={`w-full min-h-[46px] px-3.5 rounded-lg border bg-background text-ink text-base focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.preferredTime ? 'border-error' : 'border-rule focus:border-primary'
                    }`}
                  />
                  {errors.preferredTime && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.preferredTime}</span>
                    </p>
                  )}
                </div>
              </div>

              <label
                htmlFor="demo-consent"
                className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                  errors.consent
                    ? 'border-error bg-error/5'
                    : 'border-rule bg-background hover:bg-tint/50'
                }`}
              >
                <input
                  id="demo-consent"
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    if (errors.consent) setErrors((p) => ({ ...p, consent: undefined }));
                  }}
                  aria-invalid={Boolean(errors.consent)}
                  className="mt-0.5 h-4 w-4 rounded border-rule accent-primary shrink-0"
                />
                <span className="text-xs sm:text-sm text-ink leading-snug">
                  I agree to be contacted by Topper Shiksha via phone or WhatsApp to confirm this demo session.{' '}
                  <span className="text-error font-semibold">*</span>
                </span>
              </label>
              {errors.consent && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.consent}</span>
                </p>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg bg-error/10 border border-error/40 p-3.5 flex items-start gap-2.5 text-sm text-error font-semibold"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="pt-1 flex flex-col-reverse sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="btn-secondary min-h-[46px] px-5 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary flex-1 min-h-[46px] px-5 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isSubmitting ? 'Booking...' : 'Book a Demo Session'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
