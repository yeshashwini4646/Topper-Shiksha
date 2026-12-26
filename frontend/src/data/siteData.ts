import {
  CourseItem,
  FaqItem,
  GalleryItem,
  InterestCategory,
  ReviewItem,
  SummerCampTrack,
  TrustStat,
} from '../types';
import {
  COURSE_MODE_LABEL,
  COURSE_OVERVIEW_DEFAULT,
  COURSE_SESSION_COUNT,
  COURSE_SESSIONS_LABEL,
  getCourseDescription,
} from '../utils/courseMeta';

/**
 * SINGLE EDITABLE CONTENT FILE FOR TOPPER SHIKSHA
 * Replace every marked placeholder ([...], example domain, sample phone number,
 * fee figures, and sample reviews) with verified institute details before launch.
 *
 * USER IMAGE ASSETS (place these files in public/images/):
 * - logo2.svg (missing — light background)
 * - logo-white.svg (present — copied from uploaded logo-white.png SVG)
 * - feature.png (missing — hero/camp photo)
 * - Robotics.png (present)
 * - STEM.png (present)
 * - Vedic_Maths.png (present)
 * - Python.png (present)
 * - Design.png (present)
 * - abacus.png (present)
 * - calligraphy.png (present)
 * - chess.png (present)
 * - painting.png (present)
 * - spellbee.png (present)
 * - storytelling.png (present)
 * - cert.png (present)
 * - gallery 1.png – gallery 5.png (present)
 * - student feedback 1.png – student feedback 4.png (present)
 */

export const SITE_INFO = {
  brandName: 'Topper Shiksha',
  companyName: 'SmartPath EduTech Private Limited',
  tagline: 'Practical skill courses for curious school students across India.',
  phoneDisplay: '+91 9535801046',
  phoneHref: 'tel:+919535801046',
  whatsappNumber: '919535801046',
  whatsappMessage: 'Hi! I want to know about your courses.',
  whatsappHref:
    'https://wa.me/919535801046?text=Hi!%20I%20want%20to%20know%20about%20your%20courses.',
  email: 'contact@toppershiksha.in',
  emailHref: 'mailto:contact@toppershiksha.in',
  addressLine: '224, 3rd floor, Ranka Junction, KR Puram, Bangalore',
  addressMapsUrl: 'https://maps.app.goo.gl/Ebww5Tp8LaGhjLUSA',
  // Paste your exact Google Business Profile / Google Reviews link here:
  googleReviewsUrl: '',
  officeHours: 'Mon – Sat, 9:30 AM – 6:30 PM IST',
  socialLinks: [
    {
      label: 'YouTube',
      href: 'https://www.youtube.com/@TOPPERSHIKSHA',
      platform: 'youtube' as const,
      ariaLabel: 'Visit Topper Shiksha on YouTube (opens in a new tab)',
    },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/company/topper-shiksha/',
      platform: 'linkedin' as const,
      ariaLabel: 'Visit Topper Shiksha on LinkedIn (opens in a new tab)',
    },
    {
      label: 'Facebook',
      href: 'https://www.facebook.com/toppershiksha',
      platform: 'facebook' as const,
      ariaLabel: 'Visit Topper Shiksha on Facebook (opens in a new tab)',
    },
    {
      label: 'Instagram',
      href: 'https://www.instagram.com/toppershikshaofficial',
      platform: 'instagram' as const,
      ariaLabel: 'Visit Topper Shiksha on Instagram (opens in a new tab)',
    },
    {
      label: 'WhatsApp',
      href: 'https://wa.me/919535801046?text=Hi!%20I%20want%20to%20know%20about%20your%20courses.',
      platform: 'whatsapp' as const,
      ariaLabel: 'Chat with Topper Shiksha on WhatsApp (opens in a new tab)',
    },
  ],
  logoLight: '/assets/aistudio/topper_shiksha_logo._f597dcac.jfif',
  logoDark: '/images/logo-white.svg',
  heroImage: '/images/hero-poster.jpg',
  heroImageAlt: 'Topper Shiksha students engaged in hands-on skill learning',
  certificateImage: '/images/cert.png',
  certificateImageAlt: 'Sample Topper Shiksha course completion certificate',
  summerCampImage: '/assets/aistudio/summer-camp_9866e2b8.png',
  summerCampImageAlt: 'Summer Camp – Build, Code, Play: Robotics for Kids',
};

