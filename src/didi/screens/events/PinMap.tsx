import { useMemo } from 'react';
import { MapPin } from 'lucide-react';
import { scenery } from '../farmers/landMap';
import s from './Events.module.css';

/** A small still of the app's illustrated map with a pin in the middle. */
export function PinMap({ label }: { label: string }) {
  const { fields, houses, trees } = useMemo(scenery, []);
  return (
    <div className={s.map} role="img" aria-label={label}>
      <svg viewBox="110 130 320 170" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {fields.map((f, i) => (
          <path key={i} d={f.d} fill={f.fill} stroke="rgba(52,44,26,0.35)" strokeWidth="1.2" />
        ))}
        <path d="M120 -20 L 180 300 L 150 1020 M 0 220 L 1020 260" fill="none" stroke="#d6c39b" strokeWidth="7" strokeLinecap="round" />
        {houses.map((h, i) => (
          <rect key={i} x={h.x} y={h.y} width={h.w} height={h.h} fill={h.fill} transform={`rotate(${h.a} ${h.x} ${h.y})`} />
        ))}
        {trees.map((t, i) => (
          <circle key={i} cx={t.x} cy={t.y} r={t.r} fill="#3d4f2a" opacity="0.85" />
        ))}
      </svg>
      <span className={s.pin}>
        <MapPin aria-hidden />
      </span>
    </div>
  );
}
