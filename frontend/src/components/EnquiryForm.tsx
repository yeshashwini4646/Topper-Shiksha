import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  CLASS_OPTIONS,
} from '../data/siteData';
import type { EnquiryType } from '../types';
import { usePublicData } from '../contexts/PublicDataContext';
import { submitPublicEnquiry } from '../lib/db';
import {
  formatReadableError,
  isQuotaExceededError,
  normalizeIndianPhone,
} from '../lib/firebase';
import {
  COURSE_MODE_DISPLAY,
  COURSE_SESSIONS_LABEL,
  getAgeGroupLabel,
  getCourseGradeGroup,
  GRADE_GROUPS,
} from '../utils/courseMeta';

interface EnquiryFormProps {
  preselectedCourseSlug?: string;
  preselectedClass?: string;
  preselectedKitName?: string;
  enquiryType?: EnquiryType;
  heading?: string;
  subtext?: string;
  submitLabel?: string;
  onSuccess?: () => void;
}

const BATCH_TIME_OPTIONS = [
  'Weekday evenings (4:30 PM – 6:30 PM)',
  'Weekend mornings (9:30 AM – 12:00 PM)',
  'Weekend afternoons (2:00 PM – 5:00 PM)',
  'Flexible / Not sure yet',
] as const;

interface FormState {
  // Step 1
  childName: string;
  childClass: string;
  courseSlug: string;
  kitName: string;
  // Step 2
  parentName: string;
  phone: string;
  email: string;
  preferredBatchTime: string;
  message: string;
  consent: boolean;
}

interface FormErrors {
  childName?: string;
  childClass?: string;
  courseSlug?: string;
  parentName?: string;
  phone?: string;
  email?: string;
  preferredBatchTime?: string;
  consent?: string;
}

function getCourseLabel(
  slug: string,
  courses: { slug: string; title: string }[],
  kitName?: string
): string {
  const cleanKit = kitName?.trim() || '';
  if (slug === 'summer-camp') return 'Summer Camp (All tracks)';
  if (slug === 'robotics-kit') {
    return cleanKit.length >= 2 ? cleanKit : 'Robotics Kit';
  }
  const found = courses.find((c) => c.slug === slug);
  if (found) return found.title;
  const fallback = slug || cleanKit || 'General Enquiry';
  return fallback.length >= 2 ? fallback : 'General Enquiry';
}

