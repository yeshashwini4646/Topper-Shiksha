export { buildWhatsAppUrl } from './utils.js';

export const SITE_INFO = {
  brandName: 'Topper Shiksha',
  companyName: 'SmartPath EduTech Private Limited',
  tagline: 'Practical skill courses for curious school students across India.',
  phoneDisplay: '+91 8147242633',
  phoneHref: 'tel:+918147242633',
  whatsappNumber: '919535801046',
  whatsappMessage: 'Hi! I want to know about your courses.',
  whatsappHref:
    'https://wa.me/919535801046?text=Hi!%20I%20want%20to%20know%20about%20your%20courses.',
  email: 'toppershiksha@gmail.com',
  emailHref: 'mailto:toppershiksha@gmail.com',
  addressLine: '224, 3rd floor, Ranka Junction, KR Puram, Bangalore',
  addressMapsUrl: 'https://maps.app.goo.gl/Ebww5Tp8LaGhjLUSA',
  officeHours: 'Mon – Sat, 9:30 AM – 6:30 PM IST',
  socialLinks: [
    {
      label: 'YouTube',
      href: 'https://www.youtube.com/@TOPPERSHIKSHA',
      platform: 'youtube',
      ariaLabel: 'Visit Topper Shiksha on YouTube (opens in a new tab)',
    },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/company/topper-shiksha/',
      platform: 'linkedin',
      ariaLabel: 'Visit Topper Shiksha on LinkedIn (opens in a new tab)',
    },
    {
      label: 'Facebook',
      href: 'https://www.facebook.com/toppershiksha',
      platform: 'facebook',
      ariaLabel: 'Visit Topper Shiksha on Facebook (opens in a new tab)',
    },
    {
      label: 'Instagram',
      href: 'https://www.instagram.com/toppershikshaofficial',
      platform: 'instagram',
      ariaLabel: 'Visit Topper Shiksha on Instagram (opens in a new tab)',
    },
    {
      label: 'WhatsApp',
      href: 'https://wa.me/919535801046?text=Hi!%20I%20want%20to%20know%20about%20your%20courses.',
      platform: 'whatsapp',
      ariaLabel: 'Chat with Topper Shiksha on WhatsApp (opens in a new tab)',
    },
  ],
  logoLight: '/images/logo2.svg',
  logoDark: '/images/logo-white.svg',
  heroImage: '/images/feature.png',
  heroImageAlt: 'Topper Shiksha students engaged in hands-on skill learning',
  certificateImage: '/images/cert.png',
  certificateImageAlt: 'Sample Topper Shiksha course completion certificate',
  summerCampImage: '/images/feature.png',
  summerCampImageAlt: 'Topper Shiksha Summer Camp workshop overview',
};

export const CLASS_OPTIONS = [
  { value: 3, label: 'Class 3' },
  { value: 4, label: 'Class 4' },
  { value: 5, label: 'Class 5' },
  { value: 6, label: 'Class 6' },
  { value: 7, label: 'Class 7' },
  { value: 8, label: 'Class 8' },
  { value: 9, label: 'Class 9' },
  { value: 10, label: 'Class 10' },
  { value: 11, label: 'Class 11' },
  { value: 12, label: 'Class 12' },
];

export const INTEREST_OPTIONS = [
  'Robotics & Electronics',
  'Science & Maths',
  'Coding & Web',
  'Design & Creativity',
];

export const BATCH_TIME_OPTIONS = [
  'Weekday evenings (4:30 PM – 6:30 PM)',
  'Weekend mornings (9:30 AM – 12:00 PM)',
  'Weekend afternoons (2:00 PM – 5:00 PM)',
  'Flexible / Not sure yet',
];

