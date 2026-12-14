import { useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { fromISODate, isSameDay, startOfDay, toISODate } from '@/lib/dates';
import { formatDate, monthYear } from '@/lib/format';
import { Label, Message } from './Field';
import f from './Field.module.css';
import s from './DateRange.module.css';

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function grid(month: Date): (Date | null)[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const cells: (Date | null)[] = Array((first.getDay() + 6) % 7).fill(null);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  for (let d = 1; d <= days; d++) cells.push(new Date(month.getFullYear(), month.getMonth(), d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

interface Props {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  optional?: boolean;
  required?: boolean;
  error?: string | null;
  hint?: string;
  placeholder?: string;
}

/** A single date, picked on the app's own calendar, which opens under the field. */
export function DateField({ label, value, onChange, min, max, optional, required, error, hint, placeholder = 'Pick a date' }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const picked = value ? fromISODate(value) : null;
  const today = startOfDay(new Date());
  const [month, setMonth] = useState(() => {
    const a = picked ?? (max && fromISODate(max) < today ? fromISODate(max) : today);
    return new Date(a.getFullYear(), a.getMonth(), 1);
  });
  const cells = useMemo(() => grid(month), [month]);
  const off = (d: Date) => (!!min && toISODate(d) < min) || (!!max && toISODate(d) > max);
  return (
    <div className={f.field}>
      <Label htmlFor={id} label={label} optional={optional} required={required} />
      <button
        id={id}
        type="button"
        className={`${f.box} ${s.fieldBtn} ${error ? f.invalid : ''}`}
        aria-expanded={open}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        onClick={() => setOpen(!open)}
      >
        <CalendarDays aria-hidden className={s.fieldIcon} />
        <span className={picked ? s.fieldValue : s.fieldPlaceholder}>{picked ? formatDate(picked) : placeholder}</span>
        <ChevronDown aria-hidden className={`${s.fieldChev} ${open ? s.fieldChevUp : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} style={{ overflow: 'hidden' }}>
            <div className={s.cal}>
              <div className={s.head}>
                <span className={s.month} aria-live="polite">
                  {monthYear(month)}
                </span>
                <div className={s.navs}>
                  <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month">
                    <ChevronLeft aria-hidden />
                  </button>
                  <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month">
                    <ChevronRight aria-hidden />
                  </button>
                </div>
              </div>
              <div className={s.grid} role="grid" aria-label={monthYear(month)}>
                {WEEK.map((w, i) => (
                  <span key={i} className={s.wd} role="columnheader">
                    {w}
                  </span>
                ))}
                {cells.map((d, i) => {
                  if (!d) return <span key={i} />;
                  const on = !!picked && isSameDay(d, picked);
                  return (
                    <button
                      key={i}
                      type="button"
                      role="gridcell"
                      className={[s.day, on ? `${s.start} ${s.solo}` : '', isSameDay(d, today) ? s.today : ''].join(' ')}
                      disabled={off(d)}
                      aria-pressed={on}
                      aria-label={formatDate(d, 'long')}
                      onClick={() => {
                        onChange(toISODate(d));
                        setOpen(false);
                      }}
                    >
                      {on && <span className={s.pickBg} />}
                      <span className={s.dayNum}>{d.getDate()}</span>
                    </button>
                  );
                })}
              </div>
              {optional && value && (
                <button type="button" className={s.clearDate} onClick={() => (onChange(''), setOpen(false))}>
                  Clear date
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <Message id={`${id}-msg`} error={error} hint={hint} />
    </div>
  );
}