export const CLASS_OPTIONS = [
  { value: 1, label: 'Grade 1' },
  { value: 2, label: 'Grade 2' },
  { value: 3, label: 'Grade 3' },
  { value: 4, label: 'Grade 4' },
  { value: 5, label: 'Grade 5' },
  { value: 6, label: 'Grade 6' },
  { value: 7, label: 'Grade 7' },
  { value: 8, label: 'Grade 8' },
  { value: 9, label: 'Grade 9' },
];

export const INTEREST_OPTIONS: InterestCategory[] = [
  'Robotics & Electronics',
  'Science & Maths',
  'Coding & Web',
  'Design & Creativity',
];

// Institute reach statistics
export const TRUST_STATS: TrustStat[] = [
  {
    value: '270+',
    label: 'Schools',
    note: '',
  },
  {
    value: '150K+',
    label: 'Students',
    note: '',
  },
  {
    value: '18+',
    label: 'Cities',
    note: '',
  },
];

export const WHY_US_POINTS = [
  {
    title: 'Expert teachers who match school pace',
    description:
      'Small live batches led by trained mentors who explain concepts step by step, welcome questions, and give calm feedback to every child.',
    detail: 'Structured doubt-clearing included in every session',
  },
  {
    title: 'Hands-on building in every class',
    description:
      'Students spend class time wiring sensors, testing experiments, practising mental maths, or shipping working apps instead of sitting through lectures.',
    detail: 'Guided projects and clear take-home exercises',
  },
  {
    title: 'Recognised completion certificate',
    description:
      'Every student who completes the course project earns a printed and digital Topper Shiksha certificate documenting the skills they practised.',
    detail: 'Ready for school portfolios and activity records',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Choose a course',
    description:
      'Match your child’s class and interest with the right skill track in under a minute.',
  },
  {
    number: '02',
    title: 'Book an enquiry',
    description:
      'Share your phone number and our academic team will call or WhatsApp with batch options.',
  },
  {
    number: '03',
    title: 'Join the class',
    description:
      'Attend guided online or offline sessions with regular updates and project check-ins.',
  },
  {
    number: '04',
    title: 'Get certified',
    description:
      'Present a final student project and receive a completion certificate for the course.',
  },
];

function buildCourseEntry(input: {
  slug: string;
  title: string;
  gradeGroupId: 'grade-1-2' | 'grade-3-5' | 'grade-6-9';
  classRange: string;
  classes: number[];
  interest: InterestCategory;
  accentColor: CourseItem['accentColor'];
  badges?: string[];
  image?: string;
  imageAlt?: string;
}): CourseItem {
  const badgeList = input.badges && input.badges.length > 0 ? input.badges : [];
  const description = getCourseDescription({ title: input.title, outcomeSummary: '', overview: '' });
  return {
    id: input.slug,
    slug: input.slug,
    title: input.title,
    interest: input.interest,
    classRange: input.classRange,
    classes: input.classes,
    gradeGroupId: input.gradeGroupId,
    badges: badgeList,
    sessionsLabel: COURSE_SESSIONS_LABEL,
    sessionCount: COURSE_SESSION_COUNT,
    durationLabel: '',
    modeLabel: COURSE_MODE_LABEL,
    feeLabel: '',
    feeNote: '',
    outcomeSummary: description,
    highlightLine: badgeList.join(', '),
    overview: description || COURSE_OVERVIEW_DEFAULT,
    image: input.image,
    imageAlt: input.imageAlt,
    accentColor: input.accentColor,
    skillsGained: [],
    sessionPlan: [],
    sampleProjects: [],
    batchTimings: [],
    faqs: [],
  };
}

