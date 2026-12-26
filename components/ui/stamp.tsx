import { cn } from '@/lib/utils';

/**
 * A rubber-stamp mark: ringed, lettered around the edge and set a little askew. Two kinds only,
 * each saying what was actually done. Neither is a government mark or an endorsement.
 */
const STAMPS = {
  rera: {
    ring: 'RERA REGISTERED • ON GUJRERA •',
    centre: 'RERA',
    label: 'RERA registered: the details are read from GujRERA',
    tone: 'text-positive',
  },
  certified: {
    ring: 'GIFTCITYDEKHO • CERTIFIED •',
    centre: 'GCD',
    label: 'GCD Certified by GiftCityDekho',
    tone: 'text-primary',
  },
} as const;

export function Stamp({ kind, className }: { kind: keyof typeof STAMPS; className?: string }) {
  const stamp = STAMPS[kind];
  // The same drawing each time, so one id per kind is enough for every copy on a page.
  const path = `stamp-ring-${kind}`;
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={stamp.label}
      className={cn('size-[84px] shrink-0 -rotate-[9deg]', stamp.tone, className)}
    >
      <circle cx="50" cy="50" r="48" className="fill-surface-container-lowest" />
      <g fill="none" stroke="currentColor">
        <circle cx="50" cy="50" r="47" strokeWidth="2.5" />
        <circle cx="50" cy="50" r="43" strokeWidth="0.75" />
        <circle cx="50" cy="50" r="28" strokeWidth="1.25" />
      </g>
      <path id={path} d="M50 50m-35.5 0a35.5 35.5 0 1 1 71 0a35.5 35.5 0 1 1-71 0" fill="none" />
      <text fill="currentColor" fontSize="9" fontWeight="800">
        {/* The ring is 223 units round: the words are spread to meet exactly. */}
        <textPath href={`#${path}`} textLength="221" lengthAdjust="spacing">
          {stamp.ring}
        </textPath>
      </text>
      <path
        d="M39 40l7 7 15-15"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="50"
        y="66"
        textAnchor="middle"
        fill="currentColor"
        fontSize={stamp.centre.length > 3 ? 12 : 15}
        fontWeight="800"
      >
        {stamp.centre}
      </text>
    </svg>
  );
}