export function EnquiryForm({
  preselectedCourseSlug = '',
  preselectedClass = '',
  preselectedKitName = '',
  enquiryType = 'General',
  heading = 'Send a quick enquiry',
  subtext = 'Two quick steps to get matching batch timings.',
  submitLabel = 'Submit enquiry',
  onSuccess,
}: EnquiryFormProps) {
  const isDemo = enquiryType === 'Demo' || enquiryType === 'Free trial';
  const { courses } = usePublicData();
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState<FormState>({
    childName: '',
    childClass: preselectedClass || '',
    courseSlug: preselectedCourseSlug || (preselectedKitName ? 'robotics-kit' : ''),
    kitName: preselectedKitName || '',
    parentName: '',
    phone: '',
    email: '',
    preferredBatchTime: '',
    message: '',
    consent: false,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (preselectedCourseSlug) {
      setForm((prev) => ({ ...prev, courseSlug: preselectedCourseSlug }));
    }
  }, [preselectedCourseSlug]);

  useEffect(() => {
    if (preselectedClass) {
      setForm((prev) => ({ ...prev, childClass: preselectedClass }));
    }
  }, [preselectedClass]);

  useEffect(() => {
    if (preselectedKitName) {
      setForm((prev) => ({
        ...prev,
        kitName: preselectedKitName,
        courseSlug: prev.courseSlug || 'robotics-kit',
      }));
    }
  }, [preselectedKitName]);

  const focusFirstError = (fieldIds: (keyof FormErrors)[]) => {
    const idMap: Record<keyof FormErrors, string> = {
      childName: 'enquiry-child-name',
      childClass: 'enquiry-class',
      courseSlug: 'enquiry-course',
      parentName: 'enquiry-parent-name',
      phone: 'enquiry-phone',
      email: 'enquiry-email',
      preferredBatchTime: 'enquiry-batch-time',
      consent: 'enquiry-consent',
    };
    const firstKey = fieldIds[0];
    if (!firstKey) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(idMap[firstKey]);
      el?.focus();
    });
  };

  const validateStep1 = (): FormErrors => {
    const next: FormErrors = {};
    if (!form.childName.trim() || form.childName.trim().length < 2) {
      next.childName = 'Please enter your child’s name.';
    }
    if (!form.childClass) {
      next.childClass = 'Please select your child’s current class.';
    }
    if (!form.courseSlug && !form.kitName.trim()) {
      next.courseSlug = 'Please choose a course of interest.';
    }
    return next;
  };

  const validateStep2 = (): FormErrors => {
    const next: FormErrors = {};
    if (!form.parentName.trim() || form.parentName.trim().length < 2) {
      next.parentName = 'Please enter the parent or guardian name.';
    }
    const cleanPhoneVal = normalizeIndianPhone(form.phone);
    if (!/^[6-9]\d{9}$/.test(cleanPhoneVal)) {
      next.phone = 'Enter a valid 10-digit Indian mobile number (starts with 6–9).';
    }
    const trimmedEmail = form.email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Enter a valid email address or leave this field blank.';
    }
    if (!form.preferredBatchTime) {
      next.preferredBatchTime = 'Please pick a preferred batch time.';
    }
    if (!form.consent) {
      next.consent = 'Please confirm that we may contact you about this enquiry.';
    }
    return next;
  };

  const handleNext = () => {
    const stepErrors = validateStep1();
    setErrors((prev) => ({
      ...prev,
      childName: stepErrors.childName,
      childClass: stepErrors.childClass,
      courseSlug: stepErrors.courseSlug,
    }));
    const keys = Object.keys(stepErrors) as (keyof FormErrors)[];
    if (keys.length > 0) {
      focusFirstError(keys);
      return;
    }
    setStep(2);
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleBack = () => {
    // Preserve all Step 1 and Step 2 field entries when moving back
    setStep(1);
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      handleNext();
      return;
    }

    const validationErrors = validateStep2();
    setErrors(validationErrors);
    const keys = Object.keys(validationErrors) as (keyof FormErrors)[];
    if (keys.length > 0) {
      focusFirstError(keys);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    const cleanKitName = form.kitName.trim();
    const resolvedSlug = form.courseSlug || (cleanKitName ? 'robotics-kit' : 'general');
    const resolvedTitle = getCourseLabel(resolvedSlug, courses, cleanKitName);

    try {
      await submitPublicEnquiry({
        childName: form.childName.trim(),
        childClass: form.childClass,
        courseSlug: resolvedSlug,
        courseTitle: resolvedTitle,
        kitName: cleanKitName || undefined,
        parentName: form.parentName.trim(),
        phone: normalizeIndianPhone(form.phone),
        email: form.email.trim(),
        preferredBatchTime: form.preferredBatchTime,
        message: form.message.trim(),
        consent: form.consent,
        enquiryType: isDemo ? 'Demo' : 'General',
      });
      setSubmitted(true);
      onSuccess?.();
    } catch (error) {
      const detail = formatReadableError(error);
      setSubmitError(
        isQuotaExceededError(error)
          ? `Our enquiry service has reached its daily limit (${detail}). Please message us directly on WhatsApp or call us.`
          : `Could not save your enquiry: ${detail}`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const cleanKitName = form.kitName.trim();
  const courseTitle = getCourseLabel(form.courseSlug || (cleanKitName ? 'robotics-kit' : ''), courses, cleanKitName);
  const selectedCourse = courses.find((c) => c.slug === form.courseSlug) || null;
  const selectedCourseAge = selectedCourse
    ? getAgeGroupLabel(selectedCourse.classes, selectedCourse.classRange)
    : '';

  if (submitted) {
    const kitNote = cleanKitName && courseTitle !== cleanKitName ? ` (Kit: ${cleanKitName})` : '';
    const waText = isDemo
      ? `Hello Topper Shiksha, I just booked a Demo class for ${form.childName.trim()} (Grade ${
          form.childClass
        }) for ${courseTitle}${kitNote}${selectedCourseAge ? ` (${selectedCourseAge})` : ''}. Preferred batch: ${form.preferredBatchTime}. Parent: ${form.parentName.trim()}.`
      : `Hello Topper Shiksha, I just submitted an enquiry for ${form.childName.trim()} (Grade ${
          form.childClass
        }) for ${courseTitle}${kitNote}${selectedCourseAge ? ` (${selectedCourseAge})` : ''}. Preferred batch: ${form.preferredBatchTime}. Parent: ${form.parentName.trim()}.`;

    return (
      <div
        className="rounded-2xl bg-surface border border-accent-border p-6 sm:p-8 shadow-soft"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-start gap-4">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-success-tint border border-accent-border text-success-dark shrink-0">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            {isDemo && (
              <p className="inline-flex items-center gap-1.5 mb-2 px-2.5 py-1 rounded-lg bg-accent-tint border border-accent-border text-accent-text text-xs font-bold">
                <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Demo</span>
              </p>
            )}
            <h3 className="text-2xl font-bold text-primary leading-tight">
              {isDemo ? 'Demo request received!' : 'Enquiry received — thank you!'}
            </h3>
            <p className="mt-2 text-base text-ink-muted leading-relaxed">
              {isDemo ? 'We have reserved your Demo request for ' : 'We have noted the request for '}
              <strong className="text-ink">{form.childName.trim()}</strong> (Grade{' '}
              <strong className="text-ink">{form.childClass}</strong>) for{' '}
              <strong className="text-ink">{courseTitle}</strong>. Our team will confirm your slot shortly.
            </p>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-tint border border-rule p-4 text-sm">
          <div>
            <dt className="font-semibold text-ink-muted">Parent / Guardian</dt>
            <dd className="mt-0.5 text-base font-bold text-ink">{form.parentName.trim()}</dd>
          </div>
          <div>
            <dt className="font-semibold text-ink-muted">Mobile number</dt>
            <dd className="mt-0.5 text-base font-bold text-ink tabular-nums">
              +91 {normalizeIndianPhone(form.phone)}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-semibold text-ink-muted">Preferred batch time</dt>
            <dd className="mt-0.5 text-base font-bold text-ink">{form.preferredBatchTime}</dd>
          </div>
        </dl>

        <ol className="mt-6 space-y-3 border-t border-rule pt-6 text-base text-ink">
          <li className="flex gap-3">
            <span className="font-bold text-success-dark tabular-nums">1.</span>
            <span>Our counsellor calls or messages +91 {normalizeIndianPhone(form.phone)}.</span>
          </li>
          <li className="flex gap-3">
            <span className="font-bold text-success-dark tabular-nums">2.</span>
            <span>We share matching batch timings and exact fee details.</span>
          </li>
          <li className="flex gap-3">
            <span className="font-bold text-success-dark tabular-nums">3.</span>
            <span>Confirm your child’s seat once you are comfortable with the plan.</span>
          </li>
        </ol>

        <div className="mt-8 flex flex-col sm:flex-row gap-4">
          <a
            href={buildWhatsAppUrl(waText)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp min-h-[52px]"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>Chat on WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setStep(1);
              setErrors({});
              setForm({
                childName: '',
                childClass: preselectedClass || '',
                courseSlug: preselectedCourseSlug || (preselectedKitName ? 'robotics-kit' : ''),
                kitName: preselectedKitName || '',
                parentName: '',
                phone: '',
                email: '',
                preferredBatchTime: '',
                message: '',
                consent: false,
              });
            }}
            className="btn-secondary min-h-[52px]"
          >
            Send another enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl bg-surface border border-rule p-6 sm:p-8 shadow-soft"
    >
      {isDemo && (
        <p className="inline-flex items-center gap-1.5 mb-3 px-3 py-1 rounded-lg bg-accent-tint border border-accent-border text-accent-text text-xs font-bold">
          <CalendarCheck className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
          <span>Demo booking</span>
        </p>
      )}
      {heading && (
        <h3 className="text-2xl font-bold text-primary leading-tight">{heading}</h3>
      )}
      {subtext && (
        <p className="mt-2 text-base text-ink-muted leading-relaxed">{subtext}</p>
      )}

      {/* Progress indicator */}
      <div className="mt-6 pb-6 border-b border-rule" aria-label="Enquiry form progress">
        <div className="flex items-center justify-between text-sm font-semibold mb-3">
          <span className="text-primary">Step {step} of 2</span>
          <span className="text-ink-muted">
            {step === 1 ? 'Student details' : 'Parent & batch details'}
          </span>
        </div>

        <ol className="flex items-center gap-3">
          <li className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold tabular-nums transition-colors ${
                step === 2
                  ? 'bg-success text-on-accent'
                  : 'bg-primary text-white'
              }`}
              aria-current={step === 1 ? 'step' : undefined}
            >
              {step === 2 ? <Check className="h-4 w-4" aria-hidden="true" /> : '1'}
            </span>
            <span className={`text-sm font-semibold ${step === 1 ? 'text-ink' : 'text-ink-muted'}`}>
              Child
            </span>
          </li>

          <li
            aria-hidden="true"
            className="flex-1 h-1.5 rounded-lg bg-tint border border-rule overflow-hidden"
          >
            <div
              className={`h-full rounded-lg bg-primary transition-all duration-200 ${
                step === 2 ? 'w-full' : 'w-1/2'
              }`}
            />
          </li>

          <li className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold tabular-nums transition-colors ${
                step === 2
                  ? 'bg-primary text-white'
                  : 'bg-tint text-ink-muted border border-rule'
              }`}
              aria-current={step === 2 ? 'step' : undefined}
            >
              2
            </span>
            <span className={`text-sm font-semibold ${step === 2 ? 'text-ink' : 'text-ink-muted'}`}>
              Parent
            </span>
          </li>
        </ol>
      </div>

      {step === 1 ? (
        <div className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="enquiry-child-name"
              className="block text-sm font-semibold text-ink mb-2"
            >
              Child’s name <span className="text-error">*</span>
            </label>
            <input
              id="enquiry-child-name"
              type="text"
              autoComplete="given-name"
              placeholder="e.g., Aarav Sharma"
              value={form.childName}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, childName: e.target.value }));
                if (errors.childName) setErrors((prev) => ({ ...prev, childName: undefined }));
              }}
              aria-invalid={Boolean(errors.childName)}
              aria-describedby={errors.childName ? 'err-child-name' : undefined}
              className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 ${
                errors.childName
                  ? 'border-error bg-error/[0.03] focus:border-error focus:ring-error/20'
                  : 'border-rule focus:border-primary focus:ring-primary/25'
              }`}
            />
            {errors.childName && (
              <p id="err-child-name" role="alert" className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-error/[0.08] px-2.5 py-1 text-sm text-error font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errors.childName}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="enquiry-class"
              className="block text-sm font-semibold text-ink mb-2"
            >
              Child’s grade <span className="text-error">*</span>
            </label>
            <select
              id="enquiry-class"
              value={form.childClass}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, childClass: e.target.value }));
                if (errors.childClass) setErrors((prev) => ({ ...prev, childClass: undefined }));
              }}
              aria-invalid={Boolean(errors.childClass)}
              aria-describedby={errors.childClass ? 'err-class' : undefined}
              className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background text-base transition-colors focus:outline-none focus:ring-2 ${
                errors.childClass
                  ? 'border-error bg-error/[0.03] focus:border-error focus:ring-error/20'
                  : 'border-rule focus:border-primary focus:ring-primary/25'
              }`}
            >
              <option value="">Select grade</option>
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls.value} value={String(cls.value)}>
                  {cls.label}
                </option>
              ))}
            </select>
            {errors.childClass && (
              <p id="err-class" role="alert" className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-error/[0.08] px-2.5 py-1 text-sm text-error font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errors.childClass}</span>
              </p>
            )}
          </div>

          {(form.kitName || preselectedKitName) && (
            <div>
              <label
                htmlFor="enquiry-kit-name"
                className="block text-sm font-semibold text-ink mb-2"
              >
                Selected robotics kit / category
              </label>
              <input
                id="enquiry-kit-name"
                type="text"
                maxLength={120}
                value={form.kitName}
                onChange={(e) => {
                  const next = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    kitName: next,
                    courseSlug: next.trim() && !prev.courseSlug ? 'robotics-kit' : prev.courseSlug,
                  }));
                }}
                placeholder="Kit or category name"
                className="w-full min-h-[52px] px-4 rounded-lg border border-primary/50 bg-background text-ink placeholder:text-ink-muted/75 text-base font-semibold focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="enquiry-course"
              className="block text-sm font-semibold text-ink mb-2"
            >
              Course interest {!form.kitName.trim() && <span className="text-error">*</span>}
            </label>
            <select
              id="enquiry-course"
              value={form.courseSlug}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, courseSlug: e.target.value }));
                if (errors.courseSlug) setErrors((prev) => ({ ...prev, courseSlug: undefined }));
              }}
              aria-invalid={Boolean(errors.courseSlug)}
              aria-describedby={errors.courseSlug ? 'err-course' : undefined}
              className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background text-base transition-colors focus:outline-none focus:ring-2 ${
                errors.courseSlug
                  ? 'border-error bg-error/[0.03] focus:border-error focus:ring-error/20'
                  : 'border-rule focus:border-primary focus:ring-primary/25'
              }`}
            >
              <option value="">Choose a course</option>
              {(form.kitName.trim() || form.courseSlug === 'robotics-kit') && (
                <option value="robotics-kit">
                  Robotics Kit{form.kitName.trim() ? `: ${form.kitName.trim()}` : ''}
                </option>
              )}
              {GRADE_GROUPS.map((group) => {
                const groupCourses = courses.filter((c) => getCourseGradeGroup(c) === group.id);
                if (groupCourses.length === 0) return null;
                return (
                  <optgroup key={group.id} label={group.label}>
                    {groupCourses.map((course) => (
                      <option key={course.slug} value={course.slug}>
                        {course.title}
                      </option>
                    ))}
                  </optgroup>
                );
              })}
              {courses
                .filter((c) => !getCourseGradeGroup(c))
                .map((course) => (
                  <option key={course.slug} value={course.slug}>
                    {course.title} ({course.classRange})
                  </option>
                ))}
              <option value="summer-camp">Summer Camp (All tracks)</option>
            </select>
            {errors.courseSlug && (
              <p id="err-course" role="alert" className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-error/[0.08] px-2.5 py-1 text-sm text-error font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errors.courseSlug}</span>
              </p>
            )}
            {selectedCourse && (
              <div className="mt-3 rounded-lg bg-tint border border-rule px-4 py-3 text-sm">
                <p className="font-semibold text-ink tabular-nums">
                  {selectedCourse.classRange}
                  {selectedCourseAge ? ` · ${selectedCourseAge}` : ''}
                </p>
                <p className="mt-1 text-ink-muted leading-snug tabular-nums">
                  {COURSE_SESSIONS_LABEL} · {COURSE_MODE_DISPLAY}
                </p>
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary min-h-[52px] px-6"
            >
              <span>Continue to Step 2</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {/* Compact summary of Step 1 entries */}
          <div className="rounded-lg bg-tint border border-rule px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-ink">
              <strong className="font-bold">{form.childName.trim()}</strong>
              <span aria-hidden="true" className="mx-2 text-ink-muted">·</span>
              <span>Grade {form.childClass}</span>
              <span aria-hidden="true" className="mx-2 text-ink-muted">·</span>
              <span className="font-semibold text-primary">{courseTitle}</span>
            </p>
            <button
              type="button"
              onClick={handleBack}
              className="text-sm font-semibold text-primary underline underline-offset-4 hover:text-primary-hover min-h-[32px] rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
            >
              Edit
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label
                htmlFor="enquiry-parent-name"
                className="block text-sm font-semibold text-ink mb-2"
              >
                Parent / Guardian name <span className="text-error">*</span>
              </label>
              <input
                id="enquiry-parent-name"
                type="text"
                autoComplete="name"
                placeholder="e.g., Priya Nair"
                value={form.parentName}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, parentName: e.target.value }));
                  if (errors.parentName) setErrors((prev) => ({ ...prev, parentName: undefined }));
                }}
                aria-invalid={Boolean(errors.parentName)}
                aria-describedby={errors.parentName ? 'err-parent-name' : undefined}
                className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 ${
                  errors.parentName
                    ? 'border-error bg-error/[0.03] focus:border-error focus:ring-error/20'
                    : 'border-rule focus:border-primary focus:ring-primary/25'
                }`}
              />
              {errors.parentName && (
                <p id="err-parent-name" role="alert" className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-error/[0.08] px-2.5 py-1 text-sm text-error font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errors.parentName}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="enquiry-phone"
                className="block text-sm font-semibold text-ink mb-2"
              >
                Indian mobile number <span className="text-error">*</span>
              </label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-rule bg-tint text-ink font-semibold text-base tabular-nums">
                  +91
                </span>
                <input
                  id="enquiry-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  placeholder="9876543210"
                  value={form.phone}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setForm((prev) => ({ ...prev, phone: digits }));
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'err-phone' : undefined}
                  className={`w-full min-h-[52px] px-4 rounded-r-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base tabular-nums transition-colors focus:outline-none focus:ring-2 ${
                    errors.phone
                      ? 'border-error bg-error/[0.03] focus:border-error focus:ring-error/20'
                      : 'border-rule focus:border-primary focus:ring-primary/25'
                  }`}
                />
              </div>
              {errors.phone && (
                <p id="err-phone" role="alert" className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-error/[0.08] px-2.5 py-1 text-sm text-error font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errors.phone}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="enquiry-email"
                className="block text-sm font-semibold text-ink mb-2"
              >
                Email <span className="text-ink-muted font-normal">(optional)</span>
              </label>
              <input
                id="enquiry-email"
                type="email"
                autoComplete="email"
                placeholder="parent@example.com"
                value={form.email}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, email: e.target.value }));
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'err-email' : undefined}
                className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 ${
                  errors.email
                    ? 'border-error bg-error/[0.03] focus:border-error focus:ring-error/20'
                    : 'border-rule focus:border-primary focus:ring-primary/25'
                }`}
              />
              {errors.email && (
                <p id="err-email" role="alert" className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-error/[0.08] px-2.5 py-1 text-sm text-error font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errors.email}</span>
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="enquiry-batch-time"
                className="block text-sm font-semibold text-ink mb-2"
              >
                Preferred batch time <span className="text-error">*</span>
              </label>
              <select
                id="enquiry-batch-time"
                value={form.preferredBatchTime}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, preferredBatchTime: e.target.value }));
                  if (errors.preferredBatchTime) {
                    setErrors((prev) => ({ ...prev, preferredBatchTime: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.preferredBatchTime)}
                aria-describedby={errors.preferredBatchTime ? 'err-batch-time' : undefined}
                className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background text-base transition-colors focus:outline-none focus:ring-2 ${
                  errors.preferredBatchTime
                    ? 'border-error bg-error/[0.03] focus:border-error focus:ring-error/20'
                    : 'border-rule focus:border-primary focus:ring-primary/25'
                }`}
              >
                <option value="">Select preferred time</option>
                {BATCH_TIME_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {errors.preferredBatchTime && (
                <p id="err-batch-time" role="alert" className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-error/[0.08] px-2.5 py-1 text-sm text-error font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errors.preferredBatchTime}</span>
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="enquiry-message"
                className="block text-sm font-semibold text-ink mb-2"
              >
                Message <span className="text-ink-muted font-normal">(optional)</span>
              </label>
              <textarea
                id="enquiry-message"
                rows={3}
                placeholder={
                  selectedCourse
                    ? `Any questions about ${selectedCourse.title} syllabus, kits, or online/offline batches...`
                    : 'Any questions about syllabus, kits, or online/offline batches...'
                }
                value={form.message}
                onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
                className="w-full min-h-[104px] p-4 rounded-lg border border-rule text-ink bg-background placeholder:text-ink-muted/75 text-base resize-y transition-colors focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="enquiry-consent"
                className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                  errors.consent
                    ? 'border-error bg-error/5'
                    : 'border-rule bg-background hover:bg-tint/50'
                }`}
              >
                <input
                  id="enquiry-consent"
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, consent: e.target.checked }));
                    if (errors.consent) setErrors((prev) => ({ ...prev, consent: undefined }));
                  }}
                  aria-invalid={Boolean(errors.consent)}
                  aria-describedby={errors.consent ? 'err-consent' : undefined}
                  className="mt-1 h-5 w-5 rounded border-rule accent-primary shrink-0"
                />
                <span className="text-sm sm:text-base text-ink leading-snug">
                  I agree to be contacted by Topper Shiksha via phone call or WhatsApp about this enquiry.{' '}
                  <span className="text-error font-semibold">*</span>
                </span>
              </label>
              {errors.consent && (
                <p id="err-consent" role="alert" className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-error/[0.08] px-2.5 py-1 text-sm text-error font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errors.consent}</span>
                </p>
              )}
            </div>
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-lg bg-error/10 border border-error/40 p-4 flex items-start gap-3 text-sm text-error font-semibold"
            >
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center gap-4">
            <button
              type="button"
              onClick={handleBack}
              disabled={isSubmitting}
              className="btn-secondary min-h-[52px]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary min-h-[52px] flex-1 sm:flex-none px-6 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span>{isSubmitting ? 'Saving...' : submitLabel}</span>
              {!isSubmitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      )}

      <p className="mt-5 text-sm text-ink-muted">
        No spam calls. Your details are stored securely for our admissions team only.
      </p>
    </form>
  );
}
