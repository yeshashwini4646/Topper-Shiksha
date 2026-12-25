import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { buildWhatsAppUrl, COURSES as FALLBACK_COURSES } from '../data/siteData';
import { usePublicData } from '../contexts/PublicDataContext';
import { submitSchoolRegistration } from '../lib/db';
import {
  formatReadableError,
  isQuotaExceededError,
  normalizeIndianPhone,
} from '../lib/firebase';
import { formatCourseTitleWithBadge, isSchoolPartnershipCourse } from '../utils/courseMeta';
import { usePageSeo } from '../utils/seo';
import {
  RegistrationSuccessBadge,
  SchoolActivitiesIllustration,
  SchoolCoursesIllustration,
  SchoolScheduleIllustration,
} from '../components/RegistrationIllustrations';
import type { SchoolBoard } from '../types';

interface SchoolRegistrationPageProps {
  onNavigate: (path: string) => void;
}

const BOARD_OPTIONS: SchoolBoard[] = ['CBSE', 'ICSE', 'State', 'Other'];
const ALL_CLASSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

const WHY_JOIN_CARDS = [
  {
    Illustration: SchoolCoursesIllustration,
    title: 'Structured skill courses',
    text: 'Ready-to-run programs designed for school students in Grades 1–9.',
  },
  {
    Illustration: SchoolActivitiesIllustration,
    title: 'Hands-on activities',
    text: 'Practical, project-based learning that keeps classes engaging.',
  },
  {
    Illustration: SchoolScheduleIllustration,
    title: 'Flexible scheduling',
    text: 'Choose online or offline sessions to fit your school timetable.',
  },
] as const;

const STEP_1_FIELDS: (keyof FormState)[] = [
  'schoolName',
  'board',
  'studentCount',
  'address',
  'city',
  'pincode',
  'contactName',
  'designation',
  'phone',
  'email',
];

const getInputClass = (hasError?: string, extra = '') =>
  `w-full min-h-[48px] px-4 rounded-lg border bg-background text-ink placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
    hasError ? 'border-error' : 'border-rule focus:border-primary'
  } ${extra}`;

interface FormState {
  schoolName: string;
  board: SchoolBoard | '';
  address: string;
  city: string;
  pincode: string;
  contactName: string;
  designation: string;
  phone: string;
  email: string;
  studentCount: string;
  classes: number[];
  programs: string[];
  message: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const INITIAL_FORM: FormState = {
  schoolName: '',
  board: '',
  address: '',
  city: '',
  pincode: '',
  contactName: '',
  designation: '',
  phone: '',
  email: '',
  studentCount: '',
  classes: [],
  programs: [],
  message: '',
};

function formatClassesSummary(classes: number[]): string {
  if (classes.length === 0) return '';
  const sorted = [...classes].sort((a, b) => a - b);
  return sorted.map((c) => `Class ${c}`).join(', ');
}

export function SchoolRegistrationPage({ onNavigate }: SchoolRegistrationPageProps) {
  usePageSeo({
    title: 'School Registration – Partner with Topper Shiksha',
    description:
      'Register your school to partner with Topper Shiksha for hands-on skill programs across Grades 1–9.',
  });

  const { courses, loading: coursesLoading } = usePublicData();
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedData, setSubmittedData] = useState<{
    schoolName: string;
    board: SchoolBoard;
    city: string;
    contactName: string;
    designation: string;
    phone: string;
    email: string;
    studentCount: number;
    classes: number[];
    programs: string[];
  } | null>(null);

  const submittingRef = useRef(false);
  const formSectionRef = useRef<HTMLElement | null>(null);

