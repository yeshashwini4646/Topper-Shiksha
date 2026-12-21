import {
  addDoc,
  collection,
  deleteDoc,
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
  deleteObject,
  getDownloadURL,
  ref as storageRef,
  uploadBytes,
} from 'firebase/storage';
import {
  COURSES as STARTER_COURSES,
  REVIEWS as STARTER_REVIEWS,
} from '../data/siteData';
import type {
  CourseItem,
  EnquiryRecord,
  EnquiryStatus,
  FeeStatus,
  InterestCategory,
  ManagedCourse,
  ManagedGalleryItem,
  ManagedTestimonial,
  ManagedVideo,
  RegistrationRecord,
} from '../types';
import { parseYouTubeUrl } from '../utils/youtube';
import {
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from './firebase';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function clamp(str: string, max: number): string {
  return str.trim().slice(0, max);
}

function mapCourseDoc(id: string, data: Record<string, unknown>): ManagedCourse {
  return {
    id,
    slug: String(data.slug || id),
    title: String(data.title || ''),
    interest: (data.interest as InterestCategory) || 'Robotics & Electronics',
    classRange: String(data.classRange || ''),
    classes: Array.isArray(data.classes) ? data.classes.map(Number) : [],
    sessionsLabel: String(data.sessionsLabel || ''),
    sessionCount: Number(data.sessionCount || 1),
    durationLabel: String(data.durationLabel || ''),
    modeLabel: String(data.modeLabel || ''),
    feeLabel: String(data.feeLabel || ''),
    feeNote: String(data.feeNote || ''),
    outcomeSummary: String(data.outcomeSummary || ''),
    highlightLine: String(data.highlightLine || ''),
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

function mapEnquiryDoc(id: string, data: Record<string, unknown>): EnquiryRecord {
  return {
    id,
    childName: String(data.childName || ''),
    childClass: String(data.childClass || ''),
    courseSlug: String(data.courseSlug || ''),
    courseTitle: String(data.courseTitle || ''),
    parentName: String(data.parentName || ''),
    phone: String(data.phone || ''),
    email: String(data.email || ''),
    preferredBatchTime: String(data.preferredBatchTime || ''),
    message: String(data.message || ''),
    consent: Boolean(data.consent),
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

// -----------------------------------------------------------------------------
// PUBLIC WRITE-ONLY ENQUIRY SUBMISSION
// -----------------------------------------------------------------------------
export interface SubmitEnquiryInput {
  childName: string;
  childClass: string;
  courseSlug: string;
  courseTitle: string;
  parentName: string;
  phone: string;
  email: string;
  preferredBatchTime: string;
  message: string;
  consent: boolean;
}

export async function submitPublicEnquiry(input: SubmitEnquiryInput): Promise<string> {
  const path = 'enquiries';
  const safeSlug = clamp(input.courseSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-'), 80) || 'general';
  try {
    const ref = await addDoc(collection(db, path), {
      childName: clamp(input.childName, 100),
      childClass: clamp(input.childClass, 20),
      courseSlug: safeSlug,
      courseTitle: clamp(input.courseTitle, 120),
      parentName: clamp(input.parentName, 100),
      phone: input.phone.replace(/\D/g, '').slice(-10),
      email: clamp(input.email, 160),
      preferredBatchTime: clamp(input.preferredBatchTime, 120),
      message: clamp(input.message, 1000),
      consent: Boolean(input.consent),
      status: 'New',
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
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
  const regRef = doc(collection(db, 'registrations'));
  const enqRef = doc(db, 'enquiries', enquiry.id);
  const path = `registrations/${regRef.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(regRef, {
      enquiryId: enquiry.id,
      childName: clamp(enquiry.childName, 100),
      childClass: clamp(enquiry.childClass, 20),
      parentName: clamp(enquiry.parentName, 100),
      phone: enquiry.phone.replace(/\D/g, '').slice(-10),
      email: clamp(enquiry.email, 160),
      courseSlug: clamp(enquiry.courseSlug, 80),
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
    sessionsLabel: clamp(input.sessionsLabel, 50),
    sessionCount: Math.max(1, Math.min(200, Math.round(Number(input.sessionCount) || 1))),
    durationLabel: clamp(input.durationLabel, 60),
    modeLabel: clamp(input.modeLabel, 60),
    feeLabel: clamp(input.feeLabel, 60),
    feeNote: clamp(input.feeNote, 300),
    outcomeSummary: clamp(input.outcomeSummary, 400),
    highlightLine: clamp(input.highlightLine, 200),
    overview: clamp(input.overview, 2000),
    image: clamp(input.image || '', 500),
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
// ADMIN GALLERY MUTATIONS (Firebase Storage upload + Firestore metadata)
// -----------------------------------------------------------------------------
export async function uploadGalleryImageAdmin(
  file: File,
  meta: { title: string; caption: string; category: string; alt: string; order: number }
): Promise<ManagedGalleryItem> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please upload a JPEG, PNG, WebP, or GIF image file.');
  }
  if (file.size >= 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
  const pathInStorage = `gallery/${Date.now()}-${safeName}`;
  const fileRef = storageRef(storage, pathInStorage);

  await uploadBytes(fileRef, file, { contentType: file.type });
  const downloadUrl = await getDownloadURL(fileRef);

  const fsPath = 'gallery';
  try {
    const docRef = await addDoc(collection(db, fsPath), {
      title: clamp(meta.title, 120),
      caption: clamp(meta.caption, 400),
      category: clamp(meta.category, 60) || 'Showcase',
      type: 'photo',
      src: downloadUrl,
      storagePath: pathInStorage,
      alt: clamp(meta.alt || meta.title, 250),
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
      src: downloadUrl,
      storagePath: pathInStorage,
      alt: clamp(meta.alt || meta.title, 250),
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

export async function deleteGalleryItemAdmin(item: ManagedGalleryItem): Promise<void> {
  const path = `gallery/${item.id}`;
  try {
    await deleteDoc(doc(db, 'gallery', item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  if (item.storagePath) {
    try {
      await deleteObject(storageRef(storage, item.storagePath));
    } catch (err) {
      console.warn('Could not delete Storage object:', err);
    }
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
    image: clamp(input.image || '', 500),
    imageAlt: clamp(input.imageAlt || '', 200),
    approved: Boolean(input.approved),
    updatedAt: serverTimestamp(),
  };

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
    id: 'site-robotics',
    title: 'Robotics Course',
    category: 'Courses',
    caption: 'Hands-on robotics circuits, sensors, and builds.',
    src: '/images/Robotics.png',
    alt: 'Robotics course visual',
  },
  {
    id: 'site-stem',
    title: 'STEM Course',
    category: 'Courses',
    caption: 'Science, technology, engineering, and maths experiments.',
    src: '/images/STEM.png',
    alt: 'STEM course visual',
  },
  {
    id: 'site-vedic-maths',
    title: 'Vedic Maths Course',
    category: 'Courses',
    caption: 'Fast mental calculation strategies for school students.',
    src: '/images/Vedic_Maths.png',
    alt: 'Vedic Maths course visual',
  },
  {
    id: 'site-python',
    title: 'Python Coding Course',
    category: 'Courses',
    caption: 'Programming logic, games, and mini-projects in Python.',
    src: '/images/Python.png',
    alt: 'Python Coding course visual',
  },
  {
    id: 'site-design',
    title: 'Design & Animation Course',
    category: 'Courses',
    caption: 'Creative posters, visual storytelling, and beginner animation.',
    src: '/images/Design.png',
    alt: 'Design and Animation course visual',
  },
  {
    id: 'site-webdev',
    title: 'Web Development Course',
    category: 'Courses',
    caption: 'Building structured, responsive starter websites.',
    src: '/images/webdevelopment.png',
    alt: 'Web Development course visual',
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

export async function importDefaultCoursesAdmin(): Promise<{ added: number; skipped: number }> {
  const path = 'courses';
  try {
    const existingSnap = await getDocs(query(collection(db, path), limit(100)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const batch = writeBatch(db);
    let added = 0;
    let skipped = 0;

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
        sessionsLabel: course.sessionsLabel,
        sessionCount: course.sessionCount,
        durationLabel: course.durationLabel,
        modeLabel: course.modeLabel,
        feeLabel: course.feeLabel,
        feeNote: course.feeNote,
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

    if (added > 0) {
      await batch.commit();
    }
    return { added, skipped };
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
    'Status',
    'Child Name',
    'Class',
    'Course',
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
    item.status,
    item.childName,
    item.childClass,
    item.courseTitle,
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
  link.download = `topper-siksha-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
