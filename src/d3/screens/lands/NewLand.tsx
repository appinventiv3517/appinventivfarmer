import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Keyboard, Loader2, LocateFixed, MapPinCheck } from 'lucide-react';
import type { AreaUnit, Land, SceneKind } from '@/types';
import { areaText, toAcres, UNIT_HINT, UNIT_LABEL } from '@/lib/landUnits';
import { currentPosition, KNOWN_PINCODES, lookupPincode, reverseGeocode, type FoundAddress } from '@/lib/geocode';
import { invalidate } from '@/services/query';
import { actions, useStore } from '@/services/store';
import { useStatusTone } from '@/lib/statusTone';
import { validatePincode, validateRequired } from '@/lib/validation';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { FieldError, GroupLabel, SelectField, TextField } from '../../ui/Field';
import { Chip, Toggle } from '../../ui/Controls';
import { Note, Receipt, Segments } from '../../ui/Blocks';
import { FjLottie } from '../../lottie/Lottie';
import { RevealText } from '../../motion/Reveal';
import { useNav } from '../../nav';
import { Photo } from '../../photo/Photo';
import o from '../orders/Orders.module.css';
import { stepMotion } from '../../motion/tokens';
import s from './Lands.module.css';

const STATES = ['Maharashtra', 'Madhya Pradesh', 'Karnataka', 'Telangana', 'Gujarat', 'Uttar Pradesh', 'Rajasthan', 'Punjab'];
const STEPS = ['About the field', 'Where it is', 'Check and save'];
const SCENES: SceneKind[] = ['paddy', 'wheat', 'cotton', 'mustard', 'canal', 'soil'];

function Saved({ land }: { land: Land }) {
  const nav = useNav();
  useStatusTone('dark');
  return (
    <div className={`${o.success}`}>
      <div className={o.successPhoto}>
        <Photo id="paddy-field" ratio="fill" shade="bottom" priority />
      </div>
      <div className={o.successTop}>
        <FjLottie name="sprout" size={140} night loop={false} label="Field saved" />
        <p className={o.successKicker}>{areaText(land)} · {land.address.village}</p>
        <RevealText text={`${land.name} is saved`} className={o.successTitle} delay={0.3} />
        <p className={o.successBody}>Next, add the crops you grow there, so bookings and advice match this field.</p>
      </div>
      <div className={o.successBottom}>
        <div className={o.successActions}>
          <Button size="lg" block onClick={() => nav(`/lands/${land.id}`, { replace: true })}>
            Add crops
          </Button>
          <Button variant="ghost" block onClick={() => nav('/lands', { replace: true })}>
            See all fields
          </Button>
        </div>
      </div>
    </div>
  );
}

type Method = 'gps' | 'pin' | null;
const UNITS: AreaUnit[] = ['acre', 'hectare', 'guntha', 'bigha'];

