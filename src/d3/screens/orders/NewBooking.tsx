import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { Land } from '@/types';
import { BOOKING_SLOT_RANGES } from '@/data/bookings';
import { api } from '@/services/api';
import { invalidate, useMutation, useQuery } from '@/services/query';
import { useStore } from '@/services/store';
import { addDays, startOfDay, toISODate } from '@/lib/dates';
import { formatDate, formatTime, formatTimeRange, monthShort, weekdayShort } from '@/lib/format';
import { validateAcres } from '@/lib/validation';
import { Screen } from '../../layout/Screen';
import { Photo } from '../../photo/Photo';
import { Button } from '../../ui/Button';
import { FieldError, GroupLabel, TextArea, TextField } from '../../ui/Field';
import { Chip } from '../../ui/Controls';
import { EmptyState, Note, Receipt, Segments, Skel } from '../../ui/Blocks';
import { photoOf } from '../../content/meta';
import { useUI } from '../../providers';
import { useNav } from '../../nav';
import { visibleLands } from '../../content/lands';
import s from './Orders.module.css';
import { TAP, stepMotion } from '../../motion/tokens';

const STEPS = ['Crop and field', 'Date and time', 'Check and send'];
const SLOT_HINT: Record<string, string> = { '07:00': 'Early morning', '09:00': 'Morning', '12:00': 'Midday', '15:00': 'Afternoon' };
const clean = (c: string) => c.replace(/\s*\(.*\)/, '');
const today = () => toISODate(new Date());

