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
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {
  deleteObject,
  getDownloadURL,
  ref as storageRef,
  uploadBytes,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js';
import { STARTER_COURSES } from './site-data.js';
import { parseYouTubeUrl } from './utils.js';
import {
  db,
  formatReadableError,
  handleFirestoreError,
  isQuotaExceededError,
  OperationType,
  storage,
} from './firebase.js';

function toMillis(val) {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function clamp(str, max) {
  return String(str || '').trim().slice(0, max);
}

function mapCourseDoc(id, data) {
  return {
    id,
    slug: String(data.slug || id),
    title: String(data.title || ''),
    interest: data.interest || 'Robotics & Electronics',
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
    accentColor: data.accentColor || 'ink',
    skillsGained: Array.isArray(data.skillsGained) ? data.skillsGained.map(String) : [],
    sessionPlan: Array.isArray(data.sessionPlan) ? data.sessionPlan : [],
    sampleProjects: Array.isArray(data.sampleProjects) ? data.sampleProjects : [],
    batchTimings: Array.isArray(data.batchTimings) ? data.batchTimings : [],
    faqs: Array.isArray(data.faqs) ? data.faqs : [],
    hidden: Boolean(data.hidden),
    sortOrder: Number(data.sortOrder ?? 0),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapGalleryDoc(id, data) {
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

function mapTestimonialDoc(id, data) {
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

function mapVideoDoc(id, data) {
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

function mapEnquiryDoc(id, data) {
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
    enquiryType: data.enquiryType === 'Free trial' ? 'Free trial' : 'General',
    status: data.status || 'New',
    notes: String(data.notes || ''),
    registrationId: typeof data.registrationId === 'string' && data.registrationId ? data.registrationId : undefined,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapRegistrationDoc(id, data) {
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
    feeStatus: data.feeStatus || 'Pending',
    notes: String(data.notes || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

// -----------------------------------------------------------------------------
// PUBLIC READS (Strictly match Firestore security rules)
// -----------------------------------------------------------------------------
export async function fetchPublicCourses() {
  const path = 'courses';
  try {
    const q = query(collection(db, path), where('hidden', '==', false), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCourseDoc(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicGallery() {
  const path = 'gallery';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapGalleryDoc(d.id, d.data()))
      .sort((a, b) => a.order - b.order || a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicTestimonials() {
  const path = 'testimonials';
  try {
    const q = query(collection(db, path), where('approved', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapTestimonialDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicVideos() {
  const path = 'videos';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapVideoDoc(d.id, d.data()))
      .sort((a, b) => a.order - b.order || a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadPublicData() {
  try {
    const [courses, gallery, testimonials, videos] = await Promise.all([
      fetchPublicCourses(),
      fetchPublicGallery(),
      fetchPublicTestimonials(),
      fetchPublicVideos(),
    ]);
    return { courses, gallery, testimonials, videos, error: null };
  } catch (err) {
    return {
      courses: [],
      gallery: [],
      testimonials: [],
      videos: [],
      error: isQuotaExceededError(err)
        ? `Daily database quota exceeded (${formatReadableError(err)}).`
        : formatReadableError(err),
    };
  }
}

// -----------------------------------------------------------------------------
// PUBLIC WRITE-ONLY ENQUIRY SUBMISSION
// -----------------------------------------------------------------------------
export async function submitPublicEnquiry(input) {
  const path = 'enquiries';
  const safeSlug = clamp(String(input.courseSlug || '').toLowerCase().replace(/[^a-z0-9-]/g, '-'), 80) || 'general';
  try {
    const ref = await addDoc(collection(db, path), {
      childName: clamp(input.childName, 100),
      childClass: clamp(input.childClass, 20),
      courseSlug: safeSlug,
      courseTitle: clamp(input.courseTitle, 120),
      parentName: clamp(input.parentName, 100),
      phone: String(input.phone || '').replace(/\D/g, '').slice(-10),
      email: clamp(input.email, 160),
      preferredBatchTime: clamp(input.preferredBatchTime, 120),
      message: clamp(input.message, 1000),
      consent: Boolean(input.consent),
      enquiryType: input.enquiryType === 'Free trial' ? 'Free trial' : 'General',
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
export async function fetchAllCoursesAdmin() {
  const path = 'courses';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => mapCourseDoc(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllTestimonialsAdmin() {
  const path = 'testimonials';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => mapTestimonialDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllEnquiriesAdmin() {
  const path = 'enquiries';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    return snap.docs
      .map((d) => mapEnquiryDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllRegistrationsAdmin() {
  const path = 'registrations';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    return snap.docs
      .map((d) => mapRegistrationDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// -----------------------------------------------------------------------------
// ADMIN ENQUIRY MUTATIONS
// -----------------------------------------------------------------------------
export async function updateEnquiryAdmin(id, updates) {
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

export async function deleteEnquiryAdmin(id) {
  const path = `enquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'enquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function convertEnquiryToRegistration(enquiry, input) {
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
      phone: String(enquiry.phone || '').replace(/\D/g, '').slice(-10),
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
export async function createRegistrationAdmin(input) {
  const path = 'registrations';
  try {
    const ref = await addDoc(collection(db, path), {
      childName: clamp(input.childName, 100),
      childClass: clamp(input.childClass, 20),
      parentName: clamp(input.parentName, 100),
      phone: String(input.phone || '').replace(/\D/g, '').slice(-10),
      email: clamp(input.email, 160),
      courseSlug: clamp(String(input.courseSlug || '').toLowerCase().replace(/[^a-z0-9-]/g, '-'), 80),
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

export async function updateRegistrationAdmin(id, input) {
  const path = `registrations/${id}`;
  try {
    await updateDoc(doc(db, 'registrations', id), {
      childName: clamp(input.childName, 100),
      childClass: clamp(input.childClass, 20),
      parentName: clamp(input.parentName, 100),
      phone: String(input.phone || '').replace(/\D/g, '').slice(-10),
      email: clamp(input.email, 160),
      courseSlug: clamp(String(input.courseSlug || '').toLowerCase().replace(/[^a-z0-9-]/g, '-'), 80),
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

export async function deleteRegistrationAdmin(id) {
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
export async function saveCourseAdmin(input, isNew) {
  const slug = clamp(
    String(input.slug || '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, ''),
    80
  );
  const path = `courses/${slug}`;
  const payload = {
    slug,
    title: clamp(input.title, 100),
    interest: input.interest,
    classRange: clamp(input.classRange, 40),
    classes: (input.classes || []).slice(0, 12),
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
    skillsGained: (input.skillsGained || []).slice(0, 20).map((s) => clamp(s, 200)).filter(Boolean),
    sessionPlan: (input.sessionPlan || []).slice(0, 25),
    sampleProjects: (input.sampleProjects || []).slice(0, 12),
    batchTimings: (input.batchTimings || []).slice(0, 10),
    faqs: (input.faqs || []).slice(0, 15),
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

export async function toggleCourseHiddenAdmin(slug, hidden) {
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

export async function deleteCourseAdmin(slug) {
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
export async function uploadGalleryImageAdmin(file, meta) {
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

export async function reorderGalleryAdmin(itemA, itemB) {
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

export async function deleteGalleryItemAdmin(item) {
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
export async function saveTestimonialAdmin(input, id) {
  const path = id ? `testimonials/${id}` : 'testimonials';
  const payload = {
    quote: clamp(input.quote, 800),
    author: clamp(input.author, 100),
    role: clamp(input.role, 100),
    course: clamp(input.course, 100),
    city: clamp(input.city, 80),
    type: input.type === 'student' ? 'student' : 'parent',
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

export async function toggleTestimonialApprovedAdmin(id, approved) {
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

export async function deleteTestimonialAdmin(id) {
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
export async function addVideoAdmin(input) {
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

export async function reorderVideosAdmin(itemA, itemB) {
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

export async function deleteVideoAdmin(id) {
  const path = `videos/${id}`;
  try {
    await deleteDoc(doc(db, 'videos', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Non-logo, non-course image files in public/images/
const SITE_GALLERY_IMPORT_ITEMS = [
  { id: 'site-gallery-1', title: 'Student Workshop Moment 1', category: 'Classroom', caption: 'Students practising hands-on activities at Topper Shiksha.', src: '/images/gallery%201.png', alt: 'Topper Shiksha student workshop moment 1' },
  { id: 'site-gallery-2', title: 'Student Workshop Moment 2', category: 'Classroom', caption: 'Guided project building and collaborative learning.', src: '/images/gallery%202.png', alt: 'Topper Shiksha student workshop moment 2' },
  { id: 'site-gallery-3', title: 'Student Workshop Moment 3', category: 'Classroom', caption: 'Interactive skill session led by Topper Shiksha mentors.', src: '/images/gallery%203.png', alt: 'Topper Shiksha student workshop moment 3' },
  { id: 'site-gallery-4', title: 'Student Workshop Moment 4', category: 'Classroom', caption: 'Students demonstrating their learning outcomes.', src: '/images/gallery%204.png', alt: 'Topper Shiksha student workshop moment 4' },
  { id: 'site-gallery-5', title: 'Student Workshop Moment 5', category: 'Classroom', caption: 'Practical classroom activity showcase.', src: '/images/gallery%205.png', alt: 'Topper Shiksha student workshop moment 5' },
  { id: 'site-cert', title: 'Course Completion Certificate', category: 'Certificates', caption: 'Sample Topper Shiksha completion certificate awarded after projects.', src: '/images/cert.png', alt: 'Topper Shiksha course completion certificate' },
  { id: 'site-feedback-1', title: 'Student Feedback 1', category: 'Feedback', caption: 'Student feedback snapshot from a Topper Shiksha batch.', src: '/images/student%20feedback%201.png', alt: 'Student feedback 1' },
  { id: 'site-feedback-2', title: 'Student Feedback 2', category: 'Feedback', caption: 'Student feedback snapshot from a Topper Shiksha batch.', src: '/images/student%20feedback%202.png', alt: 'Student feedback 2' },
  { id: 'site-feedback-3', title: 'Student Feedback 3', category: 'Feedback', caption: 'Student feedback snapshot from a Topper Shiksha batch.', src: '/images/student%20feedback%203.png', alt: 'Student feedback 3' },
  { id: 'site-feedback-4', title: 'Student Feedback 4', category: 'Feedback', caption: 'Student feedback snapshot from a Topper Shiksha batch.', src: '/images/student%20feedback%204.png', alt: 'Student feedback 4' },
];

export async function importDefaultCoursesAdmin() {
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
        hidden: false,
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

export async function importSiteImagesToGalleryAdmin() {
  const path = 'gallery';
  try {
    const existingSnap = await getDocs(query(collection(db, path), limit(200)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const existingSrcs = new Set(existingSnap.docs.map((d) => String(d.data().src || '')));
    let nextOrder =
      existingSnap.docs.reduce((max, d) => {
        const val = Number(d.data().order ?? -1);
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

// Explicit one-time admin starter data import (courses & gallery only — never imports placeholder reviews)
export async function importStarterCatalogAdmin({ includeCourses, includeGallery }) {
  let count = 0;
  if (includeCourses) {
    const res = await importDefaultCoursesAdmin();
    count += res.added;
  }
  if (includeGallery) {
    const res = await importSiteImagesToGalleryAdmin();
    count += res.added;
  }
  return count;
}

// -----------------------------------------------------------------------------
// SAFE CSV EXPORT (prevents spreadsheet formula injection)
// -----------------------------------------------------------------------------
function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function downloadEnquiriesCsv(enquiries) {
  const headers = [
    'Date',
    'Type',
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
    item.enquiryType === 'Free trial' ? 'Free trial' : 'General',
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
