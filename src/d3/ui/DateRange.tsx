import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { motion } from 'framer-motion';
import { addDays, diffDays, fromISODate, isSameDay, startOfDay, toISODate } from '@/lib/dates';
import { formatDate, monthYear } from '@/lib/format';
import { Sheet } from './Sheet';
import { Button } from './Button';
import { Chip } from './Controls';
import s from './DateRange.module.css';
import { SPRING } from '../motion/tokens';

export interface DateRange {
  from?: string;
  to?: string;
}

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const WEEK_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function grid(month: Date): (Date | null)[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= days; d++) cells.push(new Date(month.getFullYear(), month.getMonth(), d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function rangeLabel(r: DateRange): string | null {
  if (!r.from || !r.to) return null;
  return `${formatDate(r.from, 'short')} – ${formatDate(r.to, 'short')}`;
}

interface Props {
  open: boolean;
  onClose: () => void;
  value: DateRange;
  onApply: (r: DateRange) => void;
  title?: string;
  maxDays?: number;
  allowFuture?: boolean;
}

interface CalendarProps {
  from?: string;
  to?: string;
  onChange: (r: DateRange) => void;
  maxDays?: number;
  allowFuture?: boolean;
  /** Quick "Last N days" chips (useful for past records). */
  presets?: boolean;
}

/**
 * The app's own range calendar: From / To boxes, month grid, and a hint when
 * the span limit applies. Controlled with ISO dates (yyyy-mm-dd).
 */
export function RangeCalendar({ from: fromIso, to: toIso, onChange, maxDays = 90, allowFuture = false, presets = false }: CalendarProps) {
  const today = startOfDay(new Date());
  const from = fromIso ? fromISODate(fromIso) : null;
  const to = toIso ? fromISODate(toIso) : null;
  const [month, setMonth] = useState(() => {
    const anchor = to ?? from ?? new Date();
    return new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  });
  const set = (f: Date | null, t: Date | null) => onChange({ from: f ? toISODate(f) : undefined, to: t ? toISODate(t) : undefined });
  const cells = useMemo(() => grid(month), [month]);
  const picking: 'from' | 'to' = from && !to ? 'to' : 'from';
  const disabled = (d: Date) => (!allowFuture && d > today) || (picking === 'to' && !!from && Math.abs(diffDays(from, d)) >= maxDays);
  const pick = (d: Date) => {
    if (picking === 'from' || !from) set(d, null);
    else if (d < from) set(d, from);
    else set(from, d);
  };
  const preset = (days: number) => {
    set(addDays(today, -(days - 1)), today);
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  };
  const span = from && to ? diffDays(from, to) + 1 : 0;
  const isPreset = (days: number) => !!(from && to && isSameDay(to, today) && span === days);
  const nextDisabled = !allowFuture && month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth();
  const between = (d: Date) => !!(from && to && d > from && d < to);

  return (
    <div className={s.wrap}>
      {presets && (
        <div className={s.presets} role="group" aria-label="Quick ranges">
          {[7, 30, 90]
            .filter((d) => d <= maxDays)
            .map((d) => (
              <Chip key={d} selected={isPreset(d)} onClick={() => preset(d)}>
                Last {d} days
              </Chip>
            ))}
        </div>
      )}

      <div className={s.ends}>
        <button type="button" className={`${s.end} ${picking === 'from' ? s.endOn : ''}`} onClick={() => set(null, null)}>
          <span>From</span>
          <strong>{from ? formatDate(from) : 'Pick a date'}</strong>
        </button>
        <div className={`${s.end} ${picking === 'to' ? s.endOn : ''}`}>
          <span>To</span>
          <strong>{to ? formatDate(to) : from ? 'Pick a date' : '—'}</strong>
        </div>
      </div>

      <div className={s.cal}>
        <div className={s.head}>
          <span className={s.month} aria-live="polite">
            {monthYear(month)}
          </span>
          <div className={s.navs}>
            <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month">
              <ChevronLeft aria-hidden />
            </button>
            <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month" disabled={nextDisabled}>
              <ChevronRight aria-hidden />
            </button>
          </div>
        </div>
        <div className={s.grid} role="grid" aria-label={monthYear(month)}>
          {WEEK.map((w, i) => (
            <span key={i} className={s.wd} role="columnheader" aria-label={WEEK_LONG[i]}>
              {w}
            </span>
          ))}
          {cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const isStart = !!from && isSameDay(d, from);
            const isEnd = !!to && isSameDay(d, to);
            return (
              <button
                key={i}
                type="button"
                role="gridcell"
                className={[s.day, between(d) ? s.between : '', isStart ? s.start : '', isEnd ? s.endDay : '', isStart && !to ? s.solo : '', isSameDay(d, today) ? s.today : ''].join(' ')}
                disabled={disabled(d)}
                aria-pressed={isStart || isEnd}
                aria-label={formatDate(d, 'long')}
                onClick={() => pick(d)}
              >
                {(isStart || isEnd) && <motion.span layoutId={isEnd && !isStart ? 'fj3-cal-end' : 'fj3-cal-start'} className={s.pickBg} transition={SPRING} />}
                <span className={s.dayNum}>{d.getDate()}</span>
              </button>
            );
          })}
        </div>
      </div>
      {picking === 'to' && (
        <p className={s.hint}>
          <Info aria-hidden /> Tap the end date{maxDays < 366 ? `, up to ${maxDays} days after ${from ? formatDate(from, 'short') : 'the start'}` : ''}.
        </p>
      )}
    </div>
  );
}

/** Date-range filter on its own sheet. */
export function DateRangeSheet({ open, onClose, value, onApply, title = 'Filter by date', maxDays = 90, allowFuture = false }: Props) {
  const [r, setR] = useState<DateRange>({});
  useEffect(() => {
    if (open) setR(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const span = r.from && r.to ? diffDays(fromISODate(r.from), fromISODate(r.to)) + 1 : 0;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker="Filter"
      title={title}
      description={`Pick a start and an end date, up to ${maxDays} days apart.`}
      footer={
        <>
          <Button variant="secondary" onClick={() => setR({})}>
            Clear
          </Button>
          <Button
            disabled={!!r.from && !r.to}
            onClick={() => {
              onApply(r);
              onClose();
            }}
          >
            {r.from && r.to ? `Show ${span} day${span === 1 ? '' : 's'}` : r.from ? 'Pick an end date' : 'Show all dates'}
          </Button>
        </>
      }
    >
      {open && <RangeCalendar key={String(open)} from={r.from} to={r.to} onChange={setR} maxDays={maxDays} allowFuture={allowFuture} presets />}
    </Sheet>
  );
}
