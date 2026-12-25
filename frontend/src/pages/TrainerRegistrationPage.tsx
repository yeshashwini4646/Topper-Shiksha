import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  GraduationCap,
  MessageCircle,
  ShieldCheck,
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
import {
  RegistrationSuccessBadge,
  TrainerGuideIllustration,
  TrainerSlotsIllustration,
  TrainerTeachingIllustration,
} from '../components/RegistrationIllustrations';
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

const WHY_JOIN_CARDS = [
  {
    Illustration: TrainerGuideIllustration,
    title: 'Guide young learners',
    text: 'Support school students in Grades 1–9 as they explore new skills.',
  },
  {
    Illustration: TrainerTeachingIllustration,
    title: 'Practical teaching',
    text: 'Lead activity-based classes focused on creating and experimenting.',
  },
  {
    Illustration: TrainerSlotsIllustration,
    title: 'Flexible time slots',
    text: 'Share your preference for weekday, weekend, or part-time sessions.',
  },
] as const;

const STEP_1_FIELDS: (keyof FormState)[] = [
  'fullName',
  'phone',
  'email',
  'city',
  'qualification',
  'experienceYears',
  'availability',
];

const getInputClass = (hasError?: string, extra = '') =>
  `w-full min-h-[48px] px-4 rounded-lg border bg-background text-ink placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 focus:ring-[#0E7C72]/20 ${
    hasError ? 'border-error' : 'border-rule focus:border-[#0E7C72]'
  } ${extra}`;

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
    title: 'Trainer Registration – Teach with Topper Shiksha',
    description:
      'Apply to teach hands-on skill courses at Topper Shiksha across Grades 1–9.',
  });

  const { courses, loading: coursesLoading } = usePublicData();
  const [step, setStep] = useState<1 | 2>(1);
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
  const formSectionRef = useRef<HTMLElement | null>(null);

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

  const scrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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

  const validateStep1 = (): FormErrors => {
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
    if (!form.availability || !AVAILABILITY_OPTIONS.includes(form.availability)) {
      next.availability = 'Please select your availability.';
    }
    return next;
  };

  const validateStep2 = (): FormErrors => {
    const next: FormErrors = {};
    if (form.subjects.length === 0) {
      next.subjects = 'Please select at least one subject you can teach.';
    }
    if (form.gradesPreferred.length === 0) {
      next.gradesPreferred = 'Please select at least one preferred grade group.';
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

  const handleNextStep = () => {
    const step1Errors = validateStep1();
    setErrors((prev) => {
      const cleaned = { ...prev };
      for (const k of STEP_1_FIELDS) delete cleaned[k];
      return { ...cleaned, ...step1Errors };
    });
    const keys = Object.keys(step1Errors) as (keyof FormState)[];
    if (keys.length > 0) {
      focusFirstError(keys);
      return;
    }
    setStep(2);
    scrollToForm();
  };

  const handleBackStep = () => {
    setStep(1);
    scrollToForm();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      handleNextStep();
      return;
    }
    if (submittingRef.current || isSubmitting) return;

    const step1Errors = validateStep1();
    const step2Errors = validateStep2();
    const allErrors = { ...step1Errors, ...step2Errors };
    setErrors(allErrors);

    const step1Keys = Object.keys(step1Errors) as (keyof FormState)[];
    if (step1Keys.length > 0) {
      setStep(1);
      focusFirstError(step1Keys);
      return;
    }
    const step2Keys = Object.keys(step2Errors) as (keyof FormState)[];
    if (step2Keys.length > 0) {
      focusFirstError(step2Keys);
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
    setStep(1);
    setSubmitError(null);
    setSubmittedData(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (submittedData) {
    const waText = `Hi! I have submitted a Trainer Registration for Topper Shiksha.\n\nName: ${submittedData.fullName}\nCity: ${submittedData.city}\nQualification: ${submittedData.qualification}\nExperience: ${submittedData.experienceYears} years\nGrades: ${submittedData.gradesPreferred.join(', ')}\nAvailability: ${submittedData.availability}\nSubjects: ${submittedData.subjects.join(', ')}`;

    return (
      <div className="bg-gradient-to-b from-[#E6F8F6] to-background min-h-[75vh] py-12 sm:py-16">
        <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className="step-reveal rounded-3xl bg-surface border border-[#A6E5DF] p-6 sm:p-10 shadow-soft text-center"
            role="status"
            aria-live="polite"
          >
            <RegistrationSuccessBadge accent="teal" />

            <p className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-accent-tint border border-accent-border text-accent-text text-xs font-bold uppercase tracking-wide">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Trainer Application Received</span>
            </p>
            <h1 className="mt-3 text-2xl sm:text-4xl font-bold text-[#0E7C72] leading-tight">
              Application received!
            </h1>
            <p className="mt-3 font-prose font-normal text-[#1A1A1A] text-base sm:text-lg leading-[1.5] max-w-[54ch] mx-auto">
              Thank you, <strong className="text-ink">{submittedData.fullName}</strong>. Our team will review your profile and reach out on{' '}
              <strong className="text-ink tabular-nums">+91 {submittedData.phone}</strong> or{' '}
              <strong className="text-ink break-all">{submittedData.email}</strong> to discuss next steps.
            </p>

            <dl className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-[#F0FBF9] border border-[#A6E5DF] p-5 text-sm text-left">
              <div>
                <dt className="font-semibold text-ink-muted">City</dt>
                <dd className="mt-0.5 text-base font-bold text-ink">{submittedData.city}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Qualification</dt>
                <dd className="mt-0.5 text-base font-bold text-ink">{submittedData.qualification}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Experience</dt>
                <dd className="mt-0.5 text-base font-bold text-ink tabular-nums">
                  {submittedData.experienceYears} {submittedData.experienceYears === 1 ? 'year' : 'years'}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Availability</dt>
                <dd className="mt-0.5 text-base font-bold text-ink">{submittedData.availability}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-semibold text-ink-muted">Preferred grades</dt>
                <dd className="mt-0.5 text-base font-bold text-ink">{submittedData.gradesPreferred.join(', ')}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-semibold text-ink-muted">Subjects</dt>
                <dd className="mt-0.5 text-base font-bold text-ink">{submittedData.subjects.join(', ')}</dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
              <a
                href={buildWhatsAppUrl(waText)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp min-h-[48px] px-6"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full border-2 border-[#0E7C72] text-[#0E7C72] hover:bg-[#E6F8F6] font-bold text-sm uppercase tracking-wider transition-colors cursor-pointer"
              >
                Back to home
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[48px] px-3 text-sm font-semibold text-[#0E7C72] underline underline-offset-4 hover:opacity-80 cursor-pointer"
              >
                Submit another application
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background min-h-[75vh]">
      {/* 1. Colourful Teal Banner with soft shapes, graphic, heading & scroll button */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#D6F5F1] via-[#EFFBF9] to-[#CCF0EC] border-b border-[#A6E5DF]">
        <div
          aria-hidden="true"
          className="reg-float-slow pointer-events-none absolute -top-16 -right-16 h-72 w-72 rounded-full bg-[#2EC4B6]/18 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="reg-float-alt pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-[#0E7C72]/12 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="reg-float-slow pointer-events-none hidden sm:block absolute top-14 left-[44%] h-10 w-10 rounded-full bg-[#FFC93C]/55"
        />
        <div
          aria-hidden="true"
          className="reg-float-alt pointer-events-none hidden sm:block absolute bottom-12 right-[6%] h-6 w-6 rounded-full bg-[#FF8A3D]/40"
        />

        <div className="relative max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-8 sm:pb-14 lg:pb-16">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 min-h-[40px] text-sm font-bold text-[#0E7C72] hover:underline mb-6 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 text-center lg:text-left">
              <p className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/85 border border-[#A6E5DF] text-[#0E7C72] text-xs sm:text-sm font-bold uppercase tracking-wide">
                <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Trainer Registration</span>
              </p>
              <h1 className="mt-4 text-3xl sm:text-5xl font-bold text-[#0E7C72] leading-[1.08] tracking-tight">
                Teach with Topper Shiksha
              </h1>
              <p className="mt-4 font-prose font-normal text-[#1A1A1A] text-base sm:text-lg leading-[1.5] max-w-[46ch] mx-auto lg:mx-0">
                Share your experience, subjects, and availability with our team. Guide students in Grades 1–9 through practical, activity-based skill classes.
              </p>

              <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-7 rounded-full bg-[#0E7C72] hover:bg-[#0B665E] text-white font-bold text-sm uppercase tracking-wider shadow-[0_8px_22px_rgba(14,124,114,0.28)] transition-all motion-safe:hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>Go to application form</span>
                  <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center">
              <div className="w-full max-w-[520px] rounded-3xl bg-white/75 border border-white p-2.5 sm:p-3 shadow-[0_18px_42px_rgba(14,124,114,0.12)]">
                <img
                  src="/images/trainer-registration.png"
                  alt="A trainer guiding two students beside a whiteboard and a robot"
                  width={1600}
                  height={1200}
                  className="w-full h-auto object-contain rounded-2xl block"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Why join us: 3 illustrated cards */}
      <section className="py-12 sm:py-14 bg-background border-b border-rule">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-[600px] mx-auto">
            <p className="text-sm font-bold text-[#0E7C72] uppercase tracking-wide">Why join us</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0E7C72] leading-tight">
              Support hands-on learning
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {WHY_JOIN_CARDS.map(({ Illustration, title, text }) => (
              <div
                key={title}
                className="rounded-2xl bg-surface border border-[#A6E5DF] p-6 text-center shadow-soft transition-all duration-300 motion-safe:hover:-translate-y-1 hover:shadow-soft-hover"
              >
                <div className="h-24 flex items-center justify-center mb-4">
                  <Illustration />
                </div>
                <h3 className="text-lg font-bold text-[#0E7C72] leading-snug">{title}</h3>
                <p className="mt-2 font-prose font-normal text-[#1A1A1A] text-sm sm:text-base leading-[1.5]">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Two-step Application Form with progress bar */}
      <section
        id="trainer-registration-form"
        ref={formSectionRef}
        className="py-12 sm:py-16 bg-background scroll-mt-20"
      >
        <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-7">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0E7C72] leading-tight">
              Apply as a trainer
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-ink-muted">
              All fields marked <span className="text-error font-semibold">*</span> are required.
            </p>
          </div>

          <form
            noValidate
            onSubmit={handleSubmit}
            className="rounded-3xl bg-surface border border-[#A6E5DF] p-6 sm:p-8 shadow-soft space-y-6"
          >
            {/* Progress Bar */}
            <div>
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold mb-2.5">
                <button
                  type="button"
                  onClick={() => step === 2 && handleBackStep()}
                  className={`flex items-center gap-2 ${
                    step === 1 ? 'text-[#0E7C72]' : 'text-[#0E7C72] hover:underline cursor-pointer'
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums ${
                      step === 1
                        ? 'bg-[#0E7C72] text-white'
                        : 'bg-accent-tint text-[#0E7C72] border border-[#0E7C72]/40'
                    }`}
                  >
                    {step === 2 ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : '1'}
                  </span>
                  <span>Your details</span>
                </button>
                <span className={`flex items-center gap-2 ${step === 2 ? 'text-[#0E7C72]' : 'text-ink-muted'}`}>
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums ${
                      step === 2 ? 'bg-[#0E7C72] text-white' : 'bg-[#F0FBF9] text-ink-muted border border-[#A6E5DF]'
                    }`}
                  >
                    2
                  </span>
                  <span>Teaching &amp; resume</span>
                </span>
              </div>
              <div
                className="h-2.5 w-full rounded-full bg-[#E6F8F6] overflow-hidden"
                role="progressbar"
                aria-label="Form progress"
                aria-valuemin={1}
                aria-valuemax={2}
                aria-valuenow={step}
              >
                <div
                  className={`h-full rounded-full bg-[#0E7C72] transition-all duration-300 motion-reduce:transition-none ${
                    step === 1 ? 'w-1/2' : 'w-full'
                  }`}
                />
              </div>
            </div>

            {submitError && (
              <div
                role="alert"
                className="rounded-xl bg-error/10 border border-error/40 p-4 flex items-start gap-3 text-sm text-error font-semibold"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            {step === 1 ? (
              <div key="trainer-step-1" className="step-reveal space-y-6">
                <fieldset className="space-y-5">
                  <legend className="text-lg font-bold text-[#0E7C72] pb-2 border-b border-rule w-full">
                    Personal details
                  </legend>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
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
                        aria-invalid={Boolean(errors.fullName)}
                        className={getInputClass(errors.fullName)}
                      />
                      {errors.fullName && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.fullName}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="trainer-phone" className="block text-sm font-semibold text-ink mb-1.5">
                        Mobile number <span className="text-error">*</span>
                      </label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-rule bg-[#F0FBF9] text-ink font-semibold text-base tabular-nums">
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
                          aria-invalid={Boolean(errors.phone)}
                          className={getInputClass(errors.phone, 'rounded-l-none tabular-nums')}
                        />
                      </div>
                      {errors.phone && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.phone}</span>
                        </p>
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
                        aria-invalid={Boolean(errors.email)}
                        className={getInputClass(errors.email)}
                      />
                      {errors.email && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.email}</span>
                        </p>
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
                        aria-invalid={Boolean(errors.city)}
                        className={getInputClass(errors.city)}
                      />
                      {errors.city && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.city}</span>
                        </p>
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
                        aria-invalid={Boolean(errors.qualification)}
                        className={getInputClass(errors.qualification)}
                      />
                      {errors.qualification && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.qualification}</span>
                        </p>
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
                        aria-invalid={Boolean(errors.experienceYears)}
                        className={getInputClass(errors.experienceYears, 'tabular-nums')}
                      />
                      {errors.experienceYears && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.experienceYears}</span>
                        </p>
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
                        aria-invalid={Boolean(errors.availability)}
                        className={getInputClass(errors.availability)}
                      >
                        <option value="">Select availability</option>
                        {AVAILABILITY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      {errors.availability && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.availability}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </fieldset>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="inline-flex items-center justify-center gap-2 min-h-[52px] px-8 w-full sm:w-auto rounded-full bg-[#0E7C72] hover:bg-[#0B665E] text-white font-bold text-sm uppercase tracking-wider shadow-[0_6px_18px_rgba(14,124,114,0.28)] transition-all cursor-pointer"
                  >
                    <span>Next: Teaching &amp; resume</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div key="trainer-step-2" className="step-reveal space-y-6">
                <fieldset className="space-y-6">
                  <legend className="text-lg font-bold text-[#0E7C72] pb-2 border-b border-rule w-full">
                    Teaching preferences
                  </legend>

                  <div id="trainer-grades-group" tabIndex={-1} className="space-y-2.5 focus:outline-none">
                    <p className="text-sm font-semibold text-ink">
                      Grades preferred <span className="text-error">*</span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {GRADE_OPTIONS.map((gradeLabel) => {
                        const checked = form.gradesPreferred.includes(gradeLabel);
                        return (
                          <button
                            key={gradeLabel}
                            type="button"
                            onClick={() => toggleGrade(gradeLabel)}
                            aria-pressed={checked}
                            className={`min-h-[44px] px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                              checked
                                ? 'bg-[#0E7C72] text-white border-[#0E7C72] shadow-soft'
                                : 'bg-surface text-ink border-rule hover:border-[#0E7C72] hover:text-[#0E7C72]'
                            }`}
                          >
                            {checked && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                            <span>{gradeLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                    {errors.gradesPreferred && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.gradesPreferred}</span>
                      </p>
                    )}
                  </div>

                  <div id="trainer-subjects-group" tabIndex={-1} className="space-y-2.5 focus:outline-none">
                    <p className="text-sm font-semibold text-ink">
                      Subjects you can teach <span className="text-error">*</span>
                      <span className="ml-2 text-xs font-normal text-ink-muted">
                        Select one or more ({form.subjects.length} selected)
                      </span>
                    </p>
                    {coursesLoading && subjectOptions.length === 0 ? (
                      <p className="text-sm text-ink-muted">Loading courses...</p>
                    ) : (
                      <div
                        className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl border ${
                          errors.subjects ? 'border-error bg-error/5' : 'border-rule bg-background'
                        }`}
                      >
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
                                  ? 'bg-[#E6F8F6] text-[#0E7C72] border-[#0E7C72] font-bold'
                                  : 'bg-surface text-ink border-rule hover:border-[#0E7C72]/60'
                              }`}
                            >
                              <span
                                className={`inline-flex h-4 w-4 items-center justify-center rounded border shrink-0 ${
                                  checked
                                    ? 'bg-[#0E7C72] border-[#0E7C72] text-white'
                                    : 'bg-background border-rule'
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
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.subjects}</span>
                      </p>
                    )}
                  </div>
                </fieldset>

                <fieldset className="space-y-5">
                  <legend className="text-lg font-bold text-[#0E7C72] pb-2 border-b border-rule w-full">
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
                      aria-invalid={Boolean(errors.resumeUrl)}
                      className={getInputClass(errors.resumeUrl)}
                    />
                    <p className="mt-1.5 text-xs text-ink-muted">
                      Paste a Google Drive or LinkedIn link that we can open.
                    </p>
                    {errors.resumeUrl && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.resumeUrl}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="trainer-message" className="block text-sm font-semibold text-ink mb-1.5">
                      Message <span className="text-ink-muted font-normal">(optional)</span>
                    </label>
                    <textarea
                      id="trainer-message"
                      rows={3}
                      maxLength={1000}
                      value={form.message}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, message: e.target.value }));
                        if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                      }}
                      placeholder="Briefly share your teaching background or preferred locations..."
                      aria-invalid={Boolean(errors.message)}
                      className={getInputClass(errors.message, 'min-h-[104px] py-3 resize-y')}
                    />
                    {errors.message && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.message}</span>
                      </p>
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
                        className="mt-1 h-5 w-5 rounded border-rule accent-[#0E7C72] shrink-0"
                      />
                      <span className="text-sm text-ink-muted leading-relaxed">
                        I agree to be contacted by Topper Shiksha regarding trainer opportunities via phone, WhatsApp, or email. <span className="text-error">*</span>
                      </span>
                    </label>
                    {errors.consent && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.consent}</span>
                      </p>
                    )}
                  </div>
                </fieldset>

                <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleBackStep}
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 w-full sm:w-auto rounded-full border-2 border-[#0E7C72] text-[#0E7C72] hover:bg-[#E6F8F6] font-bold text-sm uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back</span>
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-whatsapp min-h-[52px] px-8 w-full sm:w-auto disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span>{isSubmitting ? 'Submitting...' : 'Submit trainer application'}</span>
                    {!isSubmitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-ink-muted text-center">
            <ShieldCheck className="h-4 w-4 text-[#0E7C72] shrink-0" aria-hidden="true" />
            <span>Your details are kept private and visible only to the Topper Shiksha team.</span>
          </div>
        </div>
      </section>
    </div>
  );
}
