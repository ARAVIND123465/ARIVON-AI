interface ArvionLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom orange A-shaped brand mark for Arvion AI.
 */
export function ArvionLogo({ size = 28, className = '' }: ArvionLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="arvion-a-grad" x1="6" y1="4" x2="30" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF8A3D" />
          <stop offset="100%" stopColor="#FF5A00" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#arvion-a-grad)" />
      <path
        d="M18 8.2L9.4 27.2H13.5L15.4 22.8H20.6L22.5 27.2H26.6L18 8.2ZM16.7 19.6L18 16.4L19.3 19.6H16.7Z"
        fill="#FFFFFF"
      />
      <circle cx="18" cy="14.2" r="1.2" fill="#FFF0E7" fillOpacity="0.95" />
    </svg>
  );
}