export const TRUST_STATS = [
  { value: '270+', label: 'Schools', note: '' },
  { value: '150K+', label: 'Students', note: '' },
  { value: '18+', label: 'Cities', note: '' },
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

export const STUDENT_BUILD_ITEMS = [
  {
    id: 'build-circuits',
    type: 'photo',
    title: 'Electronics Circuits',
    caption: 'Wiring real sensors and moving builds in class.',
    category: 'Circuits',
    src: '/images/gallery%201.png',
    alt: 'Students building electronics circuits and working with laptops in a workshop',
  },
  {
    id: 'build-kits',
    type: 'photo',
    title: 'Hands-on Model Kits',
    caption: 'Guided experiments with working mechanical kits.',
    category: 'Models',
    src: '/images/gallery%202.png',
    alt: 'Students opening kits and demonstrating hands-on models in class',
  },
  {
    id: 'build-activities',
    type: 'photo',
    title: 'Interactive Classroom Builds',
    caption: 'Testing ideas together and sharing live results.',
    category: 'Classroom',
    src: '/images/gallery%203.png',
    alt: 'Snapshots of school students building and presenting activities in class',
  },
  {
    id: 'build-teamwork',
    type: 'photo',
    title: 'Team Project Demos',
    caption: 'Presenting finished builds to peers and mentors.',
    category: 'Projects',
    src: '/images/gallery%204.png',
    alt: 'Students collaborating on teamwork builds and demonstrations',
  },
  {
    id: 'build-mentoring',
    type: 'photo',
    title: 'Guided Prototype Workshops',
    caption: 'Step-by-step support from sketch to working build.',
    category: 'Workshops',
    src: '/images/gallery%205.png',
    alt: 'Students attending guided mentoring and prototype workshops',
  },
];

export const HOME_FAQS = [
  {
    question: 'Which age groups and classes can join?',
    answer:
      'Courses are designed for school students from Class 3 to Class 12. Each course groups students into narrow class bands so the pace and vocabulary always feel comfortable.',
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

export const SUMMER_CAMP_TRACKS = [
  {
    id: 'camp-junior',
    title: 'Junior Makers Camp',
    classRange: 'Classes 3–5',
    duration: '10 Days · 90 min/day (Sample)',
    feeLabel: '',
    outcome: 'Build a solar mini-car, paper circuit greeting card, and fun Vedic maths games.',
    linkedCourseSlug: 'stem',
  },
  {
    id: 'camp-robotics',
    title: 'Robotics & Coding Sprint',
    classRange: 'Classes 6–9',
    duration: '12 Days · 90 min/day (Sample)',
    feeLabel: '',
    outcome: 'Assemble a smart sensor model and code an interactive quiz game from scratch.',
    linkedCourseSlug: 'robotics',
  },
  {
    id: 'camp-creator',
    title: 'Young Digital Creators',
    classRange: 'Classes 6–11',
    duration: '10 Days · 90 min/day (Sample)',
    feeLabel: '',
    outcome: 'Design a poster series, animate a short story clip, and launch a starter web page.',
    linkedCourseSlug: 'design-animation',
  },
];

// Default course catalog used ONLY by the explicit admin "Import default courses" action.
// No placeholder reviews are included or ever imported.
export const STARTER_COURSES = [
  {
    id: 'robotics',
    slug: 'robotics',
    title: 'Robotics',
    interest: 'Robotics & Electronics',
    classRange: 'Classes 4–10',
    classes: [4, 5, 6, 7, 8, 9, 10],
    sessionsLabel: '16 sessions (sample)',
    sessionCount: 16,
    durationLabel: '60 min each',
    modeLabel: 'Online & Offline',
    feeLabel: 'Contact for fee',
    feeNote: 'Ask about kit & batch options',
    outcomeSummary:
      'Build working sensor robots, obstacle-avoiding cars, and smart-home models.',
    highlightLine: 'Sensor wiring · Logic · Rover build',
    overview:
      'Students learn how motors, sensors, and microcontrollers work together by building real tabletop machines. Each class moves calmly from diagram sketching to assembling circuits and writing simple control rules.',
    image: '/images/Robotics.png',
    imageAlt: 'Topper Shiksha Robotics course cover image',
    accentColor: 'marigold',
    skillsGained: [
      'Circuit reading and safe breadboard wiring',
      'Working with ultrasonic, IR, and light sensors',
      'Basic microcontroller programming and debugging',
      'Testing, troubleshooting, and presenting a hardware build',
    ],
    sessionPlan: [
      { sessionNumber: '01–04', title: 'Foundations of electronics', summary: 'Batteries, switches, LEDs, resistors, and drawing safe circuit diagrams.' },
      { sessionNumber: '05–08', title: 'Motors and movement', summary: 'DC motors, chassis balance, steering logic, and speed testing.' },
      { sessionNumber: '09–12', title: 'Sensors and smart triggers', summary: 'Distance sensing, light-following lamps, and automated buzzer alarms.' },
      { sessionNumber: '13–16', title: 'Final rover project', summary: 'Assemble an obstacle-avoiding rover and demonstrate it to parents.' },
    ],
    sampleProjects: [
      { title: 'Obstacle-Avoiding Mini Rover', description: 'A two-wheel robot car that measures distance using an ultrasonic sensor and turns safely on its own.' },
      { title: 'Automatic Desk Lamp', description: 'A room-light sensor circuit that switches an LED lamp on when evening light drops.' },
      { title: 'Smart Doorbell Alert', description: 'An IR proximity trigger that sounds a gentle chime whenever someone approaches.' },
    ],
    batchTimings: [
      { label: 'Weekday Evening Batch', schedule: 'Tue & Thu · 5:00 PM – 6:00 PM', mode: 'Live Online / Campus' },
      { label: 'Weekend Batch', schedule: 'Sat & Sun · 10:00 AM – 11:00 AM', mode: 'Live Online / Campus' },
    ],
    faqs: [
      { question: 'Does my child need a robotics kit before enrolling?', answer: 'No prior kit is required to enquire. Our counsellor shares exact kit options (included or optional depending on batch) during the call.' },
      { question: 'Is prior coding experience necessary?', answer: 'Not at all. Beginners start with visual logic steps and clear wiring diagrams before writing simple commands.' },
    ],
  },
  {
    id: 'stem',
    slug: 'stem',
    title: 'STEM',
    interest: 'Science & Maths',
    classRange: 'Classes 3–8',
    classes: [3, 4, 5, 6, 7, 8],
    sessionsLabel: '12 sessions (sample)',
    sessionCount: 12,
    durationLabel: '50 min each',
    modeLabel: 'Online & Offline',
    feeLabel: 'Contact for fee',
    feeNote: 'Materials list shared on enrollment',
    outcomeSummary:
      'Construct mini solar cars, pulley lifts, bridges, and hands-on science models.',
    highlightLine: 'Experiments · Mechanics · Clean energy',
    overview:
      'Designed to make school science and maths feel tangible. Children observe everyday phenomena — gears, balance, solar power, and air pressure — by building sturdy desktop models and recording results.',
    image: '/images/STEM.png',
    imageAlt: 'Topper Shiksha STEM course cover image',
    accentColor: 'leaf',
    skillsGained: [
      'Observation, hypothesis sketching, and simple measurement',
      'Core ideas of force, pulleys, levers, and gears',
      'Basics of clean energy using mini solar panels',
      'Explaining why an experiment worked in plain language',
    ],
    sessionPlan: [
      { sessionNumber: '01–03', title: 'Structures and balance', summary: 'Test truss shapes and build a paper-and-stick bridge that holds weight.' },
      { sessionNumber: '04–06', title: 'Simple machines at home', summary: 'Pulleys, levers, and gear ratios made with everyday classroom tools.' },
      { sessionNumber: '07–09', title: 'Energy and electricity', summary: 'Solar cells, wind turbine blades, and safe low-voltage paper circuits.' },
      { sessionNumber: '10–12', title: 'Science fair showcase', summary: 'Refine one favourite model, chart observations, and present a mini demo.' },
    ],
    sampleProjects: [
      { title: 'Solar-Powered Mini Car', description: 'A lightweight chassis powered by a small sunlight panel to compare indoor and outdoor speed.' },
      { title: 'Truss Bridge Load Test', description: 'An engineered triangle-beam bridge tested gently using coins and weights.' },
      { title: 'Hand-Cranked Pulley Lift', description: 'A working miniature elevator demonstrating how pulleys reduce effort.' },
    ],
    batchTimings: [
      { label: 'After-School Batch', schedule: 'Mon & Wed · 4:30 PM – 5:20 PM', mode: 'Online & Offline' },
      { label: 'Saturday Lab', schedule: 'Sat · 11:30 AM – 1:10 PM', mode: 'Campus / Online' },
    ],
    faqs: [
      { question: 'Does this align with school science chapters?', answer: 'Yes. Topics reinforce everyday concepts such as force, light, electricity, and measurement taught in Classes 3–8 across CBSE, ICSE, and state boards.' },
    ],
  },
  {
    id: 'vedic-maths',
    slug: 'vedic-maths',
    title: 'Vedic Maths',
    interest: 'Science & Maths',
    classRange: 'Classes 4–10',
    classes: [4, 5, 6, 7, 8, 9, 10],
    sessionsLabel: '16 sessions (sample)',
    sessionCount: 16,
    durationLabel: '45 min each',
    modeLabel: 'Online & Offline',
    feeLabel: 'Contact for fee',
    feeNote: 'Practice workbook included',
    outcomeSummary:
      'Master calm, fast mental calculation strategies for multiplication, squares, and checks.',
    highlightLine: 'Mental maths · Speed checks · Confidence',
    overview:
      'Rather than memorising tricks blindly, students practise pattern-based calculation methods that cut down silly mistakes and reduce maths anxiety during regular school exams and Olympiads.',
    image: '/images/Vedic_Maths.png',
    imageAlt: 'Topper Shiksha Vedic Maths course cover image',
    accentColor: 'coral',
    skillsGained: [
      'Mental addition, subtraction, and complement methods',
      'Faster 2-digit and 3-digit multiplication patterns',
      'Squaring numbers and quick digit-sum verification',
      'Better calculation speed and exam composure',
    ],
    sessionPlan: [
      { sessionNumber: '01–04', title: 'Base numbers and complements', summary: 'Mental addition, subtraction shortcuts, and friendly number pairs.' },
      { sessionNumber: '05–08', title: 'Fast multiplication patterns', summary: 'Base multiplication, multiplying by 11, 9s, and near-hundred numbers.' },
      { sessionNumber: '09–12', title: 'Squares, cubes, and checks', summary: 'Easy squaring rules, square roots, and cross-checking answers quickly.' },
      { sessionNumber: '13–16', title: 'Timed practice & wrap-up', summary: 'Calm speed drills, school word problems, and parent progress review.' },
    ],
    sampleProjects: [
      { title: 'Personal Mental-Maths Playbook', description: 'A neat student-written notebook summarising 12 verified calculation techniques with worked examples.' },
      { title: '5-Minute Accuracy Challenge', description: 'A benchmark workbook comparing speed and accuracy from Session 1 to Session 16.' },
    ],
    batchTimings: [
      { label: 'Weekday Batch', schedule: 'Tue & Fri · 6:00 PM – 6:45 PM', mode: 'Live Online' },
      { label: 'Weekend Morning', schedule: 'Sun · 9:30 AM – 10:15 AM', mode: 'Online & Offline' },
    ],
    faqs: [
      { question: 'Will this confuse my child with school methods?', answer: 'No. Students are clearly shown where to write standard steps in school exams and how to use Vedic techniques to calculate faster and double-check every answer.' },
    ],
  },
  {
    id: 'python-coding',
    slug: 'python-coding',
    title: 'Python Coding',
    interest: 'Coding & Web',
    classRange: 'Classes 6–12',
    classes: [6, 7, 8, 9, 10, 11, 12],
    sessionsLabel: '20 sessions (sample)',
    sessionCount: 20,
    durationLabel: '60 min each',
    modeLabel: 'Online & Offline',
    feeLabel: 'Contact for fee',
    feeNote: 'Laptop required for practice',
    outcomeSummary:
      'Write clean Python programs, build quiz apps, and create small logic games.',
    highlightLine: 'Logic · Loops · Interactive Python apps',
    overview:
      'A structured first programming course written for Indian school students. Starting from plain-English flowcharts, learners move into variables, loops, functions, and lists while building useful tools.',
    image: '/images/Python.png',
    imageAlt: 'Topper Shiksha Python Coding course cover image',
    accentColor: 'ink',
    skillsGained: [
      'Breaking problems into clear step-by-step algorithms',
      'Writing readable Python code with loops, conditions, and functions',
      'Handling user input, lists, dictionaries, and basic errors',
      'Reading and fixing bugs independently',
    ],
    sessionPlan: [
      { sessionNumber: '01–05', title: 'First steps in Python', summary: 'Variables, input/output, data types, and writing neat math calculators.' },
      { sessionNumber: '06–10', title: 'Decisions and loops', summary: 'If-else rules, while/for loops, and building a number guessing game.' },
      { sessionNumber: '11–15', title: 'Lists and functions', summary: 'Organising code with reusable functions and storing quiz questions.' },
      { sessionNumber: '16–20', title: 'Capstone mini application', summary: 'Design, test, and present a study quiz or pocket-money tracker.' },
    ],
    sampleProjects: [
      { title: 'GK & Science Quiz App', description: 'A scoring quiz program with instant feedback, categories, and a final summary screen.' },
      { title: 'Smart Homework Calculator', description: 'A handy script that solves unit conversions, percentages, and geometry areas.' },
      { title: 'Word Scramble Game', description: 'An interactive terminal game with hints, lives, and high-score tracking.' },
    ],
    batchTimings: [
      { label: 'Weekday Evening', schedule: 'Mon & Thu · 6:00 PM – 7:00 PM', mode: 'Live Online' },
      { label: 'Weekend Batch', schedule: 'Sat · 4:00 PM – 6:00 PM', mode: 'Online & Offline' },
    ],
    faqs: [
      { question: 'Does this help with school Computer Science?', answer: 'Yes. The core syntax, logic, and dry-run habits directly support middle-school and Class 9–12 computer science topics.' },
    ],
  },
  {
    id: 'design-animation',
    slug: 'design-animation',
    title: 'Design & Animation',
    interest: 'Design & Creativity',
    classRange: 'Classes 5–11',
    classes: [5, 6, 7, 8, 9, 10, 11],
    sessionsLabel: '14 sessions (sample)',
    sessionCount: 14,
    durationLabel: '60 min each',
    modeLabel: 'Online & Offline',
    feeLabel: 'Contact for fee',
    feeNote: 'Free beginner tools used',
    outcomeSummary:
      'Design clean posters, storyboards, and short 2D animated explainer clips.',
    highlightLine: 'Layouts · Colour · 2D motion stories',
    overview:
      'Students combine creativity with clear communication. They practise layout balance, readable typography, vector illustration, and simple frame-by-frame motion for school competitions and presentations.',
    image: '/images/Design.png',
    imageAlt: 'Topper Shiksha Design & Animation course cover image',
    accentColor: 'coral',
    skillsGained: [
      'Colour pairing, alignment, and visual hierarchy basics',
      'Drawing simple characters and clean icons',
      'Planning a visual narrative with storyboards',
      'Exporting short 2D animations and school presentation decks',
    ],
    sessionPlan: [
      { sessionNumber: '01–04', title: 'Visual design basics', summary: 'Grids, fonts, contrast, and redesigning a messy event poster cleanly.' },
      { sessionNumber: '05–08', title: 'Illustration and characters', summary: 'Shapes, expressions, simple scenes, and building a clean asset sheet.' },
      { sessionNumber: '09–11', title: 'Storyboard to motion', summary: 'Keyframes, timing, easing, and animating a 10-second science clip.' },
      { sessionNumber: '12–14', title: 'Portfolio showcase', summary: 'Polish final poster and short animation for parent presentation day.' },
    ],
    sampleProjects: [
      { title: 'School Event Poster Series', description: 'A balanced pair of digital posters for an annual science day or reading club.' },
      { title: '15-Second Explainer Animation', description: 'A short looping 2D animation illustrating a topic like the water cycle or road safety.' },
    ],
    batchTimings: [
      { label: 'Weekday Batch', schedule: 'Wed & Fri · 5:00 PM – 6:00 PM', mode: 'Live Online' },
      { label: 'Weekend Studio', schedule: 'Sun · 11:00 AM – 1:00 PM', mode: 'Online & Offline' },
    ],
    faqs: [
      { question: 'Do we need to buy expensive software?', answer: 'No. Every class uses free, student-safe browser tools that run smoothly on standard home laptops.' },
    ],
  },
  {
    id: 'web-development',
    slug: 'web-development',
    title: 'Web Development',
    interest: 'Coding & Web',
    classRange: 'Classes 7–12',
    classes: [7, 8, 9, 10, 11, 12],
    sessionsLabel: '20 sessions (sample)',
    sessionCount: 20,
    durationLabel: '60 min each',
    modeLabel: 'Online & Offline',
    feeLabel: 'Contact for fee',
    feeNote: 'Live project showcase included',
    outcomeSummary:
      'Create responsive multi-section websites using HTML, CSS, and beginner JavaScript.',
    highlightLine: 'HTML · CSS layouts · Interactive pages',
    overview:
      'Students learn how real websites work behind the screen by writing clean HTML structure, responsive CSS layouts, and light JavaScript interactivity — ending with a mobile-friendly site.',
    image: '/images/webdevelopment.png',
    imageAlt: 'Topper Shiksha Web Development course cover image',
    accentColor: 'leaf',
    skillsGained: [
      'Structuring semantic, accessible web pages with HTML',
      'Styling mobile-friendly grids and typography with CSS',
      'Adding interactive buttons, tabs, and forms with JavaScript',
      'Testing pages across phone and laptop screen sizes',
    ],
    sessionPlan: [
      { sessionNumber: '01–05', title: 'HTML page structure', summary: 'Headings, lists, images, links, and building a clean hobby profile page.' },
      { sessionNumber: '06–10', title: 'CSS styling & mobile layouts', summary: 'Colours, spacing, Flexbox, Grid, and keeping pages neat on phones.' },
      { sessionNumber: '11–15', title: 'Beginner JavaScript', summary: 'Click handlers, simple calculators, theme toggles, and form validation.' },
      { sessionNumber: '16–20', title: 'Personal project website', summary: 'Build and review a complete 3-section website on a topic the student loves.' },
    ],
    sampleProjects: [
      { title: 'Student Portfolio Page', description: 'A clean responsive site showcasing drawings, school projects, and favourite books.' },
      { title: 'Interactive School Club Site', description: 'A multi-section page with a schedule table, photo grid, and enquiry form validation.' },
    ],
    batchTimings: [
      { label: 'Weekday Evening', schedule: 'Tue & Thu · 6:30 PM – 7:30 PM', mode: 'Live Online' },
      { label: 'Weekend Batch', schedule: 'Sat · 2:00 PM – 4:00 PM', mode: 'Online & Offline' },
    ],
    faqs: [
      { question: 'Is it safe for school students to publish websites?', answer: 'During the course, projects stay private on the student’s computer or controlled classroom links so parents stay fully in control of sharing.' },
    ],
  },
];