export const COURSES: CourseItem[] = [
  // Grade 1 & 2
  buildCourseEntry({
    slug: 'robotics-g1-2',
    title: 'Robotics',
    gradeGroupId: 'grade-1-2',
    classRange: 'Grade 1 & 2',
    classes: [1, 2],
    interest: 'Robotics & Electronics',
    accentColor: 'marigold',
    badges: ['Kit'],
    image: '/images/Robotics.png',
    imageAlt: 'Topper Shiksha Robotics course cover image',
  }),
  buildCourseEntry({
    slug: 'stem-g1-2',
    title: 'STEM',
    gradeGroupId: 'grade-1-2',
    classRange: 'Grade 1 & 2',
    classes: [1, 2],
    interest: 'Science & Maths',
    accentColor: 'leaf',
    badges: ['Kit'],
    image: '/images/STEM.png',
    imageAlt: 'Topper Shiksha STEM course cover image',
  }),
  buildCourseEntry({
    slug: 'chess-g1-2',
    title: 'Chess',
    gradeGroupId: 'grade-1-2',
    classRange: 'Grade 1 & 2',
    classes: [1, 2],
    interest: 'Science & Maths',
    accentColor: 'ink',
    badges: ['Kit'],
    image: '/images/chess.png',
    imageAlt: 'Topper Shiksha Chess course cover image',
  }),
  buildCourseEntry({
    slug: 'spell-bee-g1-2',
    title: 'Spell Bee',
    gradeGroupId: 'grade-1-2',
    classRange: 'Grade 1 & 2',
    classes: [1, 2],
    interest: 'Design & Creativity',
    accentColor: 'coral',
    image: '/images/spellbee.png',
    imageAlt: 'Topper Shiksha Spell Bee course cover image',
  }),
  buildCourseEntry({
    slug: 'painting-g1-2',
    title: 'Painting',
    gradeGroupId: 'grade-1-2',
    classRange: 'Grade 1 & 2',
    classes: [1, 2],
    interest: 'Design & Creativity',
    accentColor: 'coral',
    badges: ['Kit'],
    image: '/images/painting.png',
    imageAlt: 'Topper Shiksha Painting course cover image',
  }),
  buildCourseEntry({
    slug: 'calligraphy-g1-2',
    title: 'Calligraphy',
    gradeGroupId: 'grade-1-2',
    classRange: 'Grade 1 & 2',
    classes: [1, 2],
    interest: 'Design & Creativity',
    accentColor: 'marigold',
    badges: ['Kit'],
    image: '/images/calligraphy.png',
    imageAlt: 'Topper Shiksha Calligraphy course cover image',
  }),
  buildCourseEntry({
    slug: 'storytelling-g1-2',
    title: 'Storytelling',
    gradeGroupId: 'grade-1-2',
    classRange: 'Grade 1 & 2',
    classes: [1, 2],
    interest: 'Design & Creativity',
    accentColor: 'leaf',
    image: '/images/storytelling.png',
    imageAlt: 'Topper Shiksha Storytelling course cover image',
  }),
  buildCourseEntry({
    slug: 'abacus-g1-2',
    title: 'Abacus',
    gradeGroupId: 'grade-1-2',
    classRange: 'Grade 1 & 2',
    classes: [1, 2],
    interest: 'Science & Maths',
    accentColor: 'marigold',
    badges: ['Kit'],
    image: '/images/abacus.png',
    imageAlt: 'Topper Shiksha Abacus course cover image',
  }),

  // Grade 3–5
  buildCourseEntry({
    slug: 'robotics-g3-5',
    title: 'Robotics',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Robotics & Electronics',
    accentColor: 'marigold',
    badges: ['Kit'],
    image: '/images/Robotics.png',
    imageAlt: 'Topper Shiksha Robotics course cover image',
  }),
  buildCourseEntry({
    slug: 'drones-g3-5',
    title: 'Drones',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Robotics & Electronics',
    accentColor: 'ink',
    image: '/images/drone.avif',
    imageAlt: 'Topper Shiksha Drones course cover image',
  }),
  buildCourseEntry({
    slug: 'painting-g3-5',
    title: 'Painting',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Design & Creativity',
    accentColor: 'coral',
    badges: ['Kit'],
    image: '/images/painting.png',
    imageAlt: 'Topper Shiksha Painting course cover image',
  }),
  buildCourseEntry({
    slug: 'chess-g3-5',
    title: 'Chess',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Science & Maths',
    accentColor: 'ink',
    badges: ['Kit'],
    image: '/images/chess.png',
    imageAlt: 'Topper Shiksha Chess course cover image',
  }),
  buildCourseEntry({
    slug: 'spell-bee-g3-5',
    title: 'Spell Bee',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Design & Creativity',
    accentColor: 'coral',
    image: '/images/spellbee.png',
    imageAlt: 'Topper Shiksha Spell Bee course cover image',
  }),
  buildCourseEntry({
    slug: 'design-animation-g3-5',
    title: 'Design & Animation',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Design & Creativity',
    accentColor: 'coral',
    badges: ['Lab'],
    image: '/images/Design.png',
    imageAlt: 'Topper Shiksha Design & Animation course cover image',
  }),
  buildCourseEntry({
    slug: 'calligraphy-g3-5',
    title: 'Calligraphy',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Design & Creativity',
    accentColor: 'marigold',
    badges: ['Kit'],
    image: '/images/calligraphy.png',
    imageAlt: 'Topper Shiksha Calligraphy course cover image',
  }),
  buildCourseEntry({
    slug: 'vedic-maths-g3-5',
    title: 'Vedic Maths',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Science & Maths',
    accentColor: 'coral',
    image: '/images/Vedic_Maths.png',
    imageAlt: 'Topper Shiksha Vedic Maths course cover image',
  }),
  buildCourseEntry({
    slug: 'french-g3-5',
    title: 'French',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Design & Creativity',
    accentColor: 'leaf',
    image: '/images/french.webp',
    imageAlt: 'Topper Shiksha French course cover image',
  }),
  buildCourseEntry({
    slug: 'german-g3-5',
    title: 'German',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Design & Creativity',
    accentColor: 'leaf',
    image: '/images/german.png',
    imageAlt: 'Topper Shiksha German course cover image',
  }),
  buildCourseEntry({
    slug: 'stem-g3-5',
    title: 'STEM',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Science & Maths',
    accentColor: 'leaf',
    badges: ['Kit'],
    image: '/images/STEM.png',
    imageAlt: 'Topper Shiksha STEM course cover image',
  }),
  buildCourseEntry({
    slug: 'spanish-g3-5',
    title: 'Spanish',
    gradeGroupId: 'grade-3-5',
    classRange: 'Grade 3–5',
    classes: [3, 4, 5],
    interest: 'Design & Creativity',
    accentColor: 'marigold',
    image: '/images/spanish.png',
    imageAlt: 'Topper Shiksha Spanish course cover image',
  }),

  // Grade 6–9
  buildCourseEntry({
    slug: 'robotics-ai-coding-g6-9',
    title: 'Robotics with AI & Coding',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Robotics & Electronics',
    accentColor: 'marigold',
    badges: ['Kit + Lab'],
    image: '/images/Robotics.png',
    imageAlt: 'Topper Shiksha Robotics with AI & Coding course cover image',
  }),
  buildCourseEntry({
    slug: 'drones-aeromodelling-g6-9',
    title: 'Drones & Aeromodelling',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Robotics & Electronics',
    accentColor: 'ink',
    badges: ['Robotics Lab'],
    image: '/images/drone.avif',
    imageAlt: 'Topper Shiksha Drones & Aeromodelling course cover image',
  }),
  buildCourseEntry({
    slug: 'mandala-art-g6-9',
    title: 'Mandala Art',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Design & Creativity',
    accentColor: 'coral',
    badges: ['Kit'],
    image: '/images/mandala-art.jpg',
    imageAlt: 'Topper Shiksha Mandala Art course cover image',
  }),
  buildCourseEntry({
    slug: 'chess-g6-9',
    title: 'Chess',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Science & Maths',
    accentColor: 'ink',
    badges: ['Kit'],
    image: '/images/chess.png',
    imageAlt: 'Topper Shiksha Chess course cover image',
  }),
  buildCourseEntry({
    slug: 'french-g6-9',
    title: 'French',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Design & Creativity',
    accentColor: 'leaf',
    image: '/images/french.webp',
    imageAlt: 'Topper Shiksha French course cover image',
  }),
  buildCourseEntry({
    slug: 'german-g6-9',
    title: 'German',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Design & Creativity',
    accentColor: 'leaf',
    image: '/images/german.png',
    imageAlt: 'Topper Shiksha German course cover image',
  }),
  buildCourseEntry({
    slug: 'spanish-g6-9',
    title: 'Spanish',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Design & Creativity',
    accentColor: 'marigold',
    image: '/images/spanish.png',
    imageAlt: 'Topper Shiksha Spanish course cover image',
  }),
  buildCourseEntry({
    slug: 'entrepreneurship-g6-9',
    title: 'Entrepreneurship',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Science & Maths',
    accentColor: 'marigold',
    image: '/images/entrepreneurship.png',
    imageAlt: 'Topper Shiksha Entrepreneurship course cover image',
  }),
  buildCourseEntry({
    slug: 'game-development-python-g6-9',
    title: 'Game Development Using Python',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Coding & Web',
    accentColor: 'ink',
    badges: ['Lab'],
    image: '/images/Python.png',
    imageAlt: 'Topper Shiksha Game Development Using Python course cover image',
  }),
  buildCourseEntry({
    slug: 'basic-tailoring-g6-9',
    title: 'Basic Tailoring',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Design & Creativity',
    accentColor: 'coral',
    badges: ['Kit'],
    image: '/images/basic-tailoring.avif',
    imageAlt: 'Topper Shiksha Basic Tailoring course cover image',
  }),
  buildCourseEntry({
    slug: 'cyber-security-ethical-hacking-g6-9',
    title: 'Cyber Security & Ethical Hacking',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Coding & Web',
    accentColor: 'ink',
    badges: ['Lab'],
    image: '/images/cybersecurity-ethical-hacking.jpg',
    imageAlt: 'Topper Shiksha Cyber Security & Ethical Hacking course cover image',
  }),
  buildCourseEntry({
    slug: 'design-animation-g6-9',
    title: 'Design & Animation',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Design & Creativity',
    accentColor: 'coral',
    badges: ['Lab'],
    image: '/images/Design.png',
    imageAlt: 'Topper Shiksha Design & Animation course cover image',
  }),
  buildCourseEntry({
    slug: 'stem-g6-9',
    title: 'STEM',
    gradeGroupId: 'grade-6-9',
    classRange: 'Grade 6–9',
    classes: [6, 7, 8, 9],
    interest: 'Science & Maths',
    accentColor: 'leaf',
    badges: ['Kit'],
    image: '/images/STEM.png',
    imageAlt: 'Topper Shiksha STEM course cover image',
  }),
];

