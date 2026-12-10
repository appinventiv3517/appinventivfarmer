import { useEffect, useState } from 'react';
import { Sprout, CircleDot } from 'lucide-react';
import type { Booking, BookingStatus } from '@/types';
import { Sheet } from '../../ui/Sheet';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/Field';
import { PickerField } from '../profile-setup/Picker';
import { BOOKING_STATUS_LABEL } from '../../content/meta';
import s from './Orders.module.css';

export interface BookingFilter {
  crop: string;
  status: BookingStatus | '';
  from: string;
  to: string;
}
export const NO_BOOKING_FILTER: BookingFilter = { crop: '', status: '', from: '', to: '' };

export function applyBookingFilter(list: Booking[], f: BookingFilter): Booking[] {
  return list.filter((b) => (!f.crop || b.crop === f.crop) && (!f.status || b.status === f.status) && (!f.from || b.date >= f.from) && (!f.to || b.date <= f.to));
}

export function countFilters(f: BookingFilter) {
  return [f.crop, f.status, f.from || f.to].filter(Boolean).length;
}

/** Filter bookings, as in the Kisani Urjaa app: crop, status and a date range, then Apply. */
export function BookingFilterSheet({ open, onClose, value, onApply, crops }: { open: boolean; onClose: () => void; value: BookingFilter; onApply: (f: BookingFilter) => void; crops: string[] }) {
  const [f, setF] = useState(value);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (open) (setF(value), setErr(null));
  }, [open, value]);
  const apply = () => {
    if (f.from && f.to && f.to < f.from) return setErr('The To date must be on or after the From date.');
    onApply(f);
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filter bookings"
      footer={
        <div className={s.footerRow}>
          <Button size="lg" variant="secondary" onClick={() => (onApply(NO_BOOKING_FILTER), onClose())}>
            Clear
          </Button>
          <Button size="lg" block onClick={apply}>
            Apply
          </Button>
        </div>
      }
    >
      <div className="fj3-stack" style={{ ['--gap' as string]: '16px' }}>
        <PickerField label="Crop" value={f.crop} onChange={(v) => setF({ ...f, crop: v === 'all' ? '' : v })} options={[{ value: 'all', label: 'All crops' }, ...crops.map((c) => ({ value: c, label: c }))]} placeholder="All crops" sheetTitle="Crop" icon={<Sprout aria-hidden />} />
        <PickerField
          label="Status"
          value={f.status}
          onChange={(v) => setF({ ...f, status: v === 'all' ? '' : (v as BookingStatus) })}
          options={[{ value: 'all', label: 'All statuses' }, ...(Object.keys(BOOKING_STATUS_LABEL) as BookingStatus[]).map((k) => ({ value: k, label: BOOKING_STATUS_LABEL[k] }))]}
          placeholder="All statuses"
          sheetTitle="Status"
          icon={<CircleDot aria-hidden />}
        />
        <div className={s.dateRow}>
          <TextField label="From" type="date" value={f.from} onChange={(e) => (setF({ ...f, from: e.target.value }), setErr(null))} />
          <TextField label="To" type="date" value={f.to} min={f.from || undefined} onChange={(e) => (setF({ ...f, to: e.target.value }), setErr(null))} error={err} />
        </div>
      </div>
    </Sheet>
  );
}