export default function NewBooking() {
  const nav = useNav();
  const { requireVerified } = useUI();
  const verified = useStore((st) => st.session.verified);
  const lands = useQuery('lands', () => api.listLands());
  const existing = useQuery('bookings', () => api.listBookings());
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(1);
  const [land, setLand] = useState<Land | null>(null);
  const [crop, setCrop] = useState('');
  const [acres, setAcres] = useState('');
  const [sowing, setSowing] = useState('');
  const [harvest, setHarvest] = useState('');
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const create = useMutation(api.createBooking);

  useEffect(() => {
    if (!verified) requireVerified('Booking needs a verified mobile number', () => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Slots open only after the harvest date (and never before tomorrow).
  const days = useMemo(() => {
    const tomorrow = addDays(startOfDay(new Date()), 1);
    const afterHarvest = harvest ? addDays(startOfDay(new Date(`${harvest}T00:00`)), 1) : tomorrow;
    const first = afterHarvest > tomorrow ? afterHarvest : tomorrow;
    return Array.from({ length: 21 }, (_, i) => addDays(first, i));
  }, [harvest]);
  const active = visibleLands(lands.data ?? []);
  // Crops first: every crop on the farmer's fields, then the fields that grow it.
  const crops = useMemo(() => [...new Set(active.filter((l) => l.active).flatMap((l) => l.crops.map((c) => c.name)))], [active]);
  const fieldsFor = (c: string) => (c === 'Other' || !c ? active : active.filter((l) => l.crops.some((x) => x.name === c)));
  const cropOn = (l: Land, c = crop) => l.crops.find((x) => x.name === c);
  // Booking size can't be more than the land under this crop.
  const maxAcres = land ? cropOn(land)?.areaAcres ?? land.areaAcres : undefined;
  const fill = (l: Land | null, c: string) => {
    setLand(l);
    const cr = l ? cropOn(l, c) : undefined;
    setAcres(l ? String(cr?.areaAcres ?? l.areaAcres) : '');
    setSowing(cr?.sowingDate ?? '');
    setHarvest('');
    setDate(null);
  };
  const pickCrop = (c: string) => {
    setCrop(c);
    const fits = fieldsFor(c).filter((l) => l.active);
    fill(fits.length === 1 ? fits[0] : null, c);
    setErrors({});
  };
  const choose = (l: Land) => {
    fill(l, crop);
    setErrors({});
  };
  const validate = () => {
    const e: Record<string, string | null> = {};
    if (step === 1) {
      if (!crop) e.crop = 'Choose the crop.';
      else if (!land) e.land = 'Choose the field for this booking.';
      if (land) {
        e.acres = validateAcres(acres, maxAcres);
        e.sowing = sowing ? (sowing > today() ? 'The sowing date can’t be in the future.' : null) : 'Enter the sowing date.';
        e.harvest = harvest ? (sowing && harvest <= sowing ? 'The harvest date must be after the sowing date.' : null) : 'Enter the harvest date.';
      }
    }
    if (step === 2) {
      if (!date) e.date = 'Choose a date.';
      else {
        const clash = (existing.data ?? []).find((x) => x.landId === land?.id && x.date === date && ['pending', 'approved', 'in_progress', 'cancellation_requested'].includes(x.status));
        if (clash) e.date = `You already have booking #${clash.id} for ${land!.name} on this date. Pick another date.`;
      }
      if (!slot) e.slot = 'Choose a time.';
    }
    setErrors(e);
    return Object.values(e).every((v) => !v);
  };
  const next = async () => {
    if (!verified) return requireVerified('Booking needs a verified mobile number', () => undefined);
    if (!validate()) return;
    if (step < 3) {
      setDir(1);
      setStep(step + 1);
      return;
    }
    const range = BOOKING_SLOT_RANGES.find((r) => r.start === slot);
    const b = await create.mutate({ land: land!, crop, variety: cropOn(land!)?.variety, acres: Number(acres), date: date!, slot: slot!, slotEnd: range?.end, sowingDate: sowing, harvestDate: harvest, notes });
    if (b) {
      invalidate('bookings');
      invalidate('notifications');
      nav(`/bookings/${b.id}/requested`, { replace: true, state: { booking: b } });
    }
  };

  return (
    <Screen
      title="Book a field service"
      backTo="/orders?tab=bookings"
      footer={
        <div className={s.footerRow}>
          {step > 1 && (
            <Button
              variant="secondary"
              size="lg"
              icon={<ArrowLeft aria-hidden />}
              disabled={create.pending}
              onClick={() => {
                setDir(-1);
                setStep(step - 1);
              }}
            >
              Back
            </Button>
          )}
          <Button size="lg" block iconRight={step < 3 ? <ArrowRight aria-hidden /> : <Check aria-hidden />} onClick={next} loading={create.pending}>
            {step < 3 ? 'Continue' : create.pending ? 'Sending…' : 'Send request'}
          </Button>
        </div>
      }
    >
      <div className={s.page}>
        <div className={s.steps}>
          <div className={s.stepsHead}>
            <h2 className={s.stepsTitle}>{STEPS[step - 1]}</h2>
            <span className={s.stepsNum} aria-label={`Step ${step} of 3`}>
              0{step}
              <span>/03</span>
            </span>
          </div>
          <Segments done={step} total={3} label={`Step ${step} of 3`} />
        </div>

        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div key={step} {...stepMotion(dir)} className="fj3-stack" style={{ ['--gap' as string]: '22px' }}>
            {step === 1 && (
              <>
                <div className="fj3-stack" style={{ ['--gap' as string]: '10px' }}>
                  <GroupLabel id="fj3-crop">Which crop?</GroupLabel>
                  {lands.status === 'loading' && <Skel h={44} r="var(--r-pill)" />}
                  {lands.status === 'success' && active.length === 0 && <EmptyState animation="crate" title="Add a field first" body="Bookings are made for a registered field." action={<Button to="/lands/new">Add a field</Button>} compact />}
                  {active.length > 0 && (
                    <div className={s.quick} role="radiogroup" aria-labelledby="fj3-crop">
                      {[...crops, 'Other'].map((c) => {
                        const v = active.flatMap((l) => l.crops).find((x) => x.name === c)?.variety;
                        return (
                          <Chip key={c} selected={crop === c} onClick={() => pickCrop(c)}>
                            {clean(c)}
                            {v ? ` – ${v}` : ''}
                          </Chip>
                        );
                      })}
                    </div>
                  )}
                  <FieldError>{errors.crop}</FieldError>
                </div>
                {crop && (
                  <div className="fj3-stack" style={{ ['--gap' as string]: '10px' }}>
                    <GroupLabel id="fj3-land">Which field?</GroupLabel>
                    <div className={s.choices} role="radiogroup" aria-labelledby="fj3-land">
                      {fieldsFor(crop).map((l) => (
                        <motion.button key={l.id} type="button" whileTap={TAP} role="radio" aria-checked={land?.id === l.id} className={s.landOpt} disabled={!l.active} onClick={() => choose(l)}>
                          <span className={s.landThumb}>
                            <Photo id={photoOf(l)} src={l.scene.src} ratio="1/1" decorative muted={!l.active} />
                          </span>
                          <span className={s.landText}>
                            <span className={s.landName}>{l.name}</span>
                            <span className={s.landSub}>
                              {l.areaAcres} acres{cropOn(l) ? ` · ${clean(crop)} on ${cropOn(l)!.areaAcres} acres` : l.active ? ` · ${l.crops.map((c) => clean(c.name)).join(', ') || 'No crops yet'}` : ' · Inactive field'}
                            </span>
                          </span>
                          <span className={s.radio} aria-hidden>
                            {land?.id === l.id && <Check strokeWidth={3} />}
                          </span>
                        </motion.button>
                      ))}
                    </div>
                    <FieldError>{errors.land}</FieldError>
                  </div>
                )}
                {crop && land && (
                  <>
                    <TextField label="Booking area" required inputMode="decimal" suffix="acres" value={acres} onChange={(e) => setAcres(e.target.value.replace(/[^\d.]/g, ''))} error={errors.acres} hint={`Maximum: ${maxAcres} acres (based on the crop’s land size)`} />
                    <div className={s.dateRow}>
                      <TextField label="Sowing date" required type="date" max={today()} value={sowing} onChange={(e) => (setSowing(e.target.value), setErrors((x) => ({ ...x, sowing: null })))} error={errors.sowing} />
                      <TextField label="Harvest date" required type="date" min={sowing || undefined} value={harvest} onChange={(e) => (setHarvest(e.target.value), setDate(null), setErrors((x) => ({ ...x, harvest: null })))} error={errors.harvest} />
                    </div>
                    <Note>Slots are available only for dates after the harvest date.</Note>
                  </>
                )}
              </>
            )}
            {step === 2 && (
              <>
                <div className="fj3-stack" style={{ ['--gap' as string]: '10px' }}>
                  <GroupLabel id="fj3-date">Preferred date</GroupLabel>
                  <div className={s.dates} role="group" aria-labelledby="fj3-date">
                    {days.map((d) => {
                      const iso = toISODate(d);
                      return (
                        <button key={iso} type="button" className={s.date} aria-pressed={date === iso} aria-label={formatDate(d, 'long')} onClick={() => setDate(iso)}>
                          {weekdayShort(d)}
                          <strong>{d.getDate()}</strong>
                          {monthShort(d)}
                        </button>
                      );
                    })}
                  </div>
                  <FieldError>{errors.date}</FieldError>
                </div>
                <div className="fj3-stack" style={{ ['--gap' as string]: '10px' }}>
                  <GroupLabel id="fj3-slot">Preferred time</GroupLabel>
                  <div className={s.slots} role="group" aria-labelledby="fj3-slot">
                    {BOOKING_SLOT_RANGES.map((r) => (
                      <button key={r.start} type="button" className={s.slot} aria-pressed={slot === r.start} onClick={() => setSlot(r.start)}>
                        <strong>{formatTimeRange(r.start, r.end)}</strong>
                        {SLOT_HINT[r.start]}
                      </button>
                    ))}
                  </div>
                  <FieldError>{errors.slot}</FieldError>
                </div>
                <Note>The team confirms the exact time when they approve your booking.</Note>
              </>
            )}
            {step === 3 && land && date && slot && (
              <>
                <Receipt
                  rows={[
                    { label: 'Field', value: land.name },
                    { label: 'Crop', value: `${clean(crop)}${cropOn(land)?.variety ? ` – ${cropOn(land)!.variety}` : ''}` },
                    { label: 'Area', value: `${acres} acres` },
                    { label: 'Date', value: formatDate(date, 'long') },
                    { label: 'Time', value: (() => { const r = BOOKING_SLOT_RANGES.find((x) => x.start === slot); return r ? formatTimeRange(r.start, r.end) : formatTime(slot); })() },
                    { label: 'Sowing date', value: formatDate(sowing) },
                    { label: 'Harvest date', value: formatDate(harvest) },
                  ]}
                />
                <TextArea label="Notes for the team" optional placeholder="For example: straw is spread across the whole field" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} />
                <p className="fj3-small fj3-c3">You’ll get a notification when it’s approved and an operator is assigned.</p>
                {create.error && (
                  <Note tone="danger" icon={<AlertTriangle aria-hidden />} title="Request not sent">
                    {create.error.message}
                  </Note>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Screen>
  );
}