// Clearly marked placeholder reviews — replace with verified parent/student quotes
export const REVIEWS: ReviewItem[] = [
  {
    id: 'r1',
    quote:
      '[Placeholder parent review: Add a real quote about how the child enjoyed hands-on robotics or coding sessions and shared weekly project updates at home.]',
    author: 'Parent Name (Placeholder)',
    role: 'Parent of Class 7 student',
    course: 'Robotics',
    city: '[City]',
    type: 'parent',
    image: '/images/student%20feedback%201.png',
    imageAlt: 'Student receiving Topper Shiksha course completion certificate',
  },
  {
    id: 'r2',
    quote:
      '[Placeholder student review: Add a short reflection from a student on building their first solar car or Python quiz app with mentor support.]',
    author: 'Student Name (Placeholder)',
    role: 'Class 8 student',
    course: 'Game Development Using Python',
    city: '[City]',
    type: 'student',
    image: '/images/student%20feedback%202.png',
    imageAlt: 'Student certificate presentation photo 2',
  },
  {
    id: 'r3',
    quote:
      '[Placeholder parent review: Add a verified testimonial describing calm teaching pace, batch timing convenience, and exam confidence in maths.]',
    author: 'Parent Name (Placeholder)',
    role: 'Parent of Class 5 student',
    course: 'Vedic Maths',
    city: '[City]',
    type: 'parent',
    image: '/images/student%20feedback%203.png',
    imageAlt: 'Student certificate presentation photo 3',
  },
  {
    id: 'r4',
    quote:
      '[Placeholder parent review: Add feedback about the summer camp experience, teacher attentiveness, and the final project demonstration.]',
    author: 'Parent Name (Placeholder)',
    role: 'Parent of Class 6 student',
    course: 'Summer Camp',
    city: '[City]',
    type: 'parent',
    image: '/images/student%20feedback%204.png',
    imageAlt: 'Student certificate presentation photo 4',
  },
];

