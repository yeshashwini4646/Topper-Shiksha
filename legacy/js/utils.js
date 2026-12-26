const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

export function safeUrl(raw, fallback = '#') {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const proto = parsed.protocol.toLowerCase();
    if (proto === 'https:' || proto === 'http:' || proto === 'mailto:' || proto === 'tel:') {
      return parsed.href;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function safeAssetSrc(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

export function getAgeGroupLabel(classes, classRange) {
  const arr = Array.isArray(classes) ? classes : [];
  const validClasses = arr.filter((n) => Number.isFinite(Number(n)) && Number(n) >= 1 && Number(n) <= 12).map(Number);

  let minClass = null;
  let maxClass = null;

  if (validClasses.length > 0) {
    minClass = Math.min(...validClasses);
    maxClass = Math.max(...validClasses);
  } else if (classRange) {
    const matches = String(classRange).match(/\d{1,2}/g);
    if (matches && matches.length > 0) {
      const nums = matches.map(Number).filter((n) => n >= 1 && n <= 12);
      if (nums.length > 0) {
        minClass = Math.min(...nums);
        maxClass = Math.max(...nums);
      }
    }
  }

  if (minClass === null || maxClass === null) {
    return '';
  }

  const minAge = minClass + 5;
  const maxAge = maxClass === 12 ? 18 : maxClass + 5;

  if (minAge === maxAge) {
    return `Age ${minAge} yrs`;
  }
  return `Ages ${minAge}–${maxAge} yrs`;
}

const COURSE_GALLERY_IDS = new Set([
  'site-robotics',
  'site-stem',
  'site-vedic-maths',
  'site-python',
  'site-design',
  'site-webdev',
]);

const COURSE_GALLERY_TITLES = new Set([
  'robotics',
  'robotics course',
  'stem',
  'stem course',
  'vedic maths',
  'vedic maths course',
  'python',
  'python coding',
  'python coding course',
  'design & animation',
  'design & animation course',
  'design and animation',
  'design and animation course',
  'web development',
  'web development course',
]);

export function isCourseGalleryItem(item) {
  const category = (item?.category || '').trim().toLowerCase();
  if (category === 'course' || category === 'courses') {
    return true;
  }

  const id = (item?.id || '').trim().toLowerCase();
  if (COURSE_GALLERY_IDS.has(id)) {
    return true;
  }

  const title = (item?.title || '').trim().toLowerCase();
  return COURSE_GALLERY_TITLES.has(title);
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function parseYouTubeUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;

  let url;
  try {
    url = new URL(
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`
    );
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  let videoId = '';
  let isShort = false;

  if (host === 'youtu.be') {
    videoId = url.pathname.split('/').filter(Boolean)[0] || '';
  } else if (
    host === 'youtube.com' ||
    host === 'youtube-nocookie.com' ||
    host === 'music.youtube.com'
  ) {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'watch') {
      videoId = url.searchParams.get('v') || '';
    } else if (parts[0] === 'shorts' && parts[1]) {
      videoId = parts[1];
      isShort = true;
    } else if ((parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
      videoId = parts[1];
    }
  } else {
    return null;
  }

  if (!YOUTUBE_ID_REGEX.test(videoId)) {
    return null;
  }

  return {
    videoId,
    isShort,
    canonicalUrl: isShort
      ? `https://www.youtube.com/shorts/${videoId}`
      : `https://www.youtube.com/watch?v=${videoId}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`,
  };
}

export const WHATSAPP_NUMBER = '919535801046';
export const WHATSAPP_DEFAULT_MESSAGE = 'Hi! I want to know about your courses.';

export function buildWhatsAppUrl(customMessage) {
  const text = encodeURIComponent(customMessage || WHATSAPP_DEFAULT_MESSAGE);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
}

export function getCourseWhatsAppMessage(courseTitle) {
  return `Hi! I want to know about ${courseTitle} classes. My child is in class ___.`;
}

export function getWhatsAppContext(pathname, activeCourse) {
  const isSummerCamp = pathname === '/summer-camp' || pathname === '/summer-camp/';

  if (activeCourse) {
    const title = activeCourse.title;
    const defaultMessage = getCourseWhatsAppMessage(title);
    const options = [
      {
        id: 'fees',
        label: 'Fees',
        message: `Hi! I want to know the fees for ${title} classes. My child is in class ___.`,
      },
      {
        id: 'mode',
        label: 'Online or offline?',
        message: `Hi! Are ${title} classes online or offline? My child is in class ___.`,
      },
      {
        id: 'timings',
        label: 'Timings',
        message: `Hi! What are the batch timings for ${title} classes? My child is in class ___.`,
      },
      {
        id: 'demo',
        label: 'Free demo',
        message: `Hi! I would like to book a free demo for ${title} classes. My child is in class ___.`,
      },
    ];
    return {
      heading: `Ask about ${title}`,
      defaultMessage,
      defaultHref: buildWhatsAppUrl(defaultMessage),
      quickOptions: options.map((opt) => ({
        ...opt,
        href: buildWhatsAppUrl(opt.message),
      })),
    };
  }

  if (isSummerCamp) {
    const defaultMessage = 'Hi! I want to know about the Summer Camp.';
    const options = [
      {
        id: 'fees',
        label: 'Fees',
        message: 'Hi! I want to know the fees for the Summer Camp.',
      },
      {
        id: 'mode',
        label: 'Online or offline?',
        message: 'Hi! Is the Summer Camp online or offline?',
      },
      {
        id: 'timings',
        label: 'Timings',
        message: 'Hi! What are the timings for the Summer Camp?',
      },
      {
        id: 'demo',
        label: 'Free demo',
        message: 'Hi! I would like to book a free demo for the Summer Camp.',
      },
    ];
    return {
      heading: 'Ask about Summer Camp',
      defaultMessage,
      defaultHref: buildWhatsAppUrl(defaultMessage),
      quickOptions: options.map((opt) => ({
        ...opt,
        href: buildWhatsAppUrl(opt.message),
      })),
    };
  }

  const defaultMessage = 'Hi! I want to know about your courses.';
  const options = [
    {
      id: 'fees',
      label: 'Fees',
      message: 'Hi! I want to know the fees for your courses.',
    },
    {
      id: 'mode',
      label: 'Online or offline?',
      message: 'Hi! Are your classes online or offline?',
    },
    {
      id: 'timings',
      label: 'Timings',
      message: 'Hi! What are the batch timings for your courses?',
    },
    {
      id: 'demo',
      label: 'Free demo',
      message: 'Hi! I would like to book a free demo class.',
    },
  ];
  return {
    heading: 'Ask us on WhatsApp',
    defaultMessage,
    defaultHref: buildWhatsAppUrl(defaultMessage),
    quickOptions: options.map((opt) => ({
      ...opt,
      href: buildWhatsAppUrl(opt.message),
    })),
  };
}

export function normalizeIndianPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

function setMetaTag(attribute, key, content) {
  let tag = document.querySelector(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function setPageSeo({ title, description }) {
  document.title = title;
  setMetaTag('name', 'description', description);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  setMetaTag('property', 'og:url', window.location.origin + window.location.pathname);
}

const COURSE_TINT_CLASSES = {
  robotics: 'bg-course-robotics border-course-robotics-border',
  stem: 'bg-course-stem border-course-stem-border',
  'vedic-maths': 'bg-course-vedic border-course-vedic-border',
  'python-coding': 'bg-course-python border-course-python-border',
  'design-animation': 'bg-course-design border-course-design-border',
  'web-development': 'bg-course-web border-course-web-border',
};

export function getCourseTintClasses(slug) {
  return COURSE_TINT_CLASSES[slug] || 'bg-surface border-rule';
}

export function getCourseHeroTintClasses(slug) {
  return COURSE_TINT_CLASSES[slug] || 'bg-tint border-rule';
}

export function getCourseSlugFromPath(pathname) {
  const match = String(pathname || '').match(/^\/courses\/([^/?#]+)\/?$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function buildEnrolUrl({ courseSlug, childClass, type } = {}) {
  const params = new URLSearchParams();
  if (type === 'free-trial') params.set('type', 'free-trial');
  if (courseSlug) params.set('course', courseSlug);
  if (childClass) params.set('class', childClass);
  const qs = params.toString();
  return qs ? `/enroll?${qs}` : '/enroll';
}
