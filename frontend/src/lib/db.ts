import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  deleteReviewVideoFileAdmin,
  isManagedReviewVideoUrl,
  uploadImageToCloudinary,
} from './cloudinary';
import {
  COURSES as STARTER_COURSES,
  REVIEWS as STARTER_REVIEWS,
} from '../data/siteData';
import type {
  CourseItem,
  EnquiryRecord,
  EnquiryStatus,
  EnquiryType,
  FeeStatus,
  InterestCategory,
  KitItemKind,
  ManagedCourse,
  ManagedGalleryItem,
  ManagedKitItem,
  ManagedReviewVideo,
  ManagedTestimonial,
  ManagedVideo,
  RegistrationRecord,
  ReviewVideoLabel,
  SchoolBoard,
  SchoolRegistrationRecord,
  SchoolRegistrationStatus,
  TrainerAvailability,
  TrainerRegistrationRecord,
  TrainerRegistrationStatus,
} from '../types';
import { REVIEW_VIDEO_LABELS } from '../types';
import {
  COURSE_MODE_LABEL,
  COURSE_OVERVIEW_DEFAULT,
  COURSE_SESSION_COUNT,
  COURSE_SESSIONS_LABEL,
  getCourseBadges,
  getCourseGradeGroup,
  hasLegacyCourseFormat,
  isLegacyCourse,
  LEGACY_OVERVIEW_DEFAULT,
  CONTACT_DETAILS_TEXT,
  COURSE_MODE_DISPLAY,
} from '../utils/courseMeta';
import { parseYouTubeUrl } from '../utils/youtube';
import {
  db,
  handleFirestoreError,
  normalizeIndianPhone,
  OperationType,
} from './firebase';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function clamp(str: string, max: number): string {
  return str.trim().slice(0, max);
}

function assertSafeOptionalImageUrl(raw: string | undefined, label: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  if (val.startsWith('https://') || (val.startsWith('/') && !val.startsWith('//'))) {
    return val;
  }
  throw new Error(`${label} must start with https:// or a site path like /images/...`);
}