// Classroom photo gallery using your exact uploaded files in public/images/
export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'g1',
    type: 'photo',
    title: 'Robotics & coding lab session',
    caption: 'Students building microcontroller circuits and testing code live in class.',
    category: 'Robotics & Coding',
    src: '/images/gallery%201.png',
    alt: 'Classroom collage showing students working on electronics circuits and laptops',
  },
  {
    id: 'g2',
    type: 'photo',
    title: 'Hands-on school workshop',
    caption: 'Group building kits and creative classroom demonstrations.',
    category: 'Workshop',
    src: '/images/gallery%202.png',
    alt: 'Classroom collage showing students opening STEM kits and presenting drawings',
  },
  {
    id: 'g3',
    type: 'photo',
    title: 'Student classroom activities',
    caption: 'Real snapshots from Topper Shiksha skill sessions.',
    category: 'Classroom',
    src: '/images/gallery%203.png',
    alt: 'Gallery collage 3 from Topper Shiksha student sessions',
  },
  {
    id: 'g4',
    type: 'photo',
    title: 'Project building & teamwork',
    caption: 'Students collaborating and practising hands-on concepts together.',
    category: 'Projects',
    src: '/images/gallery%204.png',
    alt: 'Gallery collage 4 from Topper Shiksha student workshops',
  },
  {
    id: 'g5',
    type: 'photo',
    title: 'Guided mentoring session',
    caption: 'Interactive skill learning led by classroom mentors.',
    category: 'Mentoring',
    src: '/images/gallery%205.png',
    alt: 'Gallery collage 5 from Topper Shiksha mentoring workshops',
  },
  {
    id: 'g6',
    type: 'photo',
    title: 'Course completion certificate',
    caption: 'Sample Topper Shiksha course completion certificate awarded on project completion.',
    category: 'Certificate',
    src: '/images/cert.png',
    alt: 'Topper Shiksha course completion certificate',
  },
];

