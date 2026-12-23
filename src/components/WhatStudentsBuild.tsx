import { ArrowRight } from 'lucide-react';
import { AssetSlot } from './AssetSlot';
import type { GalleryItem } from '../types';

interface WhatStudentsBuildProps {
  onExploreCourses: () => void;
  onInspectItem: (item: GalleryItem, index: number) => void;
}

export const STUDENT_BUILD_ITEMS: GalleryItem[] = [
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

export function WhatStudentsBuild({
  onExploreCourses,
  onInspectItem,
}: WhatStudentsBuildProps) {
  return (
    <section
      id="student-builds"
      className="py-16 lg:py-24 bg-background text-ink scroll-mt-20"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div className="max-w-2xl">
            <p className="text-sm font-bold text-accent-text uppercase tracking-wide">Student Showcase</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
              What students build
            </h2>
            <p className="mt-2 text-base text-ink-muted leading-relaxed">
              Real snapshots from our hands-on student project sessions.
            </p>
          </div>

          <button
            type="button"
            onClick={onExploreCourses}
            className="btn-primary min-h-[48px] shrink-0 self-start sm:self-end"
          >
            <span>Explore courses</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* Asymmetric bento showcase using only user-uploaded images in public/images/ */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-stretch">
          {STUDENT_BUILD_ITEMS.map((item, idx) => {
            const colSpan =
              idx === 0
                ? 'lg:col-span-7 md:col-span-2'
                : idx === 1
                ? 'lg:col-span-5'
                : 'lg:col-span-4';

            const aspectClass =
              idx === 0 ? 'aspect-[16/10]' : idx === 1 ? 'aspect-[16/10] lg:aspect-[5/4]' : 'aspect-[4/3]';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onInspectItem(item, idx)}
                className={`${colSpan} group flex flex-col rounded-2xl overflow-hidden bg-surface border border-rule text-left shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/50 hover:shadow-soft-hover motion-reduce:hover:translate-y-0 focus-visible:outline-primary cursor-pointer`}
              >
                <div className="w-full overflow-hidden bg-tint">
                  <div className="transition-transform duration-300 group-hover:scale-[1.05] motion-reduce:group-hover:scale-100">
                    <AssetSlot
                      src={item.src}
                      alt={item.alt}
                      label={item.title}
                      aspectClassName={aspectClass}
                      fit="contain"
                    />
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-bold text-accent-text tracking-wide">
                      {item.category}
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-primary leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
                      {item.caption}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
