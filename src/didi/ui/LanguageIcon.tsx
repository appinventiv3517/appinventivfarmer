import type { SVGProps } from 'react';

/**
 * Change-language icon: "अ" and "A" in two rounded boxes with swap arrows,
 * drawn on the same 24 px grid, stroke and colour (currentColor) as the
 * app's other line icons, so it sizes and tints like them.
 */
export function LanguageIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="1.5" y="1.5" width="11" height="11" rx="3" />
      <rect x="11.5" y="11.5" width="11" height="11" rx="3" />
      <text
        x="7"
        y="7.4"
        fill="currentColor"
        stroke="none"
        fontSize="8"
        fontWeight={600}
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="'Noto Sans Devanagari', 'Mukta', system-ui, sans-serif"
      >
        अ
      </text>
      <path d="M14.6 20.2 17 13.8l2.4 6.4M15.5 18h3" strokeWidth={1.5} />
      <path d="M21 8.5V6.5a2.5 2.5 0 0 0-2.5-2.5H15.5" />
      <path d="m17 2.5-1.5 1.5 1.5 1.5" />
      <path d="M3 15.5v2a2.5 2.5 0 0 0 2.5 2.5h3" />
      <path d="m7 18.5 1.5 1.5-1.5 1.5" />
    </svg>
  );
}
