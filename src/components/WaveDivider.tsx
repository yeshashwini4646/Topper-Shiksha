interface WaveDividerProps {
  topColor: string;
  bottomColor: string;
  flip?: boolean;
}

/**
 * Responsive curved SVG divider transitioning smoothly between alternating light and dark sections.
 */
export function WaveDivider({ topColor, bottomColor, flip = false }: WaveDividerProps) {
  return (
    <div
      aria-hidden="true"
      style={{ backgroundColor: topColor }}
      className="w-full overflow-hidden leading-none -mt-px -mb-px select-none pointer-events-none"
    >
      <svg
        viewBox="0 0 1440 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
        className={`block w-full h-8 sm:h-12 lg:h-16 ${flip ? 'scale-x-[-1]' : ''}`}
      >
        <path
          d="M0 32C240 78 480 8 720 34C960 60 1200 10 1440 38V72H0V32Z"
          fill={bottomColor}
        />
      </svg>
    </div>
  );
}
