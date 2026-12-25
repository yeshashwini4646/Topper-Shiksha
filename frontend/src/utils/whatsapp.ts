import { buildWhatsAppUrl } from '../data/siteData';
import type { CourseItem } from '../types';

export interface WhatsAppQuickOption {
  id: 'fees' | 'mode' | 'timings' | 'demo';
  label: string;
  message: string;
  href: string;
}

export interface WhatsAppContext {
  heading: string;
  defaultMessage: string;
  defaultHref: string;
  quickOptions: WhatsAppQuickOption[];
}

export function getCourseWhatsAppMessage(courseTitle: string): string {
  return `Hi! I want to know about ${courseTitle} classes. My child is in class ___.`;
}

export function getWhatsAppContext(
  pathname: string,
  activeCourse?: CourseItem | null
): WhatsAppContext {
  const isSummerCamp = pathname === '/summer-camp' || pathname === '/summer-camp/';

  if (activeCourse) {
    const title = activeCourse.title;
    const defaultMessage = getCourseWhatsAppMessage(title);
    const options: Array<{ id: WhatsAppQuickOption['id']; label: string; message: string }> = [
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
    const options: Array<{ id: WhatsAppQuickOption['id']; label: string; message: string }> = [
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
  const options: Array<{ id: WhatsAppQuickOption['id']; label: string; message: string }> = [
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