export default function NewLand() {
  const profile = useStore((st) => st.profile);
  const count = useStore((st) => st.lands.length);
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(1);
  const [saved, setSaved] = useState<Land | null>(null);
  const [f, setF] = useState({ name: '', area: '', unit: 'acre' as AreaUnit, ownership: 'Owned' as 'Owned' | 'Leased', line: '', village: '', taluka: '', district: '', state: '', pincode: '' });
  const [method, setMethod] = useState<Method>(null);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locNote, setLocNote] = useState<{ tone: 'info' | 'warning'; text: string } | null>(null);
  const [pinState, setPinState] = useState<'idle' | 'loading' | 'found' | 'unknown'>('idle');
  const [places, setPlaces] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const fill = (a: FoundAddress) =>
    setF((x) => ({ ...x, village: a.village ?? x.village, taluka: a.taluka ?? x.taluka, district: a.district ?? x.district, state: a.state ?? x.state, pincode: a.pincode ?? x.pincode }));
  const acres = f.area && Number(f.area) > 0 ? toAcres(Number(f.area), f.unit) : null;

  const useLocation = async () => {
    setMethod('gps');
    setLocating(true);
    setLocNote(null);
    setErrors({});
    try {
      const pos = await currentPosition();
      setCoords(pos);
      actions.setLocation('granted', pos);
      try {
        fill(await reverseGeocode(pos.latitude, pos.longitude));
        setLocNote({ tone: 'info', text: 'Address filled in from your location. Check it and correct anything that’s wrong.' });
      } catch {
        fill({ village: profile.village, taluka: profile.taluka, district: profile.district, state: profile.state, pincode: profile.pincode });
        setLocNote({ tone: 'warning', text: 'Your location is saved, but the address couldn’t be looked up. We used your profile address — check it below.' });
      }
    } catch {
      setCoords(null);
      setMethod('pin');
      setLocNote({ tone: 'warning', text: 'Location is off or not allowed, so enter the PIN code instead. You can turn on location in your phone’s settings.' });
    } finally {
      setLocating(false);
    }
  };

  const onPin = async (raw: string) => {
    const pin = raw.replace(/\D/g, '').slice(0, 6);
    set('pincode', pin);
    setErrors((e) => ({ ...e, pincode: null }));
    if (pin.length !== 6) return setPinState('idle');
    setPinState('loading');
    let found: FoundAddress | undefined;
    try {
      found = await lookupPincode(pin);
    } catch {
      found = KNOWN_PINCODES[pin];
    }
    if (found) {
      setF((x) => ({ ...x, district: found!.district ?? '', state: found!.state ?? '', taluka: found!.taluka ?? '' }));
      setPlaces(found.places ?? []);
      setPinState('found');
    } else {
      setPlaces([]);
      setPinState('unknown');
    }
  };

  const validate = () => {
    let e: Record<string, string | null> = {};
    if (step === 1) e = { name: validateRequired(f.name, 'a name you’ll recognise, like “Canal field”'), area: f.area.trim() ? (Number(f.area) > 0 ? null : 'Area must be more than 0.') : `Enter the area in ${UNIT_LABEL[f.unit].many}.` };
    if (step === 2) {
      if (!method) e = { method: 'Choose how to add the address.' };
      else e = { village: validateRequired(f.village, 'the village'), district: validateRequired(f.district, 'the district'), state: validateRequired(f.state, 'the state'), pincode: validatePincode(f.pincode) };
    }
    setErrors(e);
    return Object.values(e).every((v) => !v);
  };
  const next = () => {
    if (!validate()) return;
    if (step < 3) {
      setDir(1);
      setStep(step + 1);
      return;
    }
    const land: Land = {
      id: `l-${Date.now().toString(36)}`,
      name: f.name.trim(),
      areaAcres: acres ?? Number(f.area),
      areaValue: Number(f.area),
      areaUnit: f.unit,
      ownership: f.ownership,
      active: true,
      geo: coords ? 'geotagged' : 'none',
      coords: coords ?? undefined,
      scene: { kind: SCENES[count % SCENES.length], seed: 40 + count, time: 'morning' },
      address: { line: f.line.trim(), village: f.village.trim(), taluka: f.taluka.trim(), district: f.district.trim(), state: f.state.trim(), pincode: f.pincode },
      crops: [],
    };
    actions.addLand(land);
    invalidate('lands');
    setSaved(land);
  };

  if (saved) return <Saved land={saved} />;

  const fields = (
    <>
      <TextField label="PIN code" inputMode="numeric" maxLength={6} value={f.pincode} onChange={(e) => (method === 'pin' ? onPin(e.target.value) : set('pincode', e.target.value.replace(/\D/g, '')))} error={errors.pincode} hint={method === 'pin' ? (pinState === 'loading' ? 'Looking up this PIN code…' : pinState === 'found' ? 'District and state filled in from the PIN code' : pinState === 'unknown' ? 'PIN code not found — fill in the details below' : '6 digits') : undefined} autoFocus={method === 'pin'} />
      {method === 'pin' && pinState === 'idle' ? null : (
        <>
          <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
            <TextField label="Village" value={f.village} onChange={(e) => set('village', e.target.value)} error={errors.village} />
            {method === 'pin' && places.length > 0 && (
              <div className={s.placeChips} role="group" aria-label="Places for this PIN code">
                {places.map((p) => (
                  <Chip key={p} selected={f.village === p} onClick={() => set('village', p)}>
                    {p}
                  </Chip>
                ))}
              </div>
            )}
          </div>
          <div className={s.grid2}>
            <TextField label="Mandal" optional value={f.taluka} onChange={(e) => set('taluka', e.target.value)} />
            <TextField label="District" value={f.district} onChange={(e) => set('district', e.target.value)} error={errors.district} />
          </div>
          <SelectField label="State" value={f.state} onChange={(v) => set('state', v)} options={(STATES.includes(f.state) || !f.state ? STATES : [f.state, ...STATES]).map((x) => ({ value: x, label: x }))} placeholder="Choose the state" error={errors.state} />
          <TextField label="Address" optional placeholder="Survey or gat number, landmark" value={f.line} onChange={(e) => set('line', e.target.value)} />
        </>
      )}
    </>
  );

  return (
    <Screen
      title="Add a field"
      backTo="/lands"
      footer={
        <div className={o.footerRow}>
          {step > 1 && (
            <Button
              variant="secondary"
              size="lg"
              icon={<ArrowLeft aria-hidden />}
              onClick={() => {
                setDir(-1);
                setStep(step - 1);
              }}
            >
              Back
            </Button>
          )}
          <Button size="lg" block iconRight={step < 3 ? <ArrowRight aria-hidden /> : <Check aria-hidden />} onClick={next} disabled={locating}>
            {step < 3 ? 'Continue' : 'Save field'}
          </Button>
        </div>
      }
    >
      <div className={o.page}>
        <div className={o.steps}>
          <div className={o.stepsHead}>
            <h2 className={o.stepsTitle}>{STEPS[step - 1]}</h2>
            <span className={o.stepsNum} aria-label={`Step ${step} of 3`}>
              0{step}
              <span>/03</span>
            </span>
          </div>
          <Segments done={step} total={3} label={`Step ${step} of 3`} />
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} className={s.form} {...stepMotion(dir)}>
            {step === 1 && (
              <>
                <TextField label="Field name" placeholder="e.g. Canal field" value={f.name} onChange={(e) => set('name', e.target.value)} error={errors.name} hint="A name you’ll recognise in bookings" autoFocus />
                <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
                  <TextField
                    label="Area"
                    inputMode="decimal"
                    suffix={UNIT_LABEL[f.unit].many}
                    placeholder="e.g. 5"
                    value={f.area}
                    onChange={(e) => set('area', e.target.value.replace(/[^\d.]/g, ''))}
                    error={errors.area}
                    hint={acres != null && f.unit !== 'acre' ? `= ${acres} acres · ${UNIT_HINT[f.unit]}` : UNIT_HINT[f.unit]}
                  />
                  <div className={s.placeChips} role="radiogroup" aria-label="Area unit">
                    {UNITS.map((u) => (
                      <Chip key={u} selected={f.unit === u} onClick={() => set('unit', u)}>
                        {UNIT_LABEL[u].many[0].toUpperCase() + UNIT_LABEL[u].many.slice(1)}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
                  <GroupLabel>Do you own or lease it?</GroupLabel>
                  <Toggle label="Ownership" value={f.ownership} onChange={(v) => set('ownership', v)} options={[{ value: 'Owned', label: 'Owned' }, { value: 'Leased', label: 'Leased' }]} />
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <div className="fj3-stack" style={{ ['--gap' as string]: '10px' }}>
                  <GroupLabel id="nl-method">How do you want to add the address?</GroupLabel>
                  <div className={s.methods} role="radiogroup" aria-labelledby="nl-method">
                    <button type="button" role="radio" aria-checked={method === 'gps'} className={s.method} onClick={useLocation} disabled={locating}>
                      <span className={s.methodIcon}>{locating ? <Loader2 className={s.spin} aria-hidden /> : <LocateFixed aria-hidden />}</span>
                      <span className={s.methodText}>
                        <strong>{locating ? 'Finding your location…' : 'Use current location'}</strong>
                        <small>Stand in the field. The address fills in by itself.</small>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={method === 'pin'}
                      className={s.method}
                      onClick={() => {
                        setMethod('pin');
                        setCoords(null);
                        setLocNote(null);
                        setErrors({});
                        setPinState(f.pincode.length === 6 ? 'found' : 'idle');
                      }}
                    >
                      <span className={s.methodIcon}>
                        <Keyboard aria-hidden />
                      </span>
                      <span className={s.methodText}>
                        <strong>Enter PIN code</strong>
                        <small>Type the PIN code and add the details yourself.</small>
                      </span>
                    </button>
                  </div>
                  <FieldError>{errors.method}</FieldError>
                </div>
                {locNote && <Note tone={locNote.tone}>{locNote.text}</Note>}
                {method === 'gps' && coords && (
                  <p className={s.pinned}>
                    <MapPinCheck aria-hidden /> Location pinned · {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}
                  </p>
                )}
                {method && !locating && fields}
              </>
            )}
            {step === 3 && (
              <>
                <Receipt
                  rows={[
                    { label: 'Name', value: f.name },
                    { label: 'Area', value: areaText({ areaAcres: acres ?? Number(f.area), areaValue: Number(f.area), areaUnit: f.unit }) },
                    { label: 'Ownership', value: f.ownership },
                    { label: 'Location', value: coords ? 'Geotagged' : 'Not geofenced' },
                    { label: 'PIN code', value: f.pincode },
                    { label: 'Address', value: [f.line, f.village, f.taluka, f.district, f.state].filter(Boolean).join(', '), stacked: true },
                  ]}
                />
                <Note tone="info">After saving, add the crops you grow on this field. Your Kisani Didi will walk the boundary to geofence it on her next visit.</Note>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Screen>
  );
}
