import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  GraduationCap,
  MessageCircle,
} from 'lucide-react';
import { buildWhatsAppUrl, COURSES as FALLBACK_COURSES } from '../data/siteData';
import { usePublicData } from '../contexts/PublicDataContext';
import { submitTrainerRegistration } from '../lib/db';
import {
  formatReadableError,
  isQuotaExceededError,
  normalizeIndianPhone,
} from '../lib/firebase';
import {
  formatCourseTitleWithBadge,
  GRADE_GROUPS,
  isSchoolPartnershipCourse,
} from '../utils/courseMeta';
import { usePageSeo } from '../utils/seo';
import type { TrainerAvailability } from '../types';

interface TrainerRegistrationPageProps {
  onNavigate: (path: string) => void;
}

const AVAILABILITY_OPTIONS: TrainerAvailability[] = [
  'Weekdays',
  'Weekends',
  'Both Weekdays & Weekends',
  'Full-time',
  'Part-time / Hourly',
];

const GRADE_OPTIONS = GRADE_GROUPS.map((g) => g.label);

interface FormState {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  qualification: string;
  experienceYears: string;
  subjects: string[];
  gradesPreferred: string[];
  availability: TrainerAvailability | '';
  resumeUrl: string;
  message: string;
  consent: boolean;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const INITIAL_FORM: FormState = {
  fullName: '',
  phone: '',
  email: '',
  city: '',
  qualification: '',
  experienceYears: '',
  subjects: [],
  gradesPreferred: [],
  availability: '',
  resumeUrl: '',
  message: '',
  consent: false,
};

function isValidResumeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (!/^https:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function TrainerRegistrationPage({ onNavigate }: TrainerRegistrationPageProps) {
  usePageSeo({
    title: 'Trainer Registration – Join Topper Shiksha',
    description:
      'Apply to teach hands-on skill courses at Topper Shiksha across Grade 1 & 2, Grade 3–5, and Grade 6–9.',
  });

  const { courses, loading: coursesLoading } = usePublicData();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedData, setSubmittedData] = useState<{
    fullName: string;
    phone: string;
    email: string;
    city: string;
    qualification: string;
    experienceYears: number;
    subjects: string[];
    gradesPreferred: string[];
    availability: TrainerAvailability;
  } | null>(null);

  const submittingRef = useRef(false);

  const subjectOptions = useMemo(() => {
    const source = courses.length > 0 ? courses : FALLBACK_COURSES;
    const labels: string[] = [];
    const seen = new Set<string>();
    for (const c of source) {
      if (isSchoolPartnershipCourse(c)) continue;
      const clean = formatCourseTitleWithBadge(c).trim();
      if (!clean || seen.has(clean.toLowerCase())) continue;
      seen.add(clean.toLowerCase());
      labels.push(clean);
    }
    return labels;
  }, [courses]);

  const toggleSubject = (subject: string) => {
    setForm((prev) => {
      const exists = prev.subjects.includes(subject);
      const nextSubjects = exists
        ? prev.subjects.filter((s) => s !== subject)
        : [...prev.subjects, subject];
      return { ...prev, subjects: nextSubjects };
    });
    if (errors.subjects) setErrors((prev) => ({ ...prev, subjects: undefined }));
  };

  const toggleGrade = (gradeLabel: string) => {
    setForm((prev) => {
      const exists = prev.gradesPreferred.includes(gradeLabel);
      const nextGrades = exists
        ? prev.gradesPreferred.filter((g) => g !== gradeLabel)
        : [...prev.gradesPreferred, gradeLabel];
      return { ...prev, gradesPreferred: nextGrades };
    });
    if (errors.gradesPreferred) setErrors((prev) => ({ ...prev, gradesPreferred: undefined }));
  };

  const focusFirstError = (keys: (keyof FormState)[]) => {
    const idMap: Record<keyof FormState, string> = {
      fullName: 'trainer-full-name',
      phone: 'trainer-phone',
      email: 'trainer-email',
      city: 'trainer-city',
      qualification: 'trainer-qualification',
      experienceYears: 'trainer-experience',
      subjects: 'trainer-subjects-group',
      gradesPreferred: 'trainer-grades-group',
      availability: 'trainer-availability',
      resumeUrl: 'trainer-resume-url',
      message: 'trainer-message',
      consent: 'trainer-consent',
    };
    const first = keys[0];
    if (!first) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(idMap[first]);
      el?.focus();
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (form.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    const cleanPhoneVal = normalizeIndianPhone(form.phone);
    if (!/^[6-9]\d{9}$/.test(cleanPhoneVal)) {
      next.phone = 'Enter a valid 10-digit Indian mobile number (starts with 6–9).';
    }
    const trimmedEmail = form.email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Enter a valid email address.';
    }
    if (form.city.trim().length < 2) {
      next.city = 'Please enter your city.';
    }
    if (form.qualification.trim().length < 2) {
      next.qualification = 'Please enter your highest qualification.';
    }
    const expNum = Number(form.experienceYears);
    if (
      form.experienceYears.trim() === '' ||
      !Number.isFinite(expNum) ||
      expNum < 0 ||
      expNum > 50
    ) {
      next.experienceYears = 'Enter teaching or industry experience between 0 and 50 years.';
    }
    if (form.subjects.length === 0) {
      next.subjects = 'Please select at least one subject you can teach.';
    }
    if (form.gradesPreferred.length === 0) {
      next.gradesPreferred = 'Please select at least one preferred grade group.';
    }
    if (!form.availability || !AVAILABILITY_OPTIONS.includes(form.availability)) {
      next.availability = 'Please select your availability.';
    }
    const trimmedResume = form.resumeUrl.trim();
    if (!trimmedResume) {
      next.resumeUrl = 'Please paste your resume link (Google Drive or LinkedIn).';
    } else if (!isValidResumeUrl(trimmedResume)) {
      next.resumeUrl = 'Enter a valid https:// link (e.g., Google Drive or LinkedIn).';
    } else if (trimmedResume.length > 500) {
      next.resumeUrl = 'Resume link must be 500 characters or fewer.';
    }
    if (form.message.length > 1000) {
      next.message = 'Message must be 1,000 characters or fewer.';
    }
    if (!form.consent) {
      next.consent = 'Please agree to be contacted regarding your trainer application.';
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || isSubmitting) return;

    const validationErrors = validate();
    setErrors(validationErrors);
    const errorKeys = Object.keys(validationErrors) as (keyof FormState)[];
    if (errorKeys.length > 0) {
      focusFirstError(errorKeys);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    const normalizedPhone = normalizeIndianPhone(form.phone);
    const parsedExp = Math.round(Number(form.experienceYears) * 10) / 10;
    const availability = form.availability as TrainerAvailability;
    const selectedSubjects = [...form.subjects];
    const selectedGrades = [...form.gradesPreferred];

    try {
      await submitTrainerRegistration({
        fullName: form.fullName.trim(),
        phone: normalizedPhone,
        email: form.email.trim(),
        city: form.city.trim(),
        qualification: form.qualification.trim(),
        experienceYears: parsedExp,
        subjects: selectedSubjects,
        gradesPreferred: selectedGrades,
        availability,
        resumeUrl: form.resumeUrl.trim(),
        message: form.message.trim(),
        consent: true,
      });

      setSubmittedData({
        fullName: form.fullName.trim(),
        phone: normalizedPhone,
        email: form.email.trim(),
        city: form.city.trim(),
        qualification: form.qualification.trim(),
        experienceYears: parsedExp,
        subjects: selectedSubjects,
        gradesPreferred: selectedGrades,
        availability,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const detail = formatReadableError(error);
      setSubmitError(
        isQuotaExceededError(error)
          ? `Our registration service has reached its daily limit (${detail}). Please message us directly on WhatsApp or call us.`
          : `Could not submit your trainer registration: ${detail}`
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitError(null);
    setSubmittedData(null);
  };

  if (submittedData) {
    const waText = `Hi! I have submitted a Trainer Registration for Topper Shiksha.\n\nName: ${submittedData.fullName}\nCity: ${submittedData.city}\nQualification: ${submittedData.qualification}\nExperience: ${submittedData.experienceYears} years\nGrades: ${submittedData.gradesPreferred.join(', ')}\nAvailability: ${submittedData.availability}\nSubjects: ${submittedData.subjects.join(', ')}`;

    return (
      <div className="bg-background min-h-[75vh] py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto rounded-2xl bg-surface border border-rule p-8 sm:p-10 shadow-soft text-center">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-success-tint border border-success/40 text-success-dark mb-5">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-primary">
            Application received!
          </h1>
          <p className="mt-3 text-base sm:text-lg text-ink-muted leading-relaxed">
            Thank you, <strong className="text-ink">{submittedData.fullName}</strong>. Our academic team will review your profile and contact you on{' '}
            <strong className="text-ink tabular-nums">+91 {submittedData.phone}</strong> or{' '}
            <strong className="text-ink break-all">{submittedData.email}</strong>.
          </p>

          <dl className="mt-6 rounded-xl bg-tint border border-rule p-5 text-left text-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <dt className="font-semibold text-ink-muted">City</dt>
              <dd className="mt-0.5 font-bold text-ink">{submittedData.city}</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink-muted">Qualification</dt>
              <dd className="mt-0.5 font-bold text-ink">{submittedData.qualification}</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink-muted">Experience</dt>
              <dd className="mt-0.5 font-bold text-ink tabular-nums">
                {submittedData.experienceYears} {submittedData.experienceYears === 1 ? 'year' : 'years'}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-ink-muted">Availability</dt>
              <dd className="mt-0.5 font-bold text-ink">{submittedData.availability}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-semibold text-ink-muted">Preferred grades</dt>
              <dd className="mt-0.5 font-bold text-ink">{submittedData.gradesPreferred.join(', ')}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-semibold text-ink-muted">Subjects</dt>
              <dd className="mt-0.5 font-bold text-ink">{submittedData.subjects.join(', ')}</dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={buildWhatsAppUrl(waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp w-full sm:w-auto min-h-[48px] px-6"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              <span>Message on WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="btn-secondary w-full sm:w-auto min-h-[48px] px-6"
            >
              Back to Home
            </button>
          </div>

          <button
            type="button"
            onClick={resetForm}
            className="mt-5 text-sm font-semibold text-primary underline underline-offset-4 hover:text-ink cursor-pointer"
          >
            Submit another application
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background min-h-[75vh]">
      <section className="bg-tint border-b border-rule py-12 sm:py-16">
        <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline mb-4 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
          <p className="inline-flex items-center gap-2 text-sm font-bold text-accent-text uppercase tracking-wide">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            <span>Join Our Teaching Team</span>
          </p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-bold text-primary leading-tight">
            Trainer Registration
          </h1>
          <p className="mt-4 text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed">
            Share your experience, subjects, and availability to teach hands-on skill courses for Grade 1 to Grade 9 students with Topper Shiksha.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8">
          <form
            noValidate
            onSubmit={handleSubmit}
            className="rounded-2xl bg-surface border border-rule p-6 sm:p-8 lg:p-10 shadow-soft space-y-8"
          >
            {submitError && (
              <div
                role="alert"
                className="rounded-xl bg-error/10 border border-error/40 p-4 flex items-start gap-3 text-error"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm font-semibold">{submitError}</p>
              </div>
            )}

            {/* Personal details */}
            <fieldset className="space-y-5">
              <legend className="text-xl font-bold text-primary pb-2 border-b border-rule w-full">
                Personal details
              </legend>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label htmlFor="trainer-full-name" className="block text-sm font-semibold text-ink mb-1.5">
                    Full name <span className="text-error">*</span>
                  </label>
                  <input
                    id="trainer-full-name"
                    type="text"
                    required
                    maxLength={100}
                    value={form.fullName}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, fullName: e.target.value }));
                      if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                    }}
                    placeholder="Your full name"
                    className={`w-full min-h-[48px] px-4 rounded-lg border bg-background text-ink text-base ${
                      errors.fullName ? 'border-error' : 'border-rule'
                    }`}
                  />
                  {errors.fullName && (
                    <p className="mt-1.5 text-sm text-error font-medium">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="trainer-phone" className="block text-sm font-semibold text-ink mb-1.5">
                    Mobile number <span className="text-error">*</span>
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-rule bg-tint text-sm font-bold text-ink">
                      +91
                    </span>
                    <input
                      id="trainer-phone"
                      type="tel"
                      required
                      inputMode="numeric"
                      maxLength={14}
                      value={form.phone}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, phone: e.target.value }));
                        if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      placeholder="9876543210"
                      className={`w-full min-h-[48px] px-4 rounded-r-lg border bg-background text-ink text-base tabular-nums ${
                        errors.phone ? 'border-error' : 'border-rule'
                      }`}
                    />
                  </div>
                  {errors.phone && (
                    <p className="mt-1.5 text-sm text-error font-medium">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="trainer-email" className="block text-sm font-semibold text-ink mb-1.5">
                    Email address <span className="text-error">*</span>
                  </label>
                  <input
                    id="trainer-email"
                    type="email"
                    required
                    maxLength={160}
                    value={form.email}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, email: e.target.value }));
                      if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="you@example.com"
                    className={`w-full min-h-[48px] px-4 rounded-lg border bg-background text-ink text-base ${
                      errors.email ? 'border-error' : 'border-rule'
                    }`}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-sm text-error font-medium">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="trainer-city" className="block text-sm font-semibold text-ink mb-1.5">
                    City <span className="text-error">*</span>
                  </label>
                  <input
                    id="trainer-city"
                    type="text"
                    required
                    maxLength={100}
                    value={form.city}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, city: e.target.value }));
                      if (errors.city) setErrors((p) => ({ ...p, city: undefined }));
                    }}
                    placeholder="e.g., Bangalore"
                    className={`w-full min-h-[48px] px-4 rounded-lg border bg-background text-ink text-base ${
                      errors.city ? 'border-error' : 'border-rule'
                    }`}
                  />
                  {errors.city && (
                    <p className="mt-1.5 text-sm text-error font-medium">{errors.city}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="trainer-qualification" className="block text-sm font-semibold text-ink mb-1.5">
                    Qualification <span className="text-error">*</span>
                  </label>
                  <input
                    id="trainer-qualification"
                    type="text"
                    required
                    maxLength={120}
                    value={form.qualification}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, qualification: e.target.value }));
                      if (errors.qualification) setErrors((p) => ({ ...p, qualification: undefined }));
                    }}
                    placeholder="e.g., B.Tech, M.Sc, B.Ed, BCA"
                    className={`w-full min-h-[48px] px-4 rounded-lg border bg-background text-ink text-base ${
                      errors.qualification ? 'border-error' : 'border-rule'
                    }`}
                  />
                  {errors.qualification && (
                    <p className="mt-1.5 text-sm text-error font-medium">{errors.qualification}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="trainer-experience" className="block text-sm font-semibold text-ink mb-1.5">
                    Experience (in years) <span className="text-error">*</span>
                  </label>
                  <input
                    id="trainer-experience"
                    type="number"
                    required
                    min={0}
                    max={50}
                    step={0.5}
                    value={form.experienceYears}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, experienceYears: e.target.value }));
                      if (errors.experienceYears) {
                        setErrors((p) => ({ ...p, experienceYears: undefined }));
                      }
                    }}
                    placeholder="e.g., 2"
                    className={`w-full min-h-[48px] px-4 rounded-lg border bg-background text-ink text-base tabular-nums ${
                      errors.experienceYears ? 'border-error' : 'border-rule'
                    }`}
                  />
                  {errors.experienceYears && (
                    <p className="mt-1.5 text-sm text-error font-medium">{errors.experienceYears}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="trainer-availability" className="block text-sm font-semibold text-ink mb-1.5">
                    Availability <span className="text-error">*</span>
                  </label>
                  <select
                    id="trainer-availability"
                    required
                    value={form.availability}
                    onChange={(e) => {
                      setForm((p) => ({
                        ...p,
                        availability: e.target.value as TrainerAvailability | '',
                      }));
                      if (errors.availability) setErrors((p) => ({ ...p, availability: undefined }));
                    }}
                    className={`w-full min-h-[48px] px-4 rounded-lg border bg-background text-ink text-base ${
                      errors.availability ? 'border-error' : 'border-rule'
                    }`}
                  >
                    <option value="">Select availability</option>
                    {AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.availability && (
                    <p className="mt-1.5 text-sm text-error font-medium">{errors.availability}</p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* Teaching preferences */}
            <fieldset className="space-y-6">
              <legend className="text-xl font-bold text-primary pb-2 border-b border-rule w-full">
                Teaching preferences
              </legend>

              <div id="trainer-grades-group" tabIndex={-1} className="space-y-2.5 focus:outline-none">
                <p className="text-sm font-semibold text-ink">
                  Grades preferred <span className="text-error">*</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {GRADE_OPTIONS.map((gradeLabel) => {
                    const checked = form.gradesPreferred.includes(gradeLabel);
                    return (
                      <button
                        key={gradeLabel}
                        type="button"
                        onClick={() => toggleGrade(gradeLabel)}
                        aria-pressed={checked}
                        className={`min-h-[48px] px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          checked
                            ? 'bg-primary text-white border-primary shadow-soft'
                            : 'bg-background text-ink border-rule hover:border-primary hover:text-primary'
                        }`}
                      >
                        {checked && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                        <span>{gradeLabel}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.gradesPreferred && (
                  <p className="text-sm text-error font-medium">{errors.gradesPreferred}</p>
                )}
              </div>

              <div id="trainer-subjects-group" tabIndex={-1} className="space-y-2.5 focus:outline-none">
                <p className="text-sm font-semibold text-ink">
                  Subjects you can teach <span className="text-error">*</span>
                  <span className="ml-2 text-xs font-normal text-ink-muted">
                    Select one or more courses ({form.subjects.length} selected)
                  </span>
                </p>
                {coursesLoading && subjectOptions.length === 0 ? (
                  <p className="text-sm text-ink-muted">Loading courses...</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {subjectOptions.map((subject) => {
                      const checked = form.subjects.includes(subject);
                      return (
                        <button
                          key={subject}
                          type="button"
                          onClick={() => toggleSubject(subject)}
                          aria-pressed={checked}
                          className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left text-sm font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                            checked
                              ? 'bg-primary-tint text-primary border-primary font-bold'
                              : 'bg-background text-ink border-rule hover:border-primary/60'
                          }`}
                        >
                          <span
                            className={`inline-flex h-4 w-4 items-center justify-center rounded border shrink-0 ${
                              checked
                                ? 'bg-primary border-primary text-white'
                                : 'border-rule bg-surface'
                            }`}
                            aria-hidden="true"
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                          <span className="leading-snug">{subject}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {errors.subjects && (
                  <p className="text-sm text-error font-medium">{errors.subjects}</p>
                )}
              </div>
            </fieldset>

            {/* Optional details & consent */}
            <fieldset className="space-y-5">
              <legend className="text-xl font-bold text-primary pb-2 border-b border-rule w-full">
                Additional information
              </legend>

              <div>
                <label htmlFor="trainer-resume-url" className="block text-sm font-semibold text-ink mb-1.5">
                  Resume link <span className="text-error">*</span>
                </label>
                <input
                  id="trainer-resume-url"
                  type="url"
                  required
                  maxLength={500}
                  value={form.resumeUrl}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, resumeUrl: e.target.value }));
                    if (errors.resumeUrl) setErrors((p) => ({ ...p, resumeUrl: undefined }));
                  }}
                  placeholder="https://drive.google.com/..."
                  className={`w-full min-h-[48px] px-4 rounded-lg border bg-background text-ink text-base ${
                    errors.resumeUrl ? 'border-error' : 'border-rule'
                  }`}
                />
                <p className="mt-1.5 text-xs text-ink-muted">
                  Paste a Google Drive or LinkedIn link that we can open.
                </p>
                {errors.resumeUrl && (
                  <p className="mt-1.5 text-sm text-error font-medium">{errors.resumeUrl}</p>
                )}
              </div>

              <div>
                <label htmlFor="trainer-message" className="block text-sm font-semibold text-ink mb-1.5">
                  Message <span className="text-ink-muted font-normal">(optional)</span>
                </label>
                <textarea
                  id="trainer-message"
                  rows={4}
                  maxLength={1000}
                  value={form.message}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, message: e.target.value }));
                    if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                  }}
                  placeholder="Briefly share your teaching background or preferred locations..."
                  className={`w-full p-4 rounded-lg border bg-background text-ink text-base ${
                    errors.message ? 'border-error' : 'border-rule'
                  }`}
                />
                {errors.message && (
                  <p className="mt-1.5 text-sm text-error font-medium">{errors.message}</p>
                )}
              </div>

              <div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    id="trainer-consent"
                    type="checkbox"
                    checked={form.consent}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, consent: e.target.checked }));
                      if (errors.consent) setErrors((p) => ({ ...p, consent: undefined }));
                    }}
                    className="mt-1 h-5 w-5 rounded border-rule text-primary accent-primary shrink-0"
                  />
                  <span className="text-sm text-ink-muted leading-relaxed">
                    I agree to be contacted by Topper Shiksha regarding trainer opportunities via phone, WhatsApp, or email. <span className="text-error">*</span>
                  </span>
                </label>
                {errors.consent && (
                  <p className="mt-1.5 text-sm text-error font-medium">{errors.consent}</p>
                )}
              </div>
            </fieldset>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary min-h-[52px] px-8 text-base disabled:opacity-60"
              >
                <span>{isSubmitting ? 'Submitting...' : 'Submit Trainer Application'}</span>
                {!isSubmitting && <ArrowRight className="h-5 w-5" aria-hidden="true" />}
              </button>
              <p className="text-xs text-ink-muted">
                Your details are kept private and visible only to the Topper Shiksha team.
              </p>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
