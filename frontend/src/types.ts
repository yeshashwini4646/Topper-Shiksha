export type InterestCategory =
  | 'Robotics & Electronics'
  | 'Science & Maths'
  | 'Coding & Web'
  | 'Design & Creativity';

export interface SessionModule {
  sessionNumber: string;
  title: string;
  summary: string;
}

export interface CourseFaq {
  question: string;
  answer: string;
}

export interface CourseItem {
  id: string;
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
  illustrationVariant?: 'vedic' | 'design' | 'web';
  accentColor: 'marigold' | 'leaf' | 'coral' | 'ink';
  badges?: string[];
  gradeGroupId?: 'grade-1-2' | 'grade-3-5' | 'grade-6-9';
  skillsGained: string[];
  sessionPlan: SessionModule[];
  sampleProjects: {
    title: string;
    description: string;
  }[];
  batchTimings: {
    label: string;
    schedule: string;
    mode: string;
  }[];
  faqs: CourseFaq[];
}

export interface TrustStat {
  value: string;
  label: string;
  note: string;
}

export interface ReviewItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  course: string;
  city: string;
  type: 'parent' | 'student';
  image?: string;
  imageAlt?: string;
  rating?: number;
}

export interface GalleryItem {
  id: string;
  type: 'photo' | 'video';
  title: string;
  caption: string;
  category: string;
  src: string;
  alt: string;
  showOnHome?: boolean;
  durationLabel?: string;
  videoUrl?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface SummerCampTrack {
  id: string;
  title: string;
  classRange: string;
  duration: string;
  feeLabel: string;
  outcome: string;
  linkedCourseSlug: string;
}

export type EnquiryStatus = 'New' | 'Contacted' | 'Enrolled' | 'Closed';
export type EnquiryType = 'General' | 'Demo' | 'Free trial';
export type FeeStatus = 'Pending' | 'Partial' | 'Paid';

export interface ManagedCourse extends CourseItem {
  hidden: boolean;
  sortOrder: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ManagedGalleryItem extends GalleryItem {
  storagePath?: string;
  order: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ManagedTestimonial extends ReviewItem {
  approved: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ManagedVideo {
  id: string;
  title: string;
  youtubeUrl: string;
  youtubeId: string;
  isShort: boolean;
  order: number;
  createdAtMs: number;
  updatedAtMs: number;
}

// Single source of truth for video review badge labels — add new reviewer types here
// (and keep database/firestore.rules + database/firebase-blueprint.json in sync).
export const REVIEW_VIDEO_LABELS = ['Parent', 'Student', 'Principal'] as const;
export type ReviewVideoLabel = (typeof REVIEW_VIDEO_LABELS)[number];

export interface ManagedReviewVideo {
  id: string;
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
  createdAtMs: number;
  updatedAtMs: number;
}

export type KitItemKind = 'kit' | 'category';

export interface ManagedKitItem {
  id: string;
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
  createdAtMs: number;
  updatedAtMs: number;
}

export interface EnquiryRecord {
  id: string;
  childName: string;
  childClass: string;
  courseSlug: string;
  courseTitle: string;
  kitName?: string;
  parentName: string;
  phone: string;
  phoneVerified?: boolean;
  email: string;
  preferredBatchTime: string;
  message: string;
  consent: boolean;
  enquiryType?: EnquiryType;
  status: EnquiryStatus;
  notes: string;
  registrationId?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RegistrationRecord {
  id: string;
  enquiryId?: string;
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
  createdAtMs: number;
  updatedAtMs: number;
}

export type SchoolBoard = 'CBSE' | 'ICSE' | 'State' | 'Other';
export type SchoolRegistrationStatus = 'New' | 'Contacted' | 'Confirmed' | 'Rejected';

export interface SchoolRegistrationRecord {
  id: string;
  schoolName: string;
  board: SchoolBoard;
  address: string;
  city: string;
  pincode: string;
  contactName: string;
  designation: string;
  phone: string;
  phoneVerified?: boolean;
  email: string;
  studentCount: number;
  classes: number[];
  programs: string[];
  message: string;
  status: SchoolRegistrationStatus;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type TrainerAvailability =
  | 'Weekdays'
  | 'Weekends'
  | 'Both Weekdays & Weekends'
  | 'Full-time'
  | 'Part-time / Hourly';

export type TrainerRegistrationStatus = 'New' | 'Contacted' | 'Selected' | 'Rejected';

export interface TrainerRegistrationRecord {
  id: string;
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
  status: TrainerRegistrationStatus;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}
