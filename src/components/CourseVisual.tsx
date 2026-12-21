import { CourseItem } from '../types';
import { AssetSlot } from './AssetSlot';

interface CourseVisualProps {
  course: CourseItem;
  className?: string;
}

export function CourseVisual({ course, className = 'aspect-[3/2]' }: CourseVisualProps) {
  return (
    <AssetSlot
      src={course.image || ''}
      alt={course.imageAlt || course.title}
      label={`${course.title} Course Image`}
      aspectClassName={className}
      fit="contain"
    />
  );
}
