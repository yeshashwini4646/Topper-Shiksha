import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { buildWhatsAppUrl, COURSES as FALLBACK_COURSES } from '../data/siteData';
import { usePublicData } from '../contexts/PublicDataContext';
import { submitSchoolRegistration } from '../lib/db';
import { formatReadableError, isQuotaExceededError } from '../lib/firebase';
import { isSchoolPartnershipCourse } from '../utils/courseMeta';
import { usePageSeo } from '../utils/seo';
import type { SchoolBoard } from '../types';

interface SchoolRegistrationPageProps {
  onNavigate: (path: string) => void;
}

const BOARD_OPTIONS: SchoolBoard[] = ['CBSE', 'ICSE', 'State', 'Other'];
const ALL_CLASSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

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

function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

function formatClassesSummary(classes: number[]): string {
  if (classes.length === 0) return '';
  const sorted = [...classes].sort((a, b) => a - b);
  return sorted.map((c) => `Class ${c}`).join(', ');
}

export function SchoolRegistrationPage({ onNavigate }: SchoolRegistrationPageProps) {
  usePageSeo({
    title: 'School Registration – Partner With Topper Shiksha',
    description:
      'Register your school to partner with Topper Shiksha for hands-on Robotics, STEM, Vedic Maths, Coding, Design, and complete skill programs.',
  });

  const { courses, loading: coursesLoading } = usePublicData();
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

  const programOptions = useMemo(() => {
    const source = courses.length > 0 ? courses : FALLBACK_COURSES;
    const titles: string[] = [];
    const seen = new Set<string>();
    for (const c of source) {
      if (isSchoolPartnershipCourse(c)) continue;
      const clean = c.title.trim();
      if (!clean || seen.has(clean.toLowerCase())) continue;
      seen.add(clean.toLowerCase());
      titles.push(clean);
    }
    return titles;
  }, [courses]);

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

  const validate = (): FormErrors => {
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
    const cleanPhone = normalizeIndianPhone(form.phone);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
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
    setSubmitError(null);
    setSubmittedData(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (submittedData) {
    const waText = `Hello Topper Shiksha, we just submitted a school partnership registration for ${submittedData.schoolName} (${submittedData.board}, ${submittedData.city}). Contact: ${submittedData.contactName} (${submittedData.designation}), Approx. students: ${submittedData.studentCount}. Classes: ${formatClassesSummary(submittedData.classes)}. Programs: ${submittedData.programs.join(', ')}.`;

    return (
      <div className="bg-tint min-h-[75vh] py-12 sm:py-16">
        <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className="rounded-2xl bg-surface border border-success/40 p-6 sm:p-10 shadow-soft"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-start gap-4">
              <CheckCircle2 className="h-9 w-9 text-success-dark shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="inline-flex items-center gap-1.5 mb-2 px-2.5 py-1 rounded-lg bg-accent-tint border border-accent-border text-accent-text text-xs font-bold">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>School Partnership</span>
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold text-primary leading-tight">
                  Thank you for registering your school!
                </h1>
                <p className="mt-2 text-base text-ink-muted leading-relaxed">
                  We have received the partnership request from{' '}
                  <strong className="text-ink">{submittedData.schoolName}</strong> ({submittedData.board}).
                  Our academic partnerships team will reach out to{' '}
                  <strong className="text-ink">{submittedData.contactName}</strong> shortly.
                </p>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-tint border border-rule p-5 text-sm">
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
                onClick={() => onNavigate('/')}
                className="btn-secondary min-h-[52px]"
              >
                Back to home
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[52px] px-3 text-sm font-semibold text-primary underline underline-offset-4 hover:text-primary-hover"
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
    <div className="bg-tint min-h-[75vh] py-12 sm:py-16">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/courses')}
          className="inline-flex items-center gap-2 min-h-[44px] text-base font-semibold text-ink-muted hover:text-ink mb-6 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to courses</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left summary column */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <p className="inline-flex items-center gap-2 text-sm font-bold text-accent-text uppercase tracking-wide">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Partner With Us</span>
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              School Registration
            </h1>
            <p className="mt-3 text-base text-ink-muted leading-relaxed">
              Bring complete hands-on skill programs, robotics labs, and certified mentors to your school campus.
            </p>

            <div className="mt-6 rounded-2xl bg-surface border border-rule p-5 shadow-soft space-y-3">
              <p className="text-sm font-bold text-ink">What happens next?</p>
              <ol className="space-y-2.5 text-sm text-ink-muted leading-relaxed">
                <li className="flex gap-2.5">
                  <span className="font-bold text-primary tabular-nums">1.</span>
                  <span>Our school partnerships team reviews your classes and program selection.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-bold text-primary tabular-nums">2.</span>
                  <span>We call or email to share a tailored curriculum plan and schedule.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-bold text-primary tabular-nums">3.</span>
                  <span>Arrange a demo session or campus meeting at your convenience.</span>
                </li>
              </ol>
            </div>

            <div className="mt-6 flex items-start gap-3 text-sm text-ink-muted">
              <ShieldCheck className="h-5 w-5 text-success-dark shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Your school’s details are stored securely and used strictly by our partnerships team.
              </p>
            </div>

            <p className="mt-5 text-sm text-ink-muted">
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

          {/* Right registration form */}
          <div className="lg:col-span-8">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl bg-surface border border-rule p-6 sm:p-8 shadow-soft space-y-8"
            >
              <div>
                <h2 className="text-2xl font-bold text-primary leading-tight">
                  Register your school
                </h2>
                <p className="mt-1.5 text-sm sm:text-base text-ink-muted">
                  All fields marked <span className="text-error font-semibold">*</span> are required.
                </p>
              </div>

              {/* Section 1: School Details */}
              <fieldset className="space-y-5">
                <legend className="text-lg font-bold text-ink pb-2 border-b border-rule w-full">
                  School details
                </legend>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="school-name"
                      className="block text-sm font-semibold text-ink mb-2"
                    >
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
                      className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                        errors.schoolName ? 'border-error' : 'border-rule focus:border-primary'
                      }`}
                    />
                    {errors.schoolName && (
                      <p id="err-school-name" className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.schoolName}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="school-board"
                      className="block text-sm font-semibold text-ink mb-2"
                    >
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
                      className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                        errors.board ? 'border-error' : 'border-rule focus:border-primary'
                      }`}
                    >
                      <option value="">Select board</option>
                      {BOARD_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                    {errors.board && (
                      <p id="err-school-board" className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.board}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="school-student-count"
                      className="block text-sm font-semibold text-ink mb-2"
                    >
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
                      className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                        errors.studentCount ? 'border-error' : 'border-rule focus:border-primary'
                      }`}
                    />
                    {errors.studentCount && (
                      <p id="err-school-students" className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.studentCount}</span>
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="school-address"
                      className="block text-sm font-semibold text-ink mb-2"
                    >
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
                      className={`w-full min-h-[88px] p-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base resize-y transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                        errors.address ? 'border-error' : 'border-rule focus:border-primary'
                      }`}
                    />
                    {errors.address && (
                      <p id="err-school-address" className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.address}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="school-city"
                      className="block text-sm font-semibold text-ink mb-2"
                    >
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
                      className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                        errors.city ? 'border-error' : 'border-rule focus:border-primary'
                      }`}
                    />
                    {errors.city && (
                      <p id="err-school-city" className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.city}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="school-pincode"
                      className="block text-sm font-semibold text-ink mb-2"
                    >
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
                      className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                        errors.pincode ? 'border-error' : 'border-rule focus:border-primary'
                      }`}
                    />
                    {errors.pincode && (
                      <p id="err-school-pincode" className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.pincode}</span>
                      </p>
                    )}
                  </div>
                </div>
              </fieldset>

              {/* Section 2: Contact Person Details */}
              <fieldset className="space-y-5">
                <legend className="text-lg font-bold text-ink pb-2 border-b border-rule w-full">
                  Contact person
                </legend>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="school-contact-name"
                      className="block text-sm font-semibold text-ink mb-2"
                    >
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
                      className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                        errors.contactName ? 'border-error' : 'border-rule focus:border-primary'
                      }`}
                    />
                    {errors.contactName && (
                      <p id="err-school-contact-name" className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.contactName}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="school-designation"
                      className="block text-sm font-semibold text-ink mb-2"
                    >
                      Designation <span className="text-error">*</span>
                    </label>
                    <input
                      id="school-designation"
                      type="text"
                      maxLength={100}
                      autoComplete="organization-title"
                      placeholder="e.g., Principal, Vice Principal, HOD"
                      value={form.designation}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, designation: e.target.value }));
                        if (errors.designation) setErrors((prev) => ({ ...prev, designation: undefined }));
                      }}
                      aria-invalid={Boolean(errors.designation)}
                      aria-describedby={errors.designation ? 'err-school-designation' : undefined}
                      className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                        errors.designation ? 'border-error' : 'border-rule focus:border-primary'
                      }`}
                    />
                    {errors.designation && (
                      <p id="err-school-designation" className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.designation}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="school-phone"
                      className="block text-sm font-semibold text-ink mb-2"
                    >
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
                        placeholder="98765 43210"
                        value={form.phone}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, phone: e.target.value }));
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? 'err-school-phone' : undefined}
                        className={`w-full min-h-[52px] px-4 rounded-r-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                          errors.phone ? 'border-error' : 'border-rule focus:border-primary'
                        }`}
                      />
                    </div>
                    {errors.phone && (
                      <p id="err-school-phone" className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.phone}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="school-email"
                      className="block text-sm font-semibold text-ink mb-2"
                    >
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
                      className={`w-full min-h-[52px] px-4 rounded-lg border text-ink bg-background placeholder:text-ink-muted/75 text-base transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                        errors.email ? 'border-error' : 'border-rule focus:border-primary'
                      }`}
                    />
                    {errors.email && (
                      <p id="err-school-email" className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errors.email}</span>
                      </p>
                    )}
                  </div>
                </div>
              </fieldset>

              {/* Section 3: Classes & Programs */}
              <fieldset className="space-y-6">
                <legend className="text-lg font-bold text-ink pb-2 border-b border-rule w-full">
                  Classes &amp; programs
                </legend>

                {/* Classes 1 to 12 multiple choice */}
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
                    className={`grid grid-cols-4 sm:grid-cols-6 gap-2.5 p-3 rounded-xl border ${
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
                    <p className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{errors.classes}</span>
                    </p>
                  )}
                </div>

                {/* Programs interested in (multiple choice from courses) */}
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
                      className={`grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl border ${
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
                            className={`min-h-[48px] px-4 py-2.5 rounded-lg border text-left flex items-center gap-3 text-sm sm:text-base font-semibold transition-all cursor-pointer ${
                              checked
                                ? 'bg-primary-tint border-primary text-primary'
                                : 'bg-surface border-rule text-ink hover:border-primary'
                            }`}
                          >
                            <span
                              className={`inline-flex h-5 w-5 items-center justify-center rounded border shrink-0 ${
                                checked
                                  ? 'bg-primary border-primary text-white'
                                  : 'bg-background border-rule'
                              }`}
                              aria-hidden="true"
                            >
                              {checked && <Check className="h-3.5 w-3.5" />}
                            </span>
                            <span className="leading-snug">{program}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {errors.programs && (
                    <p className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{errors.programs}</span>
                    </p>
                  )}
                </div>

                {/* Optional Message */}
                <div>
                  <label
                    htmlFor="school-message"
                    className="block text-sm font-semibold text-ink mb-2"
                  >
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
                    className="w-full min-h-[104px] p-4 rounded-lg border border-rule text-ink bg-background placeholder:text-ink-muted/75 text-base resize-y transition-colors focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {errors.message && (
                    <p className="mt-2 flex items-center gap-2 text-sm text-error font-medium">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{errors.message}</span>
                    </p>
                  )}
                </div>
              </fieldset>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg bg-error/10 border border-error/40 p-4 flex items-start gap-3 text-sm text-error font-semibold"
                >
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary min-h-[52px] px-8 flex-1 sm:flex-none disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span>{isSubmitting ? 'Submitting...' : 'Submit school registration'}</span>
                  {!isSubmitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
