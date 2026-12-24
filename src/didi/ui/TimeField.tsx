import { useEffect, useId, useState } from 'react';
import { Clock } from 'lucide-react';
import { Sheet } from '@/d3/ui/Sheet';
import { Toggle } from '@/d3/ui/Controls';
import fs from '@/d3/ui/Field.module.css';
import { Button } from './Button';
import { clock } from '../data/bookings';
import d from './DateField.module.css';
import s from './TimeField.module.css';

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const pad = (n: number) => String(n).padStart(2, '0');

/** Time input (HH:mm) with the app's own picker: hour, minutes and AM or PM. */
export function TimeField({ label, value, onChange, required, invalid }: { label: string; value: string; onChange: (v: string) => void; required?: boolean; invalid?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [h, setH] = useState(10);
  const [m, setM] = useState(0);
  const [half, setHalf] = useState<'AM' | 'PM'>('AM');
  useEffect(() => {
    if (!open) return;
    const [hh, mm] = (value || '10:00').split(':').map(Number);
    setH(hh % 12 || 12);
    setM(mm);
    setHalf(hh < 12 ? 'AM' : 'PM');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const picked = `${pad((h % 12) + (half === 'PM' ? 12 : 0))}:${pad(m)}`;
  const cells = (label2: string, list: number[], on: number, set: (n: number) => void, show: (n: number) => string) => (
    <div role="group" aria-label={label2}>
      <p className={s.head}>{label2}</p>
      <div className={s.grid}>
        {list.map((n) => (
          <button key={n} type="button" className={`${s.cell} ${n === on ? s.on : ''}`} aria-pressed={n === on} onClick={() => set(n)}>
            {show(n)}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <div className={fs.field}>
      <span className={fs.label} id={`${id}-l`}>
        <span>
          {label}
          {required && (
            <span className={fs.req} aria-hidden>
              {' '}*
            </span>
          )}
        </span>
      </span>
      <button type="button" className={`${fs.box} ${d.trigger} ${invalid ? fs.invalid : ''}`} onClick={() => setOpen(true)} aria-labelledby={`${id}-l ${id}-v`} aria-haspopup="dialog">
        <Clock className={d.icon} aria-hidden />
        <span id={`${id}-v`} className={`${d.value} ${value ? '' : d.placeholder}`}>
          {value ? clock(value) : '--:--'}
        </span>
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        kicker={label}
        title={clock(picked)}
        footer={
          <Button size="lg" block onClick={() => (onChange(picked), setOpen(false))}>
            Confirm
          </Button>
        }
      >
        <div className={s.body}>
          <Toggle label="AM or PM" value={half} onChange={setHalf} options={[{ value: 'AM', label: 'AM' }, { value: 'PM', label: 'PM' }]} />
          {cells('Hour', HOURS, h, setH, String)}
          {cells('Minutes', MINUTES, m, setM, pad)}
        </div>
      </Sheet>
    </div>
  );
}
