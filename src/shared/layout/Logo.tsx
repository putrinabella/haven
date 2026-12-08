/** The Haven mark (same drawing as public/icons/icon.svg): a simple house. */
export function HavenMark({ className }: { className?: string }) {
  return (
    <svg viewBox="40 46 176 164" className={className} aria-hidden>
      <path d="M111 196v-32a17 17 0 0 1 34 0v32z" fill="#F4E3B2" />
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="18"
      >
        <path d="M54 122l74-62 74 62" />
        <path d="M78 108v78a10 10 0 0 0 10 10h80a10 10 0 0 0 10-10v-78" />
      </g>
    </svg>
  );
}

/**
 * The app logo in the chosen theme colour. Drawn here rather than loaded from public/icons, which
 * are fixed green files (they stay for the home-screen and tab icons, which cannot follow a theme).
 */
export function Logo({
  className = "h-11 w-11",
  markClassName = "h-7 w-7",
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span
      className={`grid flex-none place-items-center rounded-2xl bg-forest text-white ${className}`}
      style={{ boxShadow: "0 5px 0 -1px var(--color-forest-deep)" }}
    >
      <HavenMark className={markClassName} />
    </span>
  );
}
