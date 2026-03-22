import { useId } from 'react';

type IconProps = { className?: string };

const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none' as const };

export function IconSkipBack({ className }: IconProps) {
  return (
    <svg {...svg} className={className} aria-hidden>
      <path d="M5 6v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M20 7l-6 5 6 5M14 7l-6 5 6 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconStepBack({ className }: IconProps) {
  return (
    <svg {...svg} className={className} aria-hidden>
      <path
        d="M13 7l-5 5 5 5M19 7l-5 5 5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconPlay({ className }: IconProps) {
  return (
    <svg {...svg} className={className} aria-hidden>
      <path d="M9 7.5l9 4.5-9 4.5V7.5z" fill="currentColor" />
    </svg>
  );
}

const earthGlobeScale = 'translate(12 12) scale(1.3) translate(-12 -12)';

export function IconEarthGlobe({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet" className={className} aria-hidden>
      <defs>
        <radialGradient id="timeline-earth-shade" cx="32%" cy="28%" r="78%">
          <stop offset="0%" stopColor="#5ec8ff" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#1a7bc8" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#042a52" stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <g transform={earthGlobeScale}>
        <circle cx="12" cy="12" r="9.25" fill="#1565a8" />
        <circle cx="12" cy="12" r="9.25" fill="url(#timeline-earth-shade)" />
        <path
          fill="#3d9a5c"
          d="M5.2 10.2c.8-1.9 2.4-3.1 4.2-3.5.6 1.1 1.8 1.9 3.1 2 .4-1.2 1.5-2.1 2.8-2.4 1.4 1.8 2.1 4 1.9 6.2-1.5.3-3 .9-4.2 1.8-.9-1.4-2.6-2.2-4.3-2-.3-1.4-.8-2.7-1.5-4.1z"
        />
        <path
          fill="#5a8f42"
          d="M14.8 7.5c1.8.4 3.3 1.6 4.1 3.3-.5 1.1-.4 2.4.2 3.5-1.2.6-2.5 1-3.8 1.1-.2-2.2.1-4.5-.5-6.8v-.1z"
        />
        <path fill="#2d7a48" d="M8.5 15.8c1.1-.5 2.3-.7 3.5-.5.6 1.5 2 2.6 3.6 2.8-1.4 1-3.1 1.5-4.8 1.4-.8-1.2-1.5-2.5-2.3-3.7z" />
        <ellipse cx="8.8" cy="8.2" rx="2.8" ry="1.9" fill="#fff" fillOpacity="0.18" />
      </g>
    </svg>
  );
}

export function IconMoonGlobe({ className }: IconProps) {
  const gid = `tm-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet" className={className} aria-hidden>
      <defs>
        <radialGradient id={gid} cx="34%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#e8ebf4" />
          <stop offset="58%" stopColor="#9aa3b5" />
          <stop offset="100%" stopColor="#3d4454" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="11.65" fill={`url(#${gid})`} />
      <circle cx="9.1" cy="9.6" r="1.35" fill="#4b5563" fillOpacity="0.55" />
      <circle cx="14.4" cy="12.1" r="1.05" fill="#4b5563" fillOpacity="0.42" />
      <ellipse cx="8.3" cy="7.5" rx="2.4" ry="1.5" fill="#fff" fillOpacity="0.1" />
    </svg>
  );
}

export function IconPause({ className }: IconProps) {
  return (
    <svg {...svg} className={className} aria-hidden>
      <path d="M8 7h3v10H8V7zm5 0h3v10h-3V7z" fill="currentColor" />
    </svg>
  );
}

export function IconStepFwd({ className }: IconProps) {
  return (
    <svg {...svg} className={className} aria-hidden>
      <path
        d="M11 7l5 5-5 5M5 7l5 5-5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconSkipFwd({ className }: IconProps) {
  return (
    <svg {...svg} className={className} aria-hidden>
      <path d="M19 6v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M4 7l6 5-6 5M10 7l6 5-6 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconChevronDown({ className }: IconProps) {
  return (
    <svg {...svg} className={className} aria-hidden>
      <path
        d="M6 9l6 6 6-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconChevronUp({ className }: IconProps) {
  return (
    <svg {...svg} className={className} aria-hidden>
      <path
        d="M6 15l6-6 6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