export const HOME_FAQS: FaqItem[] = [
  {
    question: 'Which age groups and classes can join?',
    answer:
      'Courses are grouped for Grade 1 & 2, Grade 3–5, and Grade 6–9 so the pace and activities fit each grade band comfortably.',
  },
  {
    question: 'Are classes held online or offline?',
    answer:
      'We support both live online batches and in-person campus/school workshops where available. When you send an enquiry, our counsellor shares the exact options for your city.',
  },
  {
    question: 'What are the batch timings?',
    answer:
      'Regular batches run on weekday evenings (after school hours) and weekends so they do not clash with school homework, coaching, or sports.',
  },
  {
    question: 'How are course fees structured?',
    answer:
      'Fees depend on the chosen course, online or offline mode, and whether a hardware kit is included. Contact us or message us on WhatsApp for the current fee sheet.',
  },
  {
    question: 'Will my child receive a certificate?',
    answer:
      'Yes. Students who complete the sessions and present their course project receive a Topper Shiksha completion certificate mentioning the course and core skills practised.',
  },
];

export const SUMMER_CAMP_TRACKS: SummerCampTrack[] = [
  {
    id: 'camp-junior',
    title: 'Junior Makers Camp',
    classRange: 'Grade 3–5',
    duration: 'Contact us for details',
    feeLabel: '',
    outcome: 'Build a solar mini-car, paper circuit greeting card, and fun Vedic maths games.',
    linkedCourseSlug: 'stem-g3-5',
  },
  {
    id: 'camp-robotics',
    title: 'Robotics & Coding Sprint',
    classRange: 'Grade 6–9',
    duration: 'Contact us for details',
    feeLabel: '',
    outcome: 'Assemble a smart sensor model and code an interactive quiz game from scratch.',
    linkedCourseSlug: 'robotics-ai-coding-g6-9',
  },
  {
    id: 'camp-creator',
    title: 'Young Digital Creators',
    classRange: 'Grade 6–9',
    duration: 'Contact us for details',
    feeLabel: '',
    outcome: 'Design a poster series, animate a short story clip, and launch a starter web page.',
    linkedCourseSlug: 'design-animation-g6-9',
  },
];

export function buildWhatsAppUrl(customMessage?: string): string {
  const text = encodeURIComponent(customMessage || SITE_INFO.whatsappMessage);
  return `https://wa.me/${SITE_INFO.whatsappNumber}?text=${text}`;
}
