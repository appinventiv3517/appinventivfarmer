import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { EASE } from '../motion/tokens';
import s from './Kit.module.css';


/** Circular progress with the value in the middle. */
export function Ring({ value, size = 56, stroke = 6, label, children, tone = 'clay' }: { value: number; size?: number; stroke?: number; label: string; children?: ReactNode; tone?: 'clay' | 'green' | 'light' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className={`${s.ring} ${s[`ring_${tone}`]}`} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} className={s.ringTrack} strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} className={s.ringFill} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(100, value) / 100) }} transition={{ duration: 0.9, ease: EASE, delay: 0.1 }} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className={s.ringValue} style={{ fontSize: size < 60 ? 12 : size < 84 ? 14 : 16 }}>{children ?? `${Math.round(value)}%`}</span>
    </span>
  );
}

/** Linear progress bar. */
export function Bar({ value, label, tone = 'clay' }: { value: number; label: string; tone?: 'clay' | 'green' | 'warn' }) {
  return (
    <div className={s.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)} aria-label={label}>
      <motion.span className={`${s.barFill} ${s[`bar_${tone}`]}`} initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(100, value) / 100 }} transition={{ duration: 0.8, ease: EASE }} />
    </div>
  );
}

/** Kicker + body section on a page. */
export function Section({ title, aside, children, id }: { title?: string; aside?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className={s.section} aria-labelledby={title ? id : undefined}>
      {title && (
        <div className={s.sectionHead}>
          <h2 className={s.sectionTitle} id={id}>
            {title}
          </h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** Label / value pairs in a card. */
export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className={s.facts}>
      {items.map((i) => (
        <div key={i.label} className={s.fact}>
          <dt>{i.label}</dt>
          <dd>{i.value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export const kit = s;
