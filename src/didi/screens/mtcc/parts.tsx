import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { formatTime } from '@/lib/format';
import { StatusTag } from '../../ui/Blocks';
import { useMyAttendance } from '../../store';
import { hoursLabel, workedMinutes, type AttendanceDay } from '../../data/attendance';
import { DAY_LABEL, DAY_TONE, dayStatus, mtccAttendance } from '../../data/mtcc';
import { to } from '../../paths';
import s from './Mtcc.module.css';

/** Every attendance day, latest first: the ones marked on this phone and the sample ones. */
export function useDays(): AttendanceDay[] {
  const local = useMyAttendance();
  return useMemo(() => {
    const map = new Map(mtccAttendance().map((d) => [d.date, d]));
    local.forEach((d) => map.set(d.date, d));
    return [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
  }, [local]);
}

/** Where a check-in or check-out was made. */
export function placeOf(d: AttendanceDay, which: 'in' | 'out'): string {
  const p = which === 'in' ? d.inProof : d.outProof;
  return p ? `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}` : d.place ?? '';
}

export function DayTag({ d }: { d: AttendanceDay }) {
  const st = dayStatus(d);
  return <StatusTag tone={DAY_TONE[st]}>{DAY_LABEL[st]}</StatusTag>;
}

/** One day: check-in and check-out with their places, total time and status. Opens its details. */
export function DayCard({ d }: { d: AttendanceDay }) {
  const date = new Date(`${d.date}T00:00`);
  const rows = [
    { label: 'Check in', at: d.in, place: placeOf(d, 'in') },
    { label: 'Check out', at: d.out, place: d.out ? placeOf(d, 'out') : '' },
  ];
  return (
    <Link to={to(`/attendance/${d.date}`)} className={s.day}>
      <span className={s.dayTop}>
        <span className={s.date}>
          <strong className="didi-num">{String(date.getDate()).padStart(2, '0')}</strong>
          <small>{new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(date)}</small>
          <small>{new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(date)}</small>
        </span>
        <span className={s.checks}>
          {d.in ? (
            rows.map((r) => (
              <span key={r.label}>
                <small>{r.label}</small>
                <strong>{r.at ? formatTime(r.at) : '--:--'}</strong>
                {r.place && (
                  <em className="didi-num">
                    <MapPin aria-hidden /> {r.place}
                  </em>
                )}
              </span>
            ))
          ) : (
            <strong>No check-in</strong>
          )}
        </span>
      </span>
      {d.out && dayStatus(d) === 'present' && (
        <span className={s.line}>
          Total time <strong>{hoursLabel(workedMinutes(d))}</strong>
        </span>
      )}
      <span className={s.line}>
        Status <DayTag d={d} />
      </span>
    </Link>
  );
}

export function DayList({ days }: { days: AttendanceDay[] }) {
  return (
    <ul className={s.days}>
      {days.map((d) => (
        <li key={d.date}>
          <DayCard d={d} />
        </li>
      ))}
    </ul>
  );
}
