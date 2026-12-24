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
import { getBadgeClassName, getCourseBadges } from '../utils/courseMeta';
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
  const badges = getCourseBadges(course);

  return (
    <div
      className={`flex flex-col items-center justify-center text-center px-6 py-8 border-b border-rule/60 ${surface.bg} ${className}`}
    >
      <span
        className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl border shadow-soft ${surface.iconBox}`}
      >
        <Icon className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-4 font-[var(--font-heading)] text-lg sm:text-xl font-bold text-primary leading-snug max-w-[18ch]">
        {course.title}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-surface/90 border border-rule text-xs font-bold text-ink-muted">
          {course.classRange}
        </span>
        {badges.map((badge) => (
          <span
            key={badge}
            className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-bold ${getBadgeClassName(badge)}`}
          >
            {badge}
          </span>
        ))}
      </div>
    </div>
  );
}
