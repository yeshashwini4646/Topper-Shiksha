import {
  BookOpen,
  Bot,
  Briefcase,
  Calculator,
  Compass,
  Cpu,
  FlaskConical,
  Gamepad2,
  Globe,
  Palette,
  PenTool,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trophy,
  Wind,
} from 'lucide-react';
import { CourseItem } from '../types';
import { AssetSlot } from './AssetSlot';

interface CourseVisualProps {
  course: CourseItem;
  className?: string;
}

const ACCENT_SURFACE: Record<CourseItem['accentColor'], { bg: string; iconBox: string }> = {
  marigold: {
    bg: 'bg-course-vedic border-course-vedic-border',
    iconBox: 'bg-surface border-course-vedic-border text-highlight-text',
  },
  leaf: {
    bg: 'bg-course-stem border-course-stem-border',
    iconBox: 'bg-surface border-course-stem-border text-accent-text',
  },
  coral: {
    bg: 'bg-course-design border-course-design-border',
    iconBox: 'bg-surface border-course-design-border text-primary',
  },
  ink: {
    bg: 'bg-primary-tint border-primary/20',
    iconBox: 'bg-surface border-primary/25 text-primary',
  },
};

function getCourseIcon(title: string) {
  const t = title.toLowerCase();
  if (t.includes('drone') || t.includes('aero')) return Wind;
  if (t.includes('robot')) return Bot;
  if (t.includes('stem')) return FlaskConical;
  if (t.includes('chess')) return Trophy;
  if (t.includes('abacus') || t.includes('vedic') || t.includes('math')) return Calculator;
  if (t.includes('spell') || t.includes('story')) return BookOpen;
  if (t.includes('calligraphy')) return PenTool;
  if (t.includes('paint') || t.includes('mandala') || t.includes('design')) return Palette;
  if (t.includes('french') || t.includes('german') || t.includes('spanish')) return Globe;
  if (t.includes('entrepreneur')) return Briefcase;
  if (t.includes('python') || t.includes('game')) return Gamepad2;
  if (t.includes('tailor')) return Scissors;
  if (t.includes('cyber') || t.includes('hacking')) return ShieldCheck;
  if (t.includes('ai')) return Cpu;
  if (t.includes('explore')) return Compass;
  return Sparkles;
}

export function CourseVisual({ course, className = 'aspect-[3/2]' }: CourseVisualProps) {
  if (course.image) {
    return (
      <AssetSlot
        src={course.image}
        alt={course.imageAlt || course.title}
        label={`${course.title} Course Image`}
        aspectClassName={className}
        fit="contain"
      />
    );
  }

  const Icon = getCourseIcon(course.title);
  const surface = ACCENT_SURFACE[course.accentColor] || ACCENT_SURFACE.ink;

  return (
    <div
      role="img"
      aria-label={`${course.title} image placeholder`}
      className={`flex flex-col items-center justify-center text-center px-4 py-6 border-b border-dashed border-rule ${surface.bg} ${className}`}
    >
      <span
        className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border shadow-soft ${surface.iconBox}`}
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="mt-3 font-[var(--font-heading)] text-sm font-bold text-primary leading-snug">
        {course.title}
      </p>
      <p className="mt-1 text-[11px] font-semibold text-ink-muted">
        Image placeholder — replace in Admin → Courses
      </p>
    </div>
  );
}