  const programOptions = useMemo(() => {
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

  const toggleClass = (cls: number) => {
    setForm((prev) => {
      const exists = prev.classes.includes(cls);
      const nextClasses = exists
        ? prev.classes.filter((c) => c !== cls)
        : [...prev.classes, cls].sort((a, b) => a - b);
      return { ...prev, classes: nextClasses };
    });
    if (errors.classes) setErrors((prev) => ({ ...prev, classes: undefined }));
  };

  const toggleProgram = (program: string) => {
    setForm((prev) => {
      const exists = prev.programs.includes(program);
      const nextPrograms = exists
        ? prev.programs.filter((p) => p !== program)
        : [...prev.programs, program];
      return { ...prev, programs: nextPrograms };
    });
    if (errors.programs) setErrors((prev) => ({ ...prev, programs: undefined }));
  };

  const focusFirstError = (keys: (keyof FormState)[]) => {
    const idMap: Record<keyof FormState, string> = {
      schoolName: 'school-name',
      board: 'school-board',
      address: 'school-address',
      city: 'school-city',
      pincode: 'school-pincode',
      contactName: 'school-contact-name',
      designation: 'school-designation',
      phone: 'school-phone',
      email: 'school-email',
      studentCount: 'school-student-count',
      classes: 'school-classes-group',
      programs: 'school-programs-group',
      message: 'school-message',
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
    if (form.schoolName.trim().length < 2) {
      next.schoolName = 'Please enter the school name.';
    }
    if (!form.board || !BOARD_OPTIONS.includes(form.board)) {
      next.board = 'Please select the school board.';
    }
    if (form.address.trim().length < 5) {
      next.address = 'Please enter the full school address.';
    }
    if (form.city.trim().length < 2) {
      next.city = 'Please enter the city.';
    }
    const cleanPincode = form.pincode.replace(/\D/g, '');
    if (!/^[1-9]\d{5}$/.test(cleanPincode)) {
      next.pincode = 'Enter a valid 6-digit Indian pincode.';
    }
    if (form.contactName.trim().length < 2) {
      next.contactName = 'Please enter the contact person name.';
    }
    if (form.designation.trim().length < 2) {
      next.designation = 'Please enter the designation (e.g., Principal, Coordinator).';
    }
    const cleanPhoneVal = normalizeIndianPhone(form.phone);
    if (!/^[6-9]\d{9}$/.test(cleanPhoneVal)) {
      next.phone = 'Enter a valid 10-digit Indian mobile number (starts with 6–9).';
    }
    const trimmedEmail = form.email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Enter a valid email address.';
    }
    const countNum = Number(form.studentCount);
    if (
      !form.studentCount.trim() ||
      !Number.isFinite(countNum) ||
      !Number.isInteger(countNum) ||
      countNum < 1 ||
      countNum > 50000
    ) {
      next.studentCount = 'Enter a valid approximate number of students (1–50,000).';
    }
    return next;
  };

  const validateStep2 = (): FormErrors => {
    const next: FormErrors = {};
    if (form.classes.length === 0) {
      next.classes = 'Please select at least one class (1–12).';
    }
    if (form.programs.length === 0) {
      next.programs = 'Please select at least one program your school is interested in.';
    }
    if (form.message.length > 1000) {
      next.message = 'Message must be 1,000 characters or fewer.';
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
    const cleanPincode = form.pincode.replace(/\D/g, '').slice(0, 6);
    const parsedCount = Math.round(Number(form.studentCount));
    const board = form.board as SchoolBoard;
    const sortedClasses = [...form.classes].sort((a, b) => a - b);
    const selectedPrograms = [...form.programs];

    try {
      await submitSchoolRegistration({
        schoolName: form.schoolName.trim(),
        board,
        address: form.address.trim(),
        city: form.city.trim(),
        pincode: cleanPincode,
        contactName: form.contactName.trim(),
        designation: form.designation.trim(),
        phone: normalizedPhone,
        email: form.email.trim(),
        studentCount: parsedCount,
        classes: sortedClasses,
        programs: selectedPrograms,
        message: form.message.trim(),
      });

      setSubmittedData({
        schoolName: form.schoolName.trim(),
        board,
        city: form.city.trim(),
        contactName: form.contactName.trim(),
        designation: form.designation.trim(),
        phone: normalizedPhone,
        email: form.email.trim(),
        studentCount: parsedCount,
        classes: sortedClasses,
        programs: selectedPrograms,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const detail = formatReadableError(error);
      setSubmitError(
        isQuotaExceededError(error)
          ? `Our registration service has reached its daily limit (${detail}). Please message us directly on WhatsApp or call us.`
          : `Could not submit your school registration: ${detail}`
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
    const waText = `Hello Topper Shiksha, we just submitted a school partnership registration for ${submittedData.schoolName} (${submittedData.board}, ${submittedData.city}). Contact: ${submittedData.contactName} (${submittedData.designation}), Approx. students: ${submittedData.studentCount}. Classes: ${formatClassesSummary(submittedData.classes)}. Programs: ${submittedData.programs.join(', ')}.`;

    return (
      <div className="bg-gradient-to-b from-[#EAF2FF] to-background min-h-[75vh] py-12 sm:py-16">
        <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className="step-reveal rounded-3xl bg-surface border border-primary/25 p-6 sm:p-10 shadow-soft text-center"
            role="status"
            aria-live="polite"
          >
            <RegistrationSuccessBadge accent="blue" />

            <p className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-primary-tint border border-primary/20 text-primary text-xs font-bold uppercase tracking-wide">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>School Registration Received</span>
            </p>
            <h1 className="mt-3 text-2xl sm:text-4xl font-bold text-primary leading-tight">
              Thank you for registering your school!
            </h1>
            <p className="mt-3 font-prose font-normal text-[#1A1A1A] text-base sm:text-lg leading-[1.5] max-w-[54ch] mx-auto">
              We have received the request from{' '}
              <strong className="text-ink">{submittedData.schoolName}</strong> ({submittedData.board}).
              Our team will reach out to{' '}
              <strong className="text-ink">{submittedData.contactName}</strong> to discuss next steps.
            </p>

            <dl className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-tint border border-rule p-5 text-sm text-left">
              <div>
                <dt className="font-semibold text-ink-muted">School &amp; Board</dt>
                <dd className="mt-0.5 text-base font-bold text-ink">
                  {submittedData.schoolName} ({submittedData.board})
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">City</dt>
                <dd className="mt-0.5 text-base font-bold text-ink">{submittedData.city}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Contact person</dt>
                <dd className="mt-0.5 text-base font-bold text-ink">
                  {submittedData.contactName} · {submittedData.designation}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Mobile &amp; Email</dt>
                <dd className="mt-0.5 text-base font-bold text-ink tabular-nums break-all">
                  +91 {submittedData.phone}
                  <span className="block text-sm font-medium text-ink-muted">
                    {submittedData.email}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Approx. students</dt>
                <dd className="mt-0.5 text-base font-bold text-ink tabular-nums">
                  {submittedData.studentCount.toLocaleString('en-IN')}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Classes</dt>
                <dd className="mt-0.5 text-base font-bold text-ink">
                  {formatClassesSummary(submittedData.classes)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-semibold text-ink-muted">Programs interested in</dt>
                <dd className="mt-0.5 text-base font-bold text-ink">
                  {submittedData.programs.join(', ')}
                </dd>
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
                className="btn-secondary min-h-[48px] px-6"
              >
                Back to home
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[48px] px-3 text-sm font-semibold text-primary underline underline-offset-4 hover:text-primary-hover cursor-pointer"
              >
                Register another school
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background min-h-[75vh]">
      {/* 1. Colourful Blue Banner with soft shapes, graphic, heading & scroll button */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#DCEBFF] via-[#F2F7FF] to-[#E6F0FF] border-b border-[#C7DCFF]">
        <div
          aria-hidden="true"
          className="reg-float-slow pointer-events-none absolute -top-16 -right-16 h-72 w-72 rounded-full bg-[#1D5FD1]/12 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="reg-float-alt pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-[#60A5FA]/18 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="reg-float-slow pointer-events-none hidden sm:block absolute top-14 left-[44%] h-10 w-10 rounded-full bg-[#FFC93C]/55"
        />
        <div
          aria-hidden="true"
          className="reg-float-alt pointer-events-none hidden sm:block absolute bottom-12 right-[6%] h-6 w-6 rounded-full bg-[#2EC4B6]/45"
        />

        <div className="relative max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-8 sm:pb-14 lg:pb-16">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 min-h-[40px] text-sm font-bold text-primary hover:underline mb-6 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 text-center lg:text-left">
              <p className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/85 border border-primary/20 text-primary text-xs sm:text-sm font-bold uppercase tracking-wide">
                <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>School Registration</span>
              </p>
              <h1 className="mt-4 text-3xl sm:text-5xl font-bold text-primary leading-[1.08] tracking-tight">
                Partner with Topper Shiksha
              </h1>
              <p className="mt-4 font-prose font-normal text-[#1A1A1A] text-base sm:text-lg leading-[1.5] max-w-[46ch] mx-auto lg:mx-0">
                Bring hands-on skill classes for Grades 1–9 to your school. Choose online or offline sessions built around practical, project-based learning.
              </p>

              <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-7 rounded-full bg-primary hover:bg-primary-hover text-white font-bold text-sm uppercase tracking-wider shadow-[0_8px_22px_rgba(29,95,209,0.28)] transition-all motion-safe:hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>Go to registration form</span>
                  <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center">
              <div className="w-full max-w-[520px] rounded-3xl bg-white/75 border border-white p-2.5 sm:p-3 shadow-[0_18px_42px_rgba(29,95,209,0.12)]">
                <img
                  src="/images/school-registration.png"
                  alt="Students standing with a small robot outside a school building"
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
            <p className="text-sm font-bold text-primary uppercase tracking-wide">Why join us</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-primary leading-tight">
              Built for school classrooms
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {WHY_JOIN_CARDS.map(({ Illustration, title, text }) => (
              <div
                key={title}
                className="rounded-2xl bg-surface border border-[#C7DCFF] p-6 text-center shadow-soft transition-all duration-300 motion-safe:hover:-translate-y-1 hover:shadow-soft-hover"
              >
                <div className="h-24 flex items-center justify-center mb-4">
                  <Illustration />
                </div>
                <h3 className="text-lg font-bold text-primary leading-snug">{title}</h3>
                <p className="mt-2 font-prose font-normal text-[#1A1A1A] text-sm sm:text-base leading-[1.5]">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Two-step Registration Form with progress bar */}
      <section
        id="school-registration-form"
        ref={formSectionRef}
        className="py-12 sm:py-16 bg-background scroll-mt-20"
      >
        <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-7">
            <h2 className="text-2xl sm:text-3xl font-bold text-primary leading-tight">
              Register your school
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-ink-muted">
              All fields marked <span className="text-error font-semibold">*</span> are required.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-3xl bg-surface border border-[#C7DCFF] p-6 sm:p-8 shadow-soft space-y-6"
          >
            {/* Progress Bar */}
            <div>
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold mb-2.5">
                <button
                  type="button"
                  onClick={() => step === 2 && handleBackStep()}
                  className={`flex items-center gap-2 ${
                    step === 1 ? 'text-primary' : 'text-primary hover:underline cursor-pointer'
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums ${
                      step === 1
                        ? 'bg-primary text-white'
                        : 'bg-primary-tint text-primary border border-primary/40'
                    }`}
                  >
                    {step === 2 ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : '1'}
                  </span>
                  <span>School &amp; contact</span>
                </button>
                <span className={`flex items-center gap-2 ${step === 2 ? 'text-primary' : 'text-ink-muted'}`}>
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums ${
                      step === 2 ? 'bg-primary text-white' : 'bg-tint text-ink-muted border border-rule'
                    }`}
                  >
                    2
                  </span>
                  <span>Classes &amp; programs</span>
                </span>
              </div>
              <div
                className="h-2.5 w-full rounded-full bg-primary-tint overflow-hidden"
                role="progressbar"
                aria-label="Form progress"
                aria-valuemin={1}
                aria-valuemax={2}
                aria-valuenow={step}
              >
                <div
                  className={`h-full rounded-full bg-primary transition-all duration-300 motion-reduce:transition-none ${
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
              <div key="school-step-1" className="step-reveal space-y-7">
                {/* School details */}
                <fieldset className="space-y-5">
                  <legend className="text-lg font-bold text-primary pb-2 border-b border-rule w-full">
                    School details
                  </legend>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div className="sm:col-span-2">
                      <label htmlFor="school-name" className="block text-sm font-semibold text-ink mb-1.5">
                        School name <span className="text-error">*</span>
                      </label>
                      <input
                        id="school-name"
                        type="text"
                        maxLength={150}
                        autoComplete="organization"
                        placeholder="e.g., Greenfield Public School"
                        value={form.schoolName}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, schoolName: e.target.value }));
                          if (errors.schoolName) setErrors((prev) => ({ ...prev, schoolName: undefined }));
                        }}
                        aria-invalid={Boolean(errors.schoolName)}
                        aria-describedby={errors.schoolName ? 'err-school-name' : undefined}
                        className={getInputClass(errors.schoolName)}
                      />
                      {errors.schoolName && (
                        <p id="err-school-name" className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.schoolName}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="school-board" className="block text-sm font-semibold text-ink mb-1.5">
                        Board <span className="text-error">*</span>
                      </label>
                      <select
                        id="school-board"
                        value={form.board}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, board: e.target.value as SchoolBoard | '' }));
                          if (errors.board) setErrors((prev) => ({ ...prev, board: undefined }));
                        }}
                        aria-invalid={Boolean(errors.board)}
                        aria-describedby={errors.board ? 'err-school-board' : undefined}
                        className={getInputClass(errors.board)}
                      >
                        <option value="">Select board</option>
                        {BOARD_OPTIONS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                      {errors.board && (
                        <p id="err-school-board" className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.board}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="school-student-count" className="block text-sm font-semibold text-ink mb-1.5">
                        Approximate number of students <span className="text-error">*</span>
                      </label>
                      <input
                        id="school-student-count"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={50000}
                        step={1}
                        placeholder="e.g., 500"
                        value={form.studentCount}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, studentCount: e.target.value }));
                          if (errors.studentCount) setErrors((prev) => ({ ...prev, studentCount: undefined }));
                        }}
                        aria-invalid={Boolean(errors.studentCount)}
                        aria-describedby={errors.studentCount ? 'err-school-students' : undefined}
                        className={getInputClass(errors.studentCount, 'tabular-nums')}
                      />
                      {errors.studentCount && (
                        <p id="err-school-students" className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.studentCount}</span>
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="school-address" className="block text-sm font-semibold text-ink mb-1.5">
                        Full address <span className="text-error">*</span>
                      </label>
                      <textarea
                        id="school-address"
                        rows={2}
                        maxLength={400}
                        autoComplete="street-address"
                        placeholder="Street address, area, landmark..."
                        value={form.address}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, address: e.target.value }));
                          if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                        }}
                        aria-invalid={Boolean(errors.address)}
                        aria-describedby={errors.address ? 'err-school-address' : undefined}
                        className={getInputClass(errors.address, 'min-h-[88px] py-3 resize-y')}
                      />
                      {errors.address && (
                        <p id="err-school-address" className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.address}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="school-city" className="block text-sm font-semibold text-ink mb-1.5">
                        City <span className="text-error">*</span>
                      </label>
                      <input
                        id="school-city"
                        type="text"
                        maxLength={100}
                        autoComplete="address-level2"
                        placeholder="e.g., Bengaluru"
                        value={form.city}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, city: e.target.value }));
                          if (errors.city) setErrors((prev) => ({ ...prev, city: undefined }));
                        }}
                        aria-invalid={Boolean(errors.city)}
                        aria-describedby={errors.city ? 'err-school-city' : undefined}
                        className={getInputClass(errors.city)}
                      />
                      {errors.city && (
                        <p id="err-school-city" className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.city}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="school-pincode" className="block text-sm font-semibold text-ink mb-1.5">
                        Pincode <span className="text-error">*</span>
                      </label>
                      <input
                        id="school-pincode"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        autoComplete="postal-code"
                        placeholder="e.g., 560036"
                        value={form.pincode}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
                          setForm((prev) => ({ ...prev, pincode: digitsOnly }));
                          if (errors.pincode) setErrors((prev) => ({ ...prev, pincode: undefined }));
                        }}
                        aria-invalid={Boolean(errors.pincode)}
                        aria-describedby={errors.pincode ? 'err-school-pincode' : undefined}
                        className={getInputClass(errors.pincode, 'tabular-nums')}
                      />
                      {errors.pincode && (
                        <p id="err-school-pincode" className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.pincode}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </fieldset>

                {/* Contact person details */}
                <fieldset className="space-y-5">
                  <legend className="text-lg font-bold text-primary pb-2 border-b border-rule w-full">
                    Contact person
                  </legend>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div>
                      <label htmlFor="school-contact-name" className="block text-sm font-semibold text-ink mb-1.5">
                        Contact person name <span className="text-error">*</span>
                      </label>
                      <input
                        id="school-contact-name"
                        type="text"
                        maxLength={100}
                        autoComplete="name"
                        placeholder="e.g., Dr. Kavitha Rao"
                        value={form.contactName}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, contactName: e.target.value }));
                          if (errors.contactName) setErrors((prev) => ({ ...prev, contactName: undefined }));
                        }}
                        aria-invalid={Boolean(errors.contactName)}
                        aria-describedby={errors.contactName ? 'err-school-contact-name' : undefined}
                        className={getInputClass(errors.contactName)}
                      />
                      {errors.contactName && (
                        <p id="err-school-contact-name" className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.contactName}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="school-designation" className="block text-sm font-semibold text-ink mb-1.5">
                        Designation <span className="text-error">*</span>
                      </label>
                      <input
                        id="school-designation"
                        type="text"
                        maxLength={100}
                        autoComplete="organization-title"
                        placeholder="e.g., Principal, Coordinator"
                        value={form.designation}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, designation: e.target.value }));
                          if (errors.designation) setErrors((prev) => ({ ...prev, designation: undefined }));
                        }}
                        aria-invalid={Boolean(errors.designation)}
                        aria-describedby={errors.designation ? 'err-school-designation' : undefined}
                        className={getInputClass(errors.designation)}
                      />
                      {errors.designation && (
                        <p id="err-school-designation" className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.designation}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="school-phone" className="block text-sm font-semibold text-ink mb-1.5">
                        Mobile number <span className="text-error">*</span>
                      </label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-rule bg-tint text-ink font-semibold text-base tabular-nums">
                          +91
                        </span>
                        <input
                          id="school-phone"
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
                          aria-describedby={errors.phone ? 'err-school-phone' : undefined}
                          className={getInputClass(errors.phone, 'rounded-l-none tabular-nums')}
                        />
                      </div>
                      {errors.phone && (
                        <p id="err-school-phone" className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.phone}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="school-email" className="block text-sm font-semibold text-ink mb-1.5">
                        Email address <span className="text-error">*</span>
                      </label>
                      <input
                        id="school-email"
                        type="email"
                        maxLength={160}
                        autoComplete="email"
                        placeholder="principal@school.edu.in"
                        value={form.email}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, email: e.target.value }));
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'err-school-email' : undefined}
                        className={getInputClass(errors.email)}
                      />
                      {errors.email && (
                        <p id="err-school-email" className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </fieldset>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="inline-flex items-center justify-center gap-2 min-h-[52px] px-8 w-full sm:w-auto rounded-full bg-primary hover:bg-primary-hover text-white font-bold text-sm uppercase tracking-wider shadow-[0_6px_18px_rgba(29,95,209,0.28)] transition-all cursor-pointer"
                  >
                    <span>Next: Classes &amp; programs</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div key="school-step-2" className="step-reveal space-y-6">
                <fieldset className="space-y-6">
                  <legend className="text-lg font-bold text-primary pb-2 border-b border-rule w-full">
                    Classes &amp; programs
                  </legend>

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <span className="text-sm font-semibold text-ink">
                        Classes (select one or more) <span className="text-error">*</span>
                      </span>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => {
                            setForm((prev) => ({ ...prev, classes: [...ALL_CLASSES] }));
                            if (errors.classes) setErrors((prev) => ({ ...prev, classes: undefined }));
                          }}
                          className="text-primary underline underline-offset-2 cursor-pointer"
                        >
                          Select all
                        </button>
                        {form.classes.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, classes: [] }))}
                            className="text-ink-muted underline underline-offset-2 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                    <div
                      id="school-classes-group"
                      tabIndex={-1}
                      role="group"
                      aria-label="Select classes from 1 to 12"
                      className={`grid grid-cols-3 sm:grid-cols-6 gap-2.5 p-3 rounded-xl border ${
                        errors.classes ? 'border-error bg-error/5' : 'border-rule bg-background'
                      }`}
                    >
                      {ALL_CLASSES.map((cls) => {
                        const checked = form.classes.includes(cls);
                        return (
                          <button
                            key={cls}
                            type="button"
                            aria-pressed={checked}
                            onClick={() => toggleClass(cls)}
                            className={`min-h-[44px] rounded-lg text-sm font-bold border transition-all cursor-pointer tabular-nums ${
                              checked
                                ? 'bg-primary text-white border-primary shadow-soft'
                                : 'bg-surface text-ink border-rule hover:border-primary hover:text-primary'
                            }`}
                          >
                            Class {cls}
                          </button>
                        );
                      })}
                    </div>
                    {errors.classes && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.classes}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-ink mb-2.5">
                      Programs interested in (select one or more) <span className="text-error">*</span>
                    </span>
                    {coursesLoading && programOptions.length === 0 ? (
                      <p className="text-sm text-ink-muted">Loading programs...</p>
                    ) : (
                      <div
                        id="school-programs-group"
                        tabIndex={-1}
                        role="group"
                        aria-label="Select programs interested in"
                        className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl border ${
                          errors.programs ? 'border-error bg-error/5' : 'border-rule bg-background'
                        }`}
                      >
                        {programOptions.map((program) => {
                          const checked = form.programs.includes(program);
                          return (
                            <button
                              key={program}
                              type="button"
                              aria-pressed={checked}
                              onClick={() => toggleProgram(program)}
                              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left flex items-center gap-2.5 text-sm font-medium transition-colors cursor-pointer ${
                                checked
                                  ? 'bg-primary-tint border-primary text-primary font-bold'
                                  : 'bg-surface border-rule text-ink hover:border-primary/60'
                              }`}
                            >
                              <span
                                className={`inline-flex h-4 w-4 items-center justify-center rounded border shrink-0 ${
                                  checked
                                    ? 'bg-primary border-primary text-white'
                                    : 'bg-background border-rule'
                                }`}
                                aria-hidden="true"
                              >
                                {checked && <Check className="h-3 w-3" />}
                              </span>
                              <span className="leading-snug">{program}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {errors.programs && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.programs}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="school-message" className="block text-sm font-semibold text-ink mb-1.5">
                      Message <span className="text-ink-muted font-normal">(optional)</span>
                    </label>
                    <textarea
                      id="school-message"
                      rows={3}
                      maxLength={1000}
                      placeholder="Share preferred schedule, workshop dates, or any specific goals for your students..."
                      value={form.message}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, message: e.target.value }));
                        if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                      }}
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
                </fieldset>

                <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleBackStep}
                    disabled={isSubmitting}
                    className="btn-secondary min-h-[52px] px-6 w-full sm:w-auto disabled:opacity-60"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back</span>
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary min-h-[52px] px-8 w-full sm:w-auto disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span>{isSubmitting ? 'Submitting...' : 'Submit school registration'}</span>
                    {!isSubmitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="mt-6 flex flex-col items-center text-center gap-2 text-sm text-ink-muted">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <span>
                Your school’s details are stored securely and used only by our partnerships team.
              </span>
            </div>
            <p>
              Already registered?{' '}
              <a
                href="/school-login"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/school-login');
                }}
                className="font-semibold text-primary underline underline-offset-4 hover:text-primary-hover focus-visible:outline-primary"
              >
                School login
              </a>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