function mapCourseDoc(id: string, data: Record<string, unknown>): ManagedCourse {
  const highlightLine = String(data.highlightLine || '');
  const classRange = String(data.classRange || '');
  const classes = Array.isArray(data.classes) ? data.classes.map(Number) : [];
  const badges = getCourseBadges({ highlightLine });
  const gradeGroupId = getCourseGradeGroup({ classRange, classes }) || undefined;
  return {
    id,
    slug: String(data.slug || id),
    title: String(data.title || ''),
    interest: (data.interest as InterestCategory) || 'Robotics & Electronics',
    classRange,
    classes,
    gradeGroupId,
    badges,
    sessionsLabel: COURSE_SESSIONS_LABEL,
    sessionCount: COURSE_SESSION_COUNT,
    durationLabel: '',
    modeLabel: COURSE_MODE_LABEL,
    feeLabel: '',
    feeNote: '',
    outcomeSummary: String(data.outcomeSummary || ''),
    highlightLine,
    overview: String(data.overview || ''),
    image: typeof data.image === 'string' && data.image ? data.image : undefined,
    imageAlt: typeof data.imageAlt === 'string' ? data.imageAlt : undefined,
    accentColor: (data.accentColor as CourseItem['accentColor']) || 'ink',
    skillsGained: Array.isArray(data.skillsGained) ? data.skillsGained.map(String) : [],
    sessionPlan: Array.isArray(data.sessionPlan) ? (data.sessionPlan as CourseItem['sessionPlan']) : [],
    sampleProjects: Array.isArray(data.sampleProjects) ? (data.sampleProjects as CourseItem['sampleProjects']) : [],
    batchTimings: Array.isArray(data.batchTimings) ? (data.batchTimings as CourseItem['batchTimings']) : [],
    faqs: Array.isArray(data.faqs) ? (data.faqs as CourseItem['faqs']) : [],
    hidden: Boolean(data.hidden),
    sortOrder: Number(data.sortOrder ?? 0),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapGalleryDoc(id: string, data: Record<string, unknown>): ManagedGalleryItem {
  return {
    id,
    type: data.type === 'video' ? 'video' : 'photo',
    title: String(data.title || ''),
    caption: String(data.caption || ''),
    category: String(data.category || ''),
    src: String(data.src || ''),
    storagePath: typeof data.storagePath === 'string' && data.storagePath ? data.storagePath : undefined,
    alt: String(data.alt || ''),
    showOnHome: typeof data.showOnHome === 'boolean' ? data.showOnHome : undefined,
    order: Number(data.order ?? 0),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapTestimonialDoc(id: string, data: Record<string, unknown>): ManagedTestimonial {
  return {
    id,
    quote: String(data.quote || ''),
    author: String(data.author || ''),
    role: String(data.role || ''),
    course: String(data.course || ''),
    city: String(data.city || ''),
    type: data.type === 'student' ? 'student' : 'parent',
    image: typeof data.image === 'string' && data.image ? data.image : undefined,
    imageAlt: typeof data.imageAlt === 'string' ? data.imageAlt : undefined,
    rating:
      typeof data.rating === 'number' && data.rating >= 1 && data.rating <= 5
        ? Math.round(data.rating)
        : undefined,
    approved: Boolean(data.approved),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapVideoDoc(id: string, data: Record<string, unknown>): ManagedVideo {
  return {
    id,
    title: String(data.title || ''),
    youtubeUrl: String(data.youtubeUrl || ''),
    youtubeId: String(data.youtubeId || ''),
    isShort: Boolean(data.isShort),
    order: Number(data.order ?? 0),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapKitDoc(id: string, data: Record<string, unknown>): ManagedKitItem {
  return {
    id,
    kind: data.kind === 'category' ? 'category' : 'kit',
    title: String(data.title || ''),
    badge: String(data.badge || ''),
    description: String(data.description || ''),
    image: typeof data.image === 'string' && data.image ? data.image : undefined,
    storagePath: typeof data.storagePath === 'string' && data.storagePath ? data.storagePath : undefined,
    imageAlt: String(data.imageAlt || ''),
    sampleImages: Array.isArray(data.sampleImages)
      ? data.sampleImages.map(String).filter(Boolean).slice(0, 6)
      : [],
    sampleStoragePaths: Array.isArray(data.sampleStoragePaths)
      ? data.sampleStoragePaths.map(String).filter(Boolean).slice(0, 6)
      : [],
    hidden: Boolean(data.hidden),
    featured: Boolean(data.featured),
    sortOrder: Number(data.sortOrder ?? 0),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapEnquiryDoc(id: string, data: Record<string, unknown>): EnquiryRecord {
  return {
    id,
    childName: String(data.childName || ''),
    childClass: String(data.childClass || ''),
    courseSlug: String(data.courseSlug || ''),
    courseTitle: String(data.courseTitle || ''),
    kitName: typeof data.kitName === 'string' && data.kitName ? data.kitName : undefined,
    parentName: String(data.parentName || ''),
    phone: String(data.phone || ''),
    phoneVerified: Boolean(data.phoneVerified),
    email: String(data.email || ''),
    preferredBatchTime: String(data.preferredBatchTime || ''),
    message: String(data.message || ''),
    consent: Boolean(data.consent),
    enquiryType:
      data.enquiryType === 'Demo' || data.enquiryType === 'Free trial' ? 'Demo' : 'General',
    status: (data.status as EnquiryStatus) || 'New',
    notes: String(data.notes || ''),
    registrationId: typeof data.registrationId === 'string' && data.registrationId ? data.registrationId : undefined,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapRegistrationDoc(id: string, data: Record<string, unknown>): RegistrationRecord {
  return {
    id,
    enquiryId: typeof data.enquiryId === 'string' && data.enquiryId ? data.enquiryId : undefined,
    childName: String(data.childName || ''),
    childClass: String(data.childClass || ''),
    parentName: String(data.parentName || ''),
    phone: String(data.phone || ''),
    email: String(data.email || ''),
    courseSlug: String(data.courseSlug || ''),
    courseTitle: String(data.courseTitle || ''),
    batch: String(data.batch || ''),
    feeAmount: Number(data.feeAmount ?? 0),
    feeStatus: (data.feeStatus as FeeStatus) || 'Pending',
    notes: String(data.notes || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapSchoolRegistrationDoc(
  id: string,
  data: Record<string, unknown>
): SchoolRegistrationRecord {
  const rawBoard = String(data.board || 'CBSE');
  const board: SchoolBoard =
    rawBoard === 'ICSE' || rawBoard === 'State' || rawBoard === 'Other' ? rawBoard : 'CBSE';
  const rawStatus = String(data.status || 'New');
  const status: SchoolRegistrationStatus =
    rawStatus === 'Contacted' || rawStatus === 'Confirmed' || rawStatus === 'Rejected'
      ? rawStatus
      : 'New';
  return {
    id,
    schoolName: String(data.schoolName || ''),
    board,
    address: String(data.address || ''),
    city: String(data.city || ''),
    pincode: String(data.pincode || ''),
    contactName: String(data.contactName || ''),
    designation: String(data.designation || ''),
    phone: String(data.phone || ''),
    phoneVerified: Boolean(data.phoneVerified),
    email: String(data.email || ''),
    studentCount: Number(data.studentCount ?? 0),
    classes: Array.isArray(data.classes)
      ? data.classes.map(Number).filter((n) => Number.isFinite(n) && n >= 1 && n <= 12).sort((a, b) => a - b)
      : [],
    programs: Array.isArray(data.programs)
      ? data.programs.map(String).filter(Boolean).slice(0, 20)
      : [],
    message: String(data.message || ''),
    status,
    notes: String(data.notes || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

const TRAINER_AVAILABILITIES: TrainerAvailability[] = [
  'Weekdays',
  'Weekends',
  'Both Weekdays & Weekends',
  'Full-time',
  'Part-time / Hourly',
];

function mapTrainerRegistrationDoc(
  id: string,
  data: Record<string, unknown>
): TrainerRegistrationRecord {
  const rawAvail = String(data.availability || 'Both Weekdays & Weekends');
  const availability: TrainerAvailability = TRAINER_AVAILABILITIES.includes(
    rawAvail as TrainerAvailability
  )
    ? (rawAvail as TrainerAvailability)
    : 'Both Weekdays & Weekends';
  const rawStatus = String(data.status || 'New');
  const status: TrainerRegistrationStatus =
    rawStatus === 'Contacted' || rawStatus === 'Selected' || rawStatus === 'Rejected'
      ? rawStatus
      : 'New';
  const rawResume = String(data.resumeUrl || '').trim();
  return {
    id,
    fullName: String(data.fullName || ''),
    phone: String(data.phone || ''),
    email: String(data.email || ''),
    city: String(data.city || ''),
    qualification: String(data.qualification || ''),
    experienceYears: Number(data.experienceYears ?? 0),
    subjects: Array.isArray(data.subjects)
      ? data.subjects.map(String).filter(Boolean).slice(0, 35)
      : [],
    gradesPreferred: Array.isArray(data.gradesPreferred)
      ? data.gradesPreferred.map(String).filter(Boolean).slice(0, 3)
      : [],
    availability,
    resumeUrl: /^https:\/\//i.test(rawResume) ? rawResume : '',
    message: String(data.message || ''),
    consent: Boolean(data.consent),
    status,
    notes: String(data.notes || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

// -----------------------------------------------------------------------------
// PUBLIC READS (Strictly match Firestore list security rules)
// -----------------------------------------------------------------------------
export async function fetchPublicCourses(): Promise<ManagedCourse[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, path), where('hidden', '==', false), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCourseDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicGallery(): Promise<ManagedGalleryItem[]> {
  const path = 'gallery';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapGalleryDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.order - b.order || a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicTestimonials(): Promise<ManagedTestimonial[]> {
  const path = 'testimonials';
  try {
    const q = query(collection(db, path), where('approved', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapTestimonialDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicVideos(): Promise<ManagedVideo[]> {
  const path = 'videos';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapVideoDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.order - b.order || a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicKits(): Promise<ManagedKitItem[]> {
  const path = 'kits';
  try {
    const q = query(collection(db, path), where('hidden', '==', false), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapKitDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// -----------------------------------------------------------------------------
// PUBLIC WRITE-ONLY ENQUIRY SUBMISSION
// -----------------------------------------------------------------------------
export interface SubmitEnquiryInput {
  childName: string;
  childClass: string;
  courseSlug: string;
  courseTitle: string;
  kitName?: string;
  parentName: string;
  phone: string;
  email: string;
  preferredBatchTime: string;
  message: string;
  consent: boolean;
  enquiryType?: EnquiryType;
}

export async function submitPublicEnquiry(input: SubmitEnquiryInput): Promise<string> {
  const path = 'enquiries';
  const normalizedPhone = normalizeIndianPhone(input.phone);
  if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
    throw new Error('Enter a valid 10-digit Indian mobile number (starts with 6–9).');
  }
  const safeSlug = clamp(input.courseSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-'), 80) || 'general';
  const cleanKitName = input.kitName ? clamp(input.kitName, 120) : '';
  const payload: Record<string, unknown> = {
    childName: clamp(input.childName, 100),
    childClass: clamp(input.childClass, 20),
    courseSlug: safeSlug,
    courseTitle: clamp(input.courseTitle, 120),
    parentName: clamp(input.parentName, 100),
    phone: normalizedPhone,
    email: clamp(input.email, 160),
    preferredBatchTime: clamp(input.preferredBatchTime, 120),
    message: clamp(input.message, 1000),
    consent: Boolean(input.consent),
    enquiryType:
      input.enquiryType === 'Demo' || input.enquiryType === 'Free trial' ? 'Demo' : 'General',
    status: 'New',
    notes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanKitName) {
    payload.kitName = cleanKitName;
  }
  try {
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// -----------------------------------------------------------------------------
// PUBLIC WRITE-ONLY SCHOOL REGISTRATION SUBMISSION
// -----------------------------------------------------------------------------
export interface SubmitSchoolRegistrationInput {
  schoolName: string;
  board: SchoolBoard;
  address: string;
  city: string;
  pincode: string;
  contactName: string;
  designation: string;
  phone: string;
  email: string;
  studentCount: number;
  classes: number[];
  programs: string[];
  message: string;
}

export async function submitSchoolRegistration(
  input: SubmitSchoolRegistrationInput
): Promise<string> {
  const path = 'schoolRegistrations';
  const cleanClasses = Array.from(
    new Set(
      input.classes
        .map((n) => Math.round(Number(n)))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 12)
    )
  )
    .sort((a, b) => a - b)
    .slice(0, 12);

  const cleanPrograms = Array.from(
    new Set(input.programs.map((p) => clamp(p, 120)).filter(Boolean))
  ).slice(0, 20);

  const normalizedPhone = normalizeIndianPhone(input.phone);
  if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
    throw new Error('Enter a valid 10-digit Indian mobile number (starts with 6–9).');
  }

  const payload: Record<string, unknown> = {
    schoolName: clamp(input.schoolName, 150),
    board: input.board,
    address: clamp(input.address, 400),
    city: clamp(input.city, 100),
    pincode: input.pincode.replace(/\D/g, '').slice(0, 6),
    contactName: clamp(input.contactName, 100),
    designation: clamp(input.designation, 100),
    phone: normalizedPhone,
    email: clamp(input.email, 160).toLowerCase(),
    studentCount: Math.max(1, Math.min(50000, Math.round(Number(input.studentCount) || 0))),
    classes: cleanClasses,
    programs: cleanPrograms,
    message: clamp(input.message, 1000),
    status: 'New',
    notes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// -----------------------------------------------------------------------------
// PUBLIC WRITE-ONLY TRAINER REGISTRATION SUBMISSION
// -----------------------------------------------------------------------------
export interface SubmitTrainerRegistrationInput {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  qualification: string;
  experienceYears: number;
  subjects: string[];
  gradesPreferred: string[];
  availability: TrainerAvailability;
  resumeUrl: string;
  message: string;
  consent: boolean;
}

export async function submitTrainerRegistration(
  input: SubmitTrainerRegistrationInput
): Promise<string> {
  const path = 'trainerRegistrations';
  const normalizedPhone = normalizeIndianPhone(input.phone);
  if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
    throw new Error('Enter a valid 10-digit Indian mobile number (starts with 6–9).');
  }
  const cleanEmail = clamp(input.email, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Enter a valid email address.');
  }
  if (!input.consent) {
    throw new Error('Consent to be contacted is required.');
  }

  const cleanSubjects = Array.from(
    new Set(input.subjects.map((s) => clamp(s, 120)).filter(Boolean))
  ).slice(0, 35);

  const allowedGrades = ['Grade 1 & 2', 'Grade 3–5', 'Grade 6–9'];
  const cleanGrades = Array.from(
    new Set(input.gradesPreferred.filter((g) => allowedGrades.includes(g)))
  ).slice(0, 3);

  const cleanResume = clamp(input.resumeUrl, 500);
  if (!cleanResume) {
    throw new Error('Resume link is required.');
  }
  if (!/^https:\/\/\S+/i.test(cleanResume)) {
    throw new Error('Resume link must be a valid https:// link.');
  }

  const expNum = Math.round(
    Math.max(0, Math.min(50, Number(input.experienceYears) || 0)) * 10
  ) / 10;

  const payload: Record<string, unknown> = {
    fullName: clamp(input.fullName, 100),
    phone: normalizedPhone,
    email: cleanEmail,
    city: clamp(input.city, 100),
    qualification: clamp(input.qualification, 120),
    experienceYears: expNum,
    subjects: cleanSubjects,
    gradesPreferred: cleanGrades,
    availability: input.availability,
    resumeUrl: cleanResume,
    message: clamp(input.message, 1000),
    consent: true,
    status: 'New',
    notes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// -----------------------------------------------------------------------------
// ADMIN READS
// -----------------------------------------------------------------------------
export async function fetchAllCoursesAdmin(): Promise<ManagedCourse[]> {
  const path = 'courses';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => mapCourseDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllTestimonialsAdmin(): Promise<ManagedTestimonial[]> {
  const path = 'testimonials';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => mapTestimonialDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllEnquiriesAdmin(): Promise<EnquiryRecord[]> {
  const path = 'enquiries';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    return snap.docs
      .map((d) => mapEnquiryDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllRegistrationsAdmin(): Promise<RegistrationRecord[]> {
  const path = 'registrations';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    return snap.docs
      .map((d) => mapRegistrationDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSchoolRegistrationsAdmin(): Promise<SchoolRegistrationRecord[]> {
  const path = 'schoolRegistrations';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    return snap.docs
      .map((d) => mapSchoolRegistrationDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyConfirmedSchoolRegistrations(
  email: string
): Promise<SchoolRegistrationRecord[]> {
  const path = 'schoolRegistrations';
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return [];
  try {
    const q = query(
      collection(db, path),
      where('email', '==', normalizedEmail),
      where('status', '==', 'Confirmed'),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapSchoolRegistrationDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateSchoolRegistrationAdmin(
  id: string,
  updates: { status: SchoolRegistrationStatus; notes: string }
): Promise<void> {
  const path = `schoolRegistrations/${id}`;
  try {
    await updateDoc(doc(db, 'schoolRegistrations', id), {
      status: updates.status,
      notes: clamp(updates.notes, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSchoolRegistrationAdmin(id: string): Promise<void> {
  const path = `schoolRegistrations/${id}`;
  try {
    await deleteDoc(doc(db, 'schoolRegistrations', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllTrainerRegistrationsAdmin(): Promise<TrainerRegistrationRecord[]> {
  const path = 'trainerRegistrations';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    return snap.docs
      .map((d) => mapTrainerRegistrationDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateTrainerRegistrationAdmin(
  id: string,
  updates: { status: TrainerRegistrationStatus; notes: string }
): Promise<void> {
  const path = `trainerRegistrations/${id}`;
  try {
    await updateDoc(doc(db, 'trainerRegistrations', id), {
      status: updates.status,
      notes: clamp(updates.notes, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTrainerRegistrationAdmin(id: string): Promise<void> {
  const path = `trainerRegistrations/${id}`;
  try {
    await deleteDoc(doc(db, 'trainerRegistrations', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// ADMIN ENQUIRY MUTATIONS
// -----------------------------------------------------------------------------
export async function updateEnquiryAdmin(
  id: string,
  updates: { status: EnquiryStatus; notes: string }
): Promise<void> {
  const path = `enquiries/${id}`;
  try {
    await updateDoc(doc(db, 'enquiries', id), {
      status: updates.status,
      notes: clamp(updates.notes, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEnquiryAdmin(id: string): Promise<void> {
  const path = `enquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'enquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function convertEnquiryToRegistration(
  enquiry: EnquiryRecord,
  input: { batch: string; feeAmount: number; feeStatus: FeeStatus; notes: string }
): Promise<string> {
  if (enquiry.registrationId) {
    throw new Error('This enquiry has already been converted to a registration.');
  }
  const regRef = doc(collection(db, 'registrations'));
  const enqRef = doc(db, 'enquiries', enquiry.id);
  const path = `registrations/${regRef.id}`;
  const safeSlug =
    clamp(enquiry.courseSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-'), 80) || 'general';
  try {
    const batch = writeBatch(db);
    batch.set(regRef, {
      enquiryId: enquiry.id,
      childName: clamp(enquiry.childName, 100),
      childClass: clamp(enquiry.childClass, 20),
      parentName: clamp(enquiry.parentName, 100),
      phone: enquiry.phone.replace(/\D/g, '').slice(-10),
      email: clamp(enquiry.email, 160),
      courseSlug: safeSlug,
      courseTitle: clamp(enquiry.courseTitle, 120),
      batch: clamp(input.batch, 120),
      feeAmount: Math.max(0, Math.min(1000000, Number(input.feeAmount) || 0)),
      feeStatus: input.feeStatus,
      notes: clamp(input.notes, 2000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(enqRef, {
      status: 'Enrolled',
      registrationId: regRef.id,
      notes: clamp(enquiry.notes, 2000),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return regRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// -----------------------------------------------------------------------------
// ADMIN REGISTRATION MUTATIONS
// -----------------------------------------------------------------------------
export interface RegistrationInput {
  childName: string;
  childClass: string;
  parentName: string;
  phone: string;
  email: string;
  courseSlug: string;
  courseTitle: string;
  batch: string;
  feeAmount: number;
  feeStatus: FeeStatus;
  notes: string;
}

export async function createRegistrationAdmin(input: RegistrationInput): Promise<string> {
  const path = 'registrations';
  try {
    const ref = await addDoc(collection(db, path), {
      childName: clamp(input.childName, 100),
      childClass: clamp(input.childClass, 20),
      parentName: clamp(input.parentName, 100),
      phone: input.phone.replace(/\D/g, '').slice(-10),
      email: clamp(input.email, 160),
      courseSlug: clamp(input.courseSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-'), 80),
      courseTitle: clamp(input.courseTitle, 120),
      batch: clamp(input.batch, 120),
      feeAmount: Math.max(0, Math.min(1000000, Number(input.feeAmount) || 0)),
      feeStatus: input.feeStatus,
      notes: clamp(input.notes, 2000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRegistrationAdmin(
  id: string,
  input: RegistrationInput
): Promise<void> {
  const path = `registrations/${id}`;
  try {
    await updateDoc(doc(db, 'registrations', id), {
      childName: clamp(input.childName, 100),
      childClass: clamp(input.childClass, 20),
      parentName: clamp(input.parentName, 100),
      phone: input.phone.replace(/\D/g, '').slice(-10),
      email: clamp(input.email, 160),
      courseSlug: clamp(input.courseSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-'), 80),
      courseTitle: clamp(input.courseTitle, 120),
      batch: clamp(input.batch, 120),
      feeAmount: Math.max(0, Math.min(1000000, Number(input.feeAmount) || 0)),
      feeStatus: input.feeStatus,
      notes: clamp(input.notes, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRegistrationAdmin(id: string): Promise<void> {
  const path = `registrations/${id}`;
  try {
    await deleteDoc(doc(db, 'registrations', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// ADMIN COURSE MUTATIONS
// -----------------------------------------------------------------------------
export interface CourseInput {
  slug: string;
  title: string;
  interest: InterestCategory;
  classRange: string;
  classes: number[];
  sessionsLabel: string;
  sessionCount: number;
  durationLabel: string;
  modeLabel: string;
  feeLabel: string;
  feeNote: string;
  outcomeSummary: string;
  highlightLine: string;
  overview: string;
  image?: string;
  imageAlt?: string;
  accentColor: CourseItem['accentColor'];
  skillsGained: string[];
  sessionPlan: CourseItem['sessionPlan'];
  sampleProjects: CourseItem['sampleProjects'];
  batchTimings: CourseItem['batchTimings'];
  faqs: CourseItem['faqs'];
  hidden: boolean;
  sortOrder: number;
}

export async function saveCourseAdmin(
  input: CourseInput,
  isNew: boolean
): Promise<void> {
  const slug = clamp(input.slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, ''), 80);
  const path = `courses/${slug}`;
  const payload: Record<string, unknown> = {
    slug,
    title: clamp(input.title, 100),
    interest: input.interest,
    classRange: clamp(input.classRange, 40),
    classes: input.classes.slice(0, 12),
    sessionsLabel: clamp(input.sessionsLabel || COURSE_SESSIONS_LABEL, 50),
    sessionCount: Math.max(1, Math.min(200, Math.round(Number(input.sessionCount) || COURSE_SESSION_COUNT))),
    durationLabel: '',
    modeLabel: clamp(input.modeLabel || COURSE_MODE_LABEL, 60),
    feeLabel: '',
    feeNote: '',
    outcomeSummary: clamp(input.outcomeSummary, 400),
    highlightLine: clamp(input.highlightLine, 200),
    overview: clamp(input.overview, 2000),
    image: clamp(assertSafeOptionalImageUrl(input.image, 'Course image URL'), 500),
    imageAlt: clamp(input.imageAlt || '', 200),
    accentColor: input.accentColor,
    skillsGained: input.skillsGained.slice(0, 20).map((s) => clamp(s, 200)).filter(Boolean),
    sessionPlan: input.sessionPlan.slice(0, 25),
    sampleProjects: input.sampleProjects.slice(0, 12),
    batchTimings: input.batchTimings.slice(0, 10),
    faqs: input.faqs.slice(0, 15),
    hidden: Boolean(input.hidden),
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(input.sortOrder) || 0))),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'courses', slug), payload);
    } else {
      const { slug: _ignoreSlug, ...updateFields } = payload;
      await updateDoc(doc(db, 'courses', slug), updateFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function toggleCourseHiddenAdmin(slug: string, hidden: boolean): Promise<void> {
  const path = `courses/${slug}`;
  try {
    await updateDoc(doc(db, 'courses', slug), {
      hidden,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCourseAdmin(slug: string): Promise<void> {
  const path = `courses/${slug}`;
  try {
    await deleteDoc(doc(db, 'courses', slug));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// ADMIN GALLERY MUTATIONS (Cloudinary image upload + Firestore metadata)
// -----------------------------------------------------------------------------
export async function uploadGalleryImageAdmin(
  file: File,
  meta: {
    title: string;
    caption: string;
    category: string;
    alt: string;
    order: number;
    showOnHome?: boolean;
  },
  onStatus?: (message: string) => void
): Promise<ManagedGalleryItem> {
  const uploaded = await uploadImageToCloudinary(file, 'gallery', { onStatus });
  const showOnHome = meta.showOnHome !== false;

  const fsPath = 'gallery';
  try {
    const docRef = await addDoc(collection(db, fsPath), {
      title: clamp(meta.title, 120),
      caption: clamp(meta.caption, 400),
      category: clamp(meta.category, 60) || 'Showcase',
      type: 'photo',
      src: uploaded.url,
      storagePath: uploaded.storagePath,
      alt: clamp(meta.alt || meta.title, 250),
      showOnHome,
      order: Math.max(0, Math.min(10000, Math.round(meta.order))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: docRef.id,
      type: 'photo',
      title: clamp(meta.title, 120),
      caption: clamp(meta.caption, 400),
      category: clamp(meta.category, 60) || 'Showcase',
      src: uploaded.url,
      storagePath: uploaded.storagePath,
      alt: clamp(meta.alt || meta.title, 250),
      showOnHome,
      order: Math.max(0, Math.min(10000, Math.round(meta.order))),
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, fsPath);
  }
}

export async function reorderGalleryAdmin(
  itemA: { id: string; order: number },
  itemB: { id: string; order: number }
): Promise<void> {
  const path = 'gallery';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'gallery', itemA.id), {
      order: itemB.order,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'gallery', itemB.id), {
      order: itemA.order,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateGalleryCategoryAdmin(id: string, category: string): Promise<void> {
  const path = `gallery/${id}`;
  const cleanCategory = clamp(category.trim() || 'Showcase', 60);
  try {
    await updateDoc(doc(db, 'gallery', id), {
      category: cleanCategory,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateGalleryShowOnHomeAdmin(
  id: string,
  showOnHome: boolean
): Promise<void> {
  const path = `gallery/${id}`;
  try {
    await updateDoc(doc(db, 'gallery', id), {
      showOnHome: Boolean(showOnHome),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGalleryItemAdmin(item: ManagedGalleryItem): Promise<void> {
  const path = `gallery/${item.id}`;
  try {
    await deleteDoc(doc(db, 'gallery', item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// ADMIN TESTIMONIAL MUTATIONS
// -----------------------------------------------------------------------------
export interface TestimonialInput {
  quote: string;
  author: string;
  role: string;
  course: string;
  city: string;
  type: 'parent' | 'student';
  image?: string;
  imageAlt?: string;
  rating?: number;
  approved: boolean;
}

export async function saveTestimonialAdmin(
  input: TestimonialInput,
  id?: string
): Promise<void> {
  const path = id ? `testimonials/${id}` : 'testimonials';
  const payload: Record<string, unknown> = {
    quote: clamp(input.quote, 800),
    author: clamp(input.author, 100),
    role: clamp(input.role, 100),
    course: clamp(input.course, 100),
    city: clamp(input.city, 80),
    type: input.type,
    image: clamp(assertSafeOptionalImageUrl(input.image, 'Testimonial image URL'), 500),
    imageAlt: clamp(input.imageAlt || '', 200),
    approved: Boolean(input.approved),
    updatedAt: serverTimestamp(),
  };

  if (typeof input.rating === 'number' && input.rating >= 1 && input.rating <= 5) {
    payload.rating = Math.round(input.rating);
  } else if (id) {
    payload.rating = deleteField();
  }

  try {
    if (id) {
      await updateDoc(doc(db, 'testimonials', id), payload);
    } else {
      payload.createdAt = serverTimestamp();
      await addDoc(collection(db, 'testimonials'), payload);
    }
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function toggleTestimonialApprovedAdmin(id: string, approved: boolean): Promise<void> {
  const path = `testimonials/${id}`;
  try {
    await updateDoc(doc(db, 'testimonials', id), {
      approved,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTestimonialAdmin(id: string): Promise<void> {
  const path = `testimonials/${id}`;
  try {
    await deleteDoc(doc(db, 'testimonials', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// ADMIN VIDEO MUTATIONS (YouTube watch / youtu.be / Shorts)
// -----------------------------------------------------------------------------
export async function addVideoAdmin(input: {
  title: string;
  url: string;
  order: number;
}): Promise<ManagedVideo> {
  const parsed = parseYouTubeUrl(input.url);
  if (!parsed) {
    throw new Error('Please paste a valid YouTube watch, youtu.be, or Shorts link.');
  }
  const cleanTitle = clamp(input.title, 120);
  if (cleanTitle.length < 2) {
    throw new Error('Please enter a video title (at least 2 characters).');
  }
  const safeOrder = Math.max(0, Math.min(10000, Math.round(input.order)));
  const path = 'videos';
  try {
    const docRef = await addDoc(collection(db, path), {
      title: cleanTitle,
      youtubeUrl: parsed.canonicalUrl,
      youtubeId: parsed.videoId,
      isShort: parsed.isShort,
      order: safeOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: docRef.id,
      title: cleanTitle,
      youtubeUrl: parsed.canonicalUrl,
      youtubeId: parsed.videoId,
      isShort: parsed.isShort,
      order: safeOrder,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reorderVideosAdmin(
  itemA: { id: string; order: number },
  itemB: { id: string; order: number }
): Promise<void> {
  const path = 'videos';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'videos', itemA.id), {
      order: itemB.order,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'videos', itemB.id), {
      order: itemA.order,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVideoAdmin(id: string): Promise<void> {
  const path = `videos/${id}`;
  try {
    await deleteDoc(doc(db, 'videos', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// ADMIN ROBOTICS KITS & CATEGORY TILES (Firebase Storage + Firestore)
// -----------------------------------------------------------------------------
export interface KitItemInput {
  kind: KitItemKind;
  title: string;
  badge: string;
  description: string;
  image?: string;
  storagePath?: string;
  imageAlt: string;
  sampleImages: string[];
  sampleStoragePaths: string[];
  hidden: boolean;
  featured?: boolean;
  sortOrder: number;
}

export async function fetchAllKitsAdmin(): Promise<ManagedKitItem[]> {
  const path = 'kits';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => mapKitDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'kit' ? -1 : 1;
        return a.sortOrder - b.sortOrder || a.title.localeCompare(b.title);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function uploadKitPhotoAdmin(
  file: File,
  onStatus?: (message: string) => void
): Promise<{ url: string; storagePath: string }> {
  const uploaded = await uploadImageToCloudinary(file, 'kits', { onStatus });
  return { url: uploaded.url, storagePath: uploaded.storagePath };
}

export async function saveKitItemAdmin(input: KitItemInput, id?: string): Promise<void> {
  const path = id ? `kits/${id}` : 'kits';
  const safeKind: KitItemKind = input.kind === 'category' ? 'category' : 'kit';
  const isFeatured = safeKind === 'kit' && Boolean(input.featured);
  const payload: Record<string, unknown> = {
    kind: safeKind,
    title: clamp(input.title, 100),
    badge: clamp(input.badge, 40),
    description: clamp(input.description, 400),
    image: clamp(assertSafeOptionalImageUrl(input.image, 'Kit image URL'), 1000),
    storagePath: clamp(input.storagePath || '', 300),
    imageAlt: clamp(input.imageAlt || input.title, 200),
    sampleImages: input.sampleImages
      .map((s) => clamp(assertSafeOptionalImageUrl(s, 'Sample project image URL'), 1000))
      .filter(Boolean)
      .slice(0, 6),
    sampleStoragePaths: input.sampleStoragePaths.map((s) => clamp(s, 300)).filter(Boolean).slice(0, 6),
    hidden: Boolean(input.hidden),
    featured: isFeatured,
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(input.sortOrder) || 0))),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isFeatured) {
      // Atomically ensure only one kit is marked featured at any time.
      const existingFeatured = await getDocs(
        query(collection(db, 'kits'), where('featured', '==', true), limit(50))
      );
      const batch = writeBatch(db);
      existingFeatured.docs.forEach((d) => {
        if (d.id !== id) {
          batch.update(doc(db, 'kits', d.id), {
            featured: false,
            updatedAt: serverTimestamp(),
          });
        }
      });
      if (id) {
        batch.update(doc(db, 'kits', id), payload);
      } else {
        payload.createdAt = serverTimestamp();
        batch.set(doc(collection(db, 'kits')), payload);
      }
      await batch.commit();
    } else if (id) {
      await updateDoc(doc(db, 'kits', id), payload);
    } else {
      payload.createdAt = serverTimestamp();
      await addDoc(collection(db, 'kits'), payload);
    }
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function toggleKitHiddenAdmin(id: string, hidden: boolean): Promise<void> {
  const path = `kits/${id}`;
  try {
    await updateDoc(doc(db, 'kits', id), {
      hidden,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderKitsAdmin(
  itemA: { id: string; sortOrder: number },
  itemB: { id: string; sortOrder: number }
): Promise<void> {
  const path = 'kits';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'kits', itemA.id), {
      sortOrder: itemB.sortOrder,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'kits', itemB.id), {
      sortOrder: itemA.sortOrder,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteKitItemAdmin(item: ManagedKitItem): Promise<void> {
  const path = `kits/${item.id}`;
  try {
    await deleteDoc(doc(db, 'kits', item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// All non-logo image files currently in public/images/
const SITE_GALLERY_IMPORT_ITEMS: {
  id: string;
  title: string;
  category: string;
  caption: string;
  src: string;
  alt: string;
}[] = [
  {
    id: 'site-gallery-1',
    title: 'Student Workshop Moment 1',
    category: 'Classroom',
    caption: 'Students practising hands-on activities at Topper Shiksha.',
    src: '/images/gallery%201.png',
    alt: 'Topper Shiksha student workshop moment 1',
  },
  {
    id: 'site-gallery-2',
    title: 'Student Workshop Moment 2',
    category: 'Classroom',
    caption: 'Guided project building and collaborative learning.',
    src: '/images/gallery%202.png',
    alt: 'Topper Shiksha student workshop moment 2',
  },
  {
    id: 'site-gallery-3',
    title: 'Student Workshop Moment 3',
    category: 'Classroom',
    caption: 'Interactive skill session led by Topper Shiksha mentors.',
    src: '/images/gallery%203.png',
    alt: 'Topper Shiksha student workshop moment 3',
  },
  {
    id: 'site-gallery-4',
    title: 'Student Workshop Moment 4',
    category: 'Classroom',
    caption: 'Students demonstrating their learning outcomes.',
    src: '/images/gallery%204.png',
    alt: 'Topper Shiksha student workshop moment 4',
  },
  {
    id: 'site-gallery-5',
    title: 'Student Workshop Moment 5',
    category: 'Classroom',
    caption: 'Practical classroom activity showcase.',
    src: '/images/gallery%205.png',
    alt: 'Topper Shiksha student workshop moment 5',
  },
  {
    id: 'site-cert',
    title: 'Course Completion Certificate',
    category: 'Certificates',
    caption: 'Sample Topper Shiksha completion certificate awarded after projects.',
    src: '/images/cert.png',
    alt: 'Topper Shiksha course completion certificate',
  },
  {
    id: 'site-feedback-1',
    title: 'Student Feedback 1',
    category: 'Feedback',
    caption: 'Student feedback snapshot from a Topper Shiksha batch.',
    src: '/images/student%20feedback%201.png',
    alt: 'Student feedback 1',
  },
  {
    id: 'site-feedback-2',
    title: 'Student Feedback 2',
    category: 'Feedback',
    caption: 'Student feedback snapshot from a Topper Shiksha batch.',
    src: '/images/student%20feedback%202.png',
    alt: 'Student feedback 2',
  },
  {
    id: 'site-feedback-3',
    title: 'Student Feedback 3',
    category: 'Feedback',
    caption: 'Student feedback snapshot from a Topper Shiksha batch.',
    src: '/images/student%20feedback%203.png',
    alt: 'Student feedback 3',
  },
  {
    id: 'site-feedback-4',
    title: 'Student Feedback 4',
    category: 'Feedback',
    caption: 'Student feedback snapshot from a Topper Shiksha batch.',
    src: '/images/student%20feedback%204.png',
    alt: 'Student feedback 4',
  },
];

export async function hideLegacyCoursesAdmin(): Promise<number> {
  const path = 'courses';
  try {
    const existingSnap = await getDocs(query(collection(db, path), limit(100)));
    const batch = writeBatch(db);
    let hiddenCount = 0;

    existingSnap.docs.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const slug = String(data.slug || d.id);
      if (isLegacyCourse({ slug }) && data.hidden !== true) {
        batch.update(doc(db, path, d.id), {
          hidden: true,
          updatedAt: serverTimestamp(),
        });
        hiddenCount += 1;
      }
    });

    if (hiddenCount > 0) {
      await batch.commit();
    }
    return hiddenCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function importDefaultCoursesAdmin(): Promise<{
  added: number;
  updated: number;
  skipped: number;
  hiddenLegacy: number;
}> {
  const path = 'courses';
  try {
    const existingSnap = await getDocs(query(collection(db, path), limit(100)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const batch = writeBatch(db);
    let added = 0;
    let updated = 0;
    let skipped = 0;
    let hiddenLegacy = 0;

    // Hide old legacy courses (without deleting) and normalize existing active courses to the new format
    existingSnap.docs.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const slug = String(data.slug || d.id);
      if (isLegacyCourse({ slug })) {
        if (data.hidden !== true) {
          batch.update(doc(db, path, d.id), {
            hidden: true,
            updatedAt: serverTimestamp(),
          });
          hiddenLegacy += 1;
        }
        return;
      }

      const rawOutcome = String(data.outcomeSummary || '');
      const rawOverview = String(data.overview || '');
      const needsFormatUpdate = hasLegacyCourseFormat({
        sessionsLabel: String(data.sessionsLabel || ''),
        sessionCount: Number(data.sessionCount || 0),
        durationLabel: String(data.durationLabel || ''),
        modeLabel: String(data.modeLabel || ''),
        feeLabel: String(data.feeLabel || ''),
        feeNote: String(data.feeNote || ''),
        outcomeSummary: rawOutcome,
        overview: rawOverview,
      });
      if (needsFormatUpdate) {
        const updateFields: Record<string, unknown> = {
          sessionsLabel: COURSE_SESSIONS_LABEL,
          sessionCount: COURSE_SESSION_COUNT,
          durationLabel: '',
          modeLabel: COURSE_MODE_LABEL,
          feeLabel: '',
          feeNote: '',
          updatedAt: serverTimestamp(),
        };
        if (!rawOutcome.trim() || rawOutcome.trim() === CONTACT_DETAILS_TEXT) {
          updateFields.outcomeSummary = `${COURSE_SESSIONS_LABEL} · ${COURSE_MODE_DISPLAY}`;
        }
        if (!rawOverview.trim() || rawOverview.trim() === LEGACY_OVERVIEW_DEFAULT) {
          updateFields.overview = COURSE_OVERVIEW_DEFAULT;
        }
        batch.update(doc(db, path, d.id), updateFields);
        updated += 1;
      }
    });

    STARTER_COURSES.forEach((course, idx) => {
      if (existingIds.has(course.slug)) {
        skipped += 1;
        return;
      }
      batch.set(doc(db, path, course.slug), {
        slug: course.slug,
        title: course.title,
        interest: course.interest,
        classRange: course.classRange,
        classes: course.classes,
        sessionsLabel: COURSE_SESSIONS_LABEL,
        sessionCount: COURSE_SESSION_COUNT,
        durationLabel: '',
        modeLabel: COURSE_MODE_LABEL,
        feeLabel: '',
        feeNote: '',
        outcomeSummary: course.outcomeSummary,
        highlightLine: course.highlightLine,
        overview: course.overview,
        image: course.image || '',
        imageAlt: course.imageAlt || '',
        accentColor: course.accentColor,
        skillsGained: course.skillsGained,
        sessionPlan: course.sessionPlan,
        sampleProjects: course.sampleProjects,
        batchTimings: course.batchTimings,
        faqs: course.faqs,
        hidden: false, // Published so public visitors can read them immediately
        sortOrder: idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      added += 1;
    });

    if (added > 0 || updated > 0 || hiddenLegacy > 0) {
      await batch.commit();
    }
    return { added, updated, skipped, hiddenLegacy };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function importSiteImagesToGalleryAdmin(): Promise<{ added: number; skipped: number }> {
  const path = 'gallery';
  try {
    const existingSnap = await getDocs(query(collection(db, path), limit(200)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const existingSrcs = new Set(
      existingSnap.docs.map((d) => String((d.data() as Record<string, unknown>).src || ''))
    );
    let nextOrder = existingSnap.docs.reduce((max, d) => {
      const val = Number((d.data() as Record<string, unknown>).order ?? -1);
      return Math.max(max, Number.isFinite(val) ? val : -1);
    }, -1) + 1;

    const batch = writeBatch(db);
    let added = 0;
    let skipped = 0;

    for (const item of SITE_GALLERY_IMPORT_ITEMS) {
      if (existingIds.has(item.id) || existingSrcs.has(item.src)) {
        skipped += 1;
        continue;
      }
      batch.set(doc(db, path, item.id), {
        title: item.title,
        caption: item.caption,
        category: item.category,
        type: 'photo',
        src: item.src,
        alt: item.alt,
        order: nextOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      nextOrder += 1;
      added += 1;
    }

    if (added > 0) {
      await batch.commit();
    }
    return { added, skipped };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// -----------------------------------------------------------------------------
// EXPLICIT ONE-TIME ADMIN STARTER DATA IMPORT (never runs automatically)
// -----------------------------------------------------------------------------
export async function importStarterCatalogAdmin(options: {
  includeCourses: boolean;
  includeGallery: boolean;
  includeTestimonials: boolean;
}): Promise<number> {
  let count = 0;
  if (options.includeCourses) {
    const res = await importDefaultCoursesAdmin();
    count += res.added;
  }
  if (options.includeGallery) {
    const res = await importSiteImagesToGalleryAdmin();
    count += res.added;
  }
  if (options.includeTestimonials) {
    const path = 'testimonials';
    try {
      const existingSnap = await getDocs(query(collection(db, path), limit(100)));
      const existingIds = new Set(existingSnap.docs.map((d) => d.id));
      const batch = writeBatch(db);
      let added = 0;
      for (const review of STARTER_REVIEWS) {
        if (existingIds.has(review.id)) continue;
        batch.set(doc(db, path, review.id), {
          quote: review.quote,
          author: review.author,
          role: review.role,
          course: review.course,
          city: review.city,
          type: review.type,
          image: review.image || '',
          imageAlt: review.imageAlt || '',
          approved: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        added += 1;
      }
      if (added > 0) {
        await batch.commit();
        count += added;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return count;
}

export async function deleteLegacyCoursesAdmin(): Promise<number> {
  const path = 'courses';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const batch = writeBatch(db);
    let count = 0;
    for (const d of snap.docs) {
      const data = d.data() as Record<string, unknown>;
      const slug = String(data.slug || d.id);
      if (isLegacyCourse({ slug })) {
        batch.delete(d.ref);
        count += 1;
      }
    }
    if (count > 0) {
      await batch.commit();
    }
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// SAFE CSV EXPORT (prevents spreadsheet formula injection)
// -----------------------------------------------------------------------------
function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function downloadEnquiriesCsv(enquiries: EnquiryRecord[]): void {
  const headers = [
    'Date',
    'Type',
    'Status',
    'Child Name',
    'Class',
    'Course',
    'Kit Name',
    'Parent Name',
    'Mobile',
    'Email',
    'Preferred Batch',
    'Message',
    'Notes',
    'Registration ID',
  ];

  const rows = enquiries.map((item) => [
    new Date(item.createdAtMs).toISOString().slice(0, 10),
    item.enquiryType === 'Demo' || item.enquiryType === 'Free trial' ? 'Demo' : 'General',
    item.status,
    item.childName,
    item.childClass,
    item.courseTitle,
    item.kitName || '',
    item.parentName,
    item.phone,
    item.email,
    item.preferredBatchTime,
    item.message,
    item.notes,
    item.registrationId || '',
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `topper-shiksha-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSchoolRegistrationsCsv(records: SchoolRegistrationRecord[]): void {
  const headers = [
    'Date',
    'Status',
    'School Name',
    'Board',
    'Address',
    'City',
    'Pincode',
    'Contact Person',
    'Designation',
    'Mobile',
    'Email',
    'Approx. Students',
    'Classes',
    'Programs Interested In',
    'Message',
    'Admin Notes',
  ];

  const rows = records.map((item) => [
    new Date(item.createdAtMs).toISOString().slice(0, 10),
    item.status,
    item.schoolName,
    item.board,
    item.address,
    item.city,
    item.pincode,
    item.contactName,
    item.designation,
    item.phone,
    item.email,
    String(item.studentCount),
    item.classes.map((c) => `Class ${c}`).join(', '),
    item.programs.join(', '),
    item.message,
    item.notes,
  ]);

  const csvContent =
    '\uFEFF' +
    [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `topper-shiksha-school-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadTrainerRegistrationsCsv(records: TrainerRegistrationRecord[]): void {
  const headers = [
    'Date',
    'Status',
    'Full Name',
    'Mobile',
    'Email',
    'City',
    'Qualification',
    'Experience (Years)',
    'Grades Preferred',
    'Subjects',
    'Availability',
    'Resume Link',
    'Message',
    'Admin Notes',
  ];

  const rows = records.map((item) => [
    new Date(item.createdAtMs).toISOString().slice(0, 10),
    item.status,
    item.fullName,
    item.phone,
    item.email,
    item.city,
    item.qualification,
    String(item.experienceYears),
    item.gradesPreferred.join(', '),
    item.subjects.join(', '),
    item.availability,
    item.resumeUrl,
    item.message,
    item.notes,
  ]);

  const csvContent =
    '\uFEFF' +
    [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `topper-shiksha-trainer-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// -----------------------------------------------------------------------------
// REVIEW VIDEO TESTIMONIALS (Public visible-only read + Admin full CRUD)
// -----------------------------------------------------------------------------
function normalizeReviewVideoLabel(value: unknown): ReviewVideoLabel {
  const candidate = String(value || '') as ReviewVideoLabel;
  return REVIEW_VIDEO_LABELS.includes(candidate) ? candidate : 'Parent';
}

function mapReviewVideoDoc(id: string, data: Record<string, unknown>): ManagedReviewVideo {
  return {
    id,
    label: normalizeReviewVideoLabel(data.label),
    name: String(data.name || ''),
    classLabel: String(data.classLabel || ''),
    quote: String(data.quote || ''),
    videoUrl: String(data.videoUrl || ''),
    videoStoragePath:
      typeof data.videoStoragePath === 'string' && data.videoStoragePath
        ? data.videoStoragePath
        : undefined,
    thumbnailUrl:
      typeof data.thumbnailUrl === 'string' && data.thumbnailUrl
        ? data.thumbnailUrl
        : undefined,
    thumbnailStoragePath:
      typeof data.thumbnailStoragePath === 'string' && data.thumbnailStoragePath
        ? data.thumbnailStoragePath
        : undefined,
    hidden: Boolean(data.hidden),
    sortOrder: Number(data.sortOrder ?? 0),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function fetchPublicReviewVideos(): Promise<ManagedReviewVideo[]> {
  const path = 'reviewVideos';
  try {
    const q = query(collection(db, path), where('hidden', '==', false), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapReviewVideoDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllReviewVideosAdmin(): Promise<ManagedReviewVideo[]> {
  const path = 'reviewVideos';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapReviewVideoDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function uploadReviewVideoThumbnailAdmin(
  file: File,
  onStatus?: (message: string) => void
): Promise<{ url: string; storagePath: string }> {
  const uploaded = await uploadImageToCloudinary(file, 'review-thumbnails', { onStatus });
  return { url: uploaded.url, storagePath: uploaded.storagePath };
}

export interface ReviewVideoInput {
  label: ReviewVideoLabel;
  name: string;
  classLabel: string;
  quote: string;
  videoUrl: string;
  videoStoragePath?: string;
  thumbnailUrl?: string;
  thumbnailStoragePath?: string;
  hidden: boolean;
  sortOrder: number;
}

function assertSafeHttpsUrl(rawUrl: string, label: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('https://')) {
    throw new Error(`${label} must start with https://`);
  }
  return trimmed;
}

export async function saveReviewVideoAdmin(
  input: ReviewVideoInput,
  id?: string
): Promise<void> {
  const path = id ? `reviewVideos/${id}` : 'reviewVideos';
  const cleanName = clamp(input.name, 100);
  if (cleanName.length < 2) {
    throw new Error('Please enter a name (at least 2 characters).');
  }
  const cleanVideoUrl = clamp(assertSafeHttpsUrl(input.videoUrl, 'Video URL'), 1000);
  const cleanThumb = clamp(
    assertSafeOptionalImageUrl(input.thumbnailUrl, 'Thumbnail URL'),
    1000
  );

  const payload: Record<string, unknown> = {
    label: normalizeReviewVideoLabel(input.label),
    name: cleanName,
    classLabel: clamp(input.classLabel, 40),
    quote: clamp(input.quote, 300),
    videoUrl: cleanVideoUrl,
    videoStoragePath: clamp(input.videoStoragePath || '', 300),
    thumbnailUrl: cleanThumb,
    thumbnailStoragePath: clamp(input.thumbnailStoragePath || '', 300),
    hidden: Boolean(input.hidden),
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(input.sortOrder) || 0))),
    updatedAt: serverTimestamp(),
  };

  try {
    if (id) {
      await updateDoc(doc(db, 'reviewVideos', id), payload);
    } else {
      payload.createdAt = serverTimestamp();
      await addDoc(collection(db, 'reviewVideos'), payload);
    }
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function toggleReviewVideoHiddenAdmin(
  id: string,
  hidden: boolean
): Promise<void> {
  const path = `reviewVideos/${id}`;
  try {
    await updateDoc(doc(db, 'reviewVideos', id), {
      hidden,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderReviewVideosAdmin(
  itemA: { id: string; sortOrder: number },
  itemB: { id: string; sortOrder: number }
): Promise<void> {
  const path = 'reviewVideos';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'reviewVideos', itemA.id), {
      sortOrder: itemB.sortOrder,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'reviewVideos', itemB.id), {
      sortOrder: itemA.sortOrder,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReviewVideoAdmin(
  item: ManagedReviewVideo
): Promise<{ storageWarning?: string }> {
  const path = `reviewVideos/${item.id}`;
  try {
    await deleteDoc(doc(db, 'reviewVideos', item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  if (item.videoUrl && isManagedReviewVideoUrl(item.videoUrl)) {
    try {
      await deleteReviewVideoFileAdmin(item.videoUrl);
    } catch (err) {
      return {
        storageWarning: `Review removed from the website, but the old video file could not be deleted from storage: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }
  return {};
}


