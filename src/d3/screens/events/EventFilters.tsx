import { useEffect, useState } from 'react';
import { CircleDot } from 'lucide-react';
import type { FarmEvent, Interest } from '@/types';
import { eventStatus } from '@/data/events';
import { Sheet } from '../../ui/Sheet';
import { Button } from '../../ui/Button';
import { FieldError, GroupLabel } from '../../ui/Field';
import { RangeCalendar } from '../../ui/DateRange';
import { PickerField } from '../profile-setup/Picker';
import o from '../orders/Orders.module.css';

/** Every status an event can be in, from the event's side and from the farmer's. */
export const EVENT_STATUS_LABEL = {
  live: 'Happening now',
  upcoming: 'Upcoming',
  postponed: 'Postponed',
  reg_open: 'Registration open',
  reg_closed: 'Registration closed',
  seats_full: 'Seats full',
  completed: 'Completed',
  cancelled: 'Cancelled',
  attended: 'Attended',
  interested: 'Interested',
  not_interested: 'Not interested',
  no_reply: 'No reply yet',
} as const;
export type EventFilterStatus = keyof typeof EVENT_STATUS_LABEL;

/** Statuses that can match on each tab. */
export const TAB_FILTER_STATUSES: Record<'upcoming' | 'other', EventFilterStatus[]> = {
  upcoming: ['live', 'upcoming', 'postponed', 'reg_open', 'reg_closed', 'seats_full', 'interested', 'not_interested', 'no_reply'],
  other: ['completed', 'cancelled', 'attended', 'interested', 'not_interested', 'no_reply'],
};

export interface EventFilter {
  status: EventFilterStatus | '';
  from: string;
  to: string;
}
export const NO_EVENT_FILTER: EventFilter = { status: '', from: '', to: '' };

export function countEventFilters(f: EventFilter) {
  return [f.status, f.from || f.to].filter(Boolean).length;
}

export function matchesStatus(e: FarmEvent, status: EventFilterStatus, reply: Interest | undefined): boolean {
  const st = eventStatus(e);
  const cancelled = e.state === 'cancelled';
  switch (status) {
    case 'live':
      return !cancelled && st === 'live';
    case 'upcoming':
      return !cancelled && st === 'upcoming';
    case 'postponed':
      return !cancelled && st !== 'completed' && e.state === 'postponed';
    case 'reg_open':
      return !cancelled && st !== 'completed' && e.registration === 'open';
    case 'reg_closed':
      return !cancelled && st !== 'completed' && e.registration === 'closed';
    case 'seats_full':
      return !cancelled && st !== 'completed' && e.registration === 'full';
    case 'completed':
      return !cancelled && st === 'completed';
    case 'cancelled':
      return cancelled;
    case 'attended':
      return !cancelled && st === 'completed' && !!e.attended;
    case 'interested':
    case 'not_interested':
      return reply === status;
    case 'no_reply':
      return !reply;
  }
}

export function applyEventFilter(list: FarmEvent[], f: EventFilter, replies: Record<string, Interest>) {
  return list.filter((e) => {
    if (f.status && !matchesStatus(e, f.status, replies[e.id])) return false;
    const d = e.start.slice(0, 10);
    return (!f.from || d >= f.from) && (!f.to || d <= f.to);
  });
}

/** Filter events by status and a date range, then Apply (as in Bookings). */
export function EventFilterSheet({ open, onClose, value, onApply, statuses }: { open: boolean; onClose: () => void; value: EventFilter; onApply: (f: EventFilter) => void; statuses: EventFilterStatus[] }) {
  const [f, setF] = useState(value);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (open) (setF(value), setErr(null));
  }, [open, value]);
  const apply = () => {
    if (f.from && f.to && f.to < f.from) return setErr('The To date must be on or after the From date.');
    // Only a start date picked: filter that single day.
    onApply(f.from && !f.to ? { ...f, to: f.from } : f);
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filter events"
      footer={
        <div className={o.footerRow}>
          <Button size="lg" variant="secondary" onClick={() => (onApply(NO_EVENT_FILTER), onClose())}>
            Clear
          </Button>
          <Button size="lg" block onClick={apply}>
            Apply
          </Button>
        </div>
      }
    >
      <div className="fj3-stack" style={{ ['--gap' as string]: '16px' }}>
        <PickerField
          label="Status"
          value={f.status}
          onChange={(v) => setF({ ...f, status: v === 'all' ? '' : (v as EventFilterStatus) })}
          options={[{ value: 'all', label: 'All statuses' }, ...statuses.map((k) => ({ value: k, label: EVENT_STATUS_LABEL[k] }))]}
          placeholder="All statuses"
          sheetTitle="Event status"
          icon={<CircleDot aria-hidden />}
        />
        <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
          <GroupLabel id="ef-dates">Event date</GroupLabel>
          <RangeCalendar from={f.from || undefined} to={f.to || undefined} onChange={(r) => (setF({ ...f, from: r.from ?? '', to: r.to ?? '' }), setErr(null))} maxDays={366} allowFuture />
          <FieldError>{err}</FieldError>
        </div>
      </div>
    </Sheet>
  );
}
