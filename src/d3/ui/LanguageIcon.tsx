import type { SVGProps } from 'react';

/**
 * Language switch: Devanagari अ and Latin A in rounded boxes, with arrows
 * between them. Drawn on the 24 × 24 Lucide grid (rounded strokes, currentColor)
 * so it sits with the app's other icons and takes the same CSS sizing and colour.
 */
export function LanguageIcon({ strokeWidth = 1.75, ...rest }: SVGProps<SVGSVGElement> & { strokeWidth?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...rest}>
      {/* अ */}
      <rect x="1.75" y="1.75" width="10.5" height="10.5" rx="2.75" />
      <text x="7" y="7.35" textAnchor="middle" dominantBaseline="central" fill="currentColor" stroke="none" fontSize="7.6" fontWeight="600" fontFamily="'Noto Sans Devanagari', 'Mukta', 'Plus Jakarta Sans', sans-serif">
        अ
      </text>
      {/* A */}
      <rect x="11.75" y="11.75" width="10.5" height="10.5" rx="2.75" />
      <path d="M14.6 19.9 17 13.9l2.4 6M15.5 17.9h3" />
      {/* arrows: A → अ (top right), अ → A (bottom left) */}
      <path d="M19.5 9V5.5a1.25 1.25 0 0 0-1.25-1.25H14.5" />
      <path d="m16 2.75-1.5 1.5 1.5 1.5" />
      <path d="M4.5 15v3.5a1.25 1.25 0 0 0 1.25 1.25H9.5" />
      <path d="m8 18.25 1.5 1.5-1.5 1.5" />
    </svg>
  );
}
