import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import { Camera, Gauge, LogIn, LogOut, MapPin, MapPinOff, RefreshCw, RotateCcw } from 'lucide-react';
import { formatTime } from '@/lib/format';
import { Sheet } from '@/d3/ui/Sheet';
import { SuccessMark } from '../../ui/SuccessMark';
import { Button } from '../../ui/Button';
import { didi, getDidi, useAccount } from '../../store';
import { DEPUTATION_MANDALS, WORK_TYPES, type WorkType } from '../../data/fm';
import { PickField } from '../../ui/PickField';
import { Chip, ChipRow } from '@/d3/ui/Controls';
import { TextField } from '@/d3/ui/Field';
import { hoursLabel, workedMinutes, type CheckProof } from '../../data/attendance';
import { isoDay } from '../../data/dates';
import { PinMap } from '../events/PinMap';
import s from './Attendance.module.css';

/** Prototype only: stands in when the browser can't share a location (e.g. inside a preview frame). Buldhana district. */

type Loc = { state: 'finding' } | { state: 'found'; lat: number; lng: number; sample?: boolean } | { state: 'none'; reason: string };

function useLocation(active: boolean) {
  const [loc, setLoc] = useState<Loc>({ state: 'finding' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!active) return;
    setLoc({ state: 'finding' });
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLoc({ state: 'none', reason: 'This device can’t share location.' });
      return;
    }
    let done = false;
    const timer = setTimeout(() => !done && setLoc({ state: 'none', reason: 'Location is taking too long.' }), 8000);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        done = true;
        clearTimeout(timer);
        setLoc({ state: 'found', lat: p.coords.latitude, lng: p.coords.longitude });
      },
      (e) => {
        done = true;
        clearTimeout(timer);
        setLoc({ state: 'none', reason: e.code === 1 ? 'Location permission is off. Turn it on in your phone’s settings.' : 'Location isn’t available right now.' });
      },
      { enableHighAccuracy: true, timeout: 7500, maximumAge: 60_000 },
    );
    return () => clearTimeout(timer);
  }, [active, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { loc, retry };
}

/** Square-crops and shrinks a camera photo to a small JPEG, so it fits in the record on this device. */
async function shrinkSelfie(file: File, px = 320): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    c.getContext('2d')!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, px, px);
    return c.toDataURL('image/jpeg', 0.72);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Check in / Check out: the Didi takes a selfie and the app captures her
 * location. Both are needed before she can confirm, and both are saved with
 * the record. Used on Home and Attendance.
 */
export function CheckSheet({ kind, open, onClose }: { kind: 'in' | 'out'; open: boolean; onClose: () => void }) {
  const { loc, retry } = useLocation(open);
  const [selfie, setSelfie] = useState<string | null>(null);
  const [selfieErr, setSelfieErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const input = useRef<HTMLInputElement>(null);
  const fuelInput = useRef<HTMLInputElement>(null);
  // Farm Manager and Farm Operator check-in also asks for the work type (and the mandal on deputation).
  // The Farm Manager adds a fuel meter photo and the KM reading; the Farm Operator sees his place on a map.
  const account = useAccount();
  const staff = account !== 'kisani-didi' && kind === 'in';
  const fm = account === 'farm-manager' && kind === 'in';
  const operator = account === 'farm-operator' && kind === 'in';
  const [work, setWork] = useState<WorkType | null>(null);
  const [mandal, setMandal] = useState('');
  const [fuel, setFuel] = useState<string | null>(null);
  const [km, setKm] = useState('');
  const action = kind === 'in' ? 'check-in' : 'check-out';

  useEffect(() => {
    if (!open) return;
    setDone(null);
    setSelfie(null);
    setSelfieErr(null);
    setWork(null);
    setMandal('');
    setFuel(null);
    setKm('');
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(t);
  }, [open]);

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setSelfieErr('That isn’t a photo. Take a selfie with the camera.');
    try {
      setSelfie(await shrinkSelfie(file));
      setSelfieErr(null);
    } catch {
      setSelfieErr('The photo couldn’t be read. Take it again.');
    }
  };

  const onFuel = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file?.type.startsWith('image/')) setFuel(await shrinkSelfie(file, 480).catch(() => null));
  };
  const workOk = !!work && (work === 'On designated' || !!mandal);
  const kmOk = /^\d{1,7}$/.test(km.trim());
  const ready = !!selfie && loc.state === 'found' && (!staff || workOk) && (!fm || (!!fuel && kmOk));
  const confirm = () => {
    if (!selfie || loc.state !== 'found') return;
    const proof: CheckProof = { selfie, lat: loc.lat, lng: loc.lng, ...(fm && fuel ? { fuelPhoto: fuel, km: Number(km) } : {}), ...(loc.sample ? { sampleLocation: true } : {}) };
    if (staff && work) didi.checkInFm(work, work === 'On deputation' ? mandal : undefined, proof);
    else if (kind === 'in') didi.checkIn(getDidi().profile.village, proof);
    else didi.checkOut(proof);
    // The sheet itself confirms (no separate toast, which would land on top of the closing sheet).
    const today = getDidi().attendance.find((d) => d.date === isoDay(new Date()) && (!d.account || d.account === account));
    const at = formatTime(new Date());
    setDone(kind === 'in' ? `Checked in at ${at}` : `Checked out at ${at} · ${hoursLabel(today ? workedMinutes(today) : 0)} worked today`);
    setTimeout(onClose, 1800);
  };

  const hint = staff && !work ? 'Choose your work type to continue.' : staff && !workOk ? 'Select the mandal to continue.' : !selfie ? 'Take a selfie to continue.' : fm && !fuel ? 'Add a fuel meter photo to continue.' : fm && !kmOk ? 'Enter the KM reading to continue.' : loc.state === 'finding' ? 'Waiting for your location…' : loc.state === 'none' ? 'Your location is needed to continue.' : null;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker="Attendance"
      title={done ? (kind === 'in' ? 'You’re checked in' : 'You’re checked out') : kind === 'in' ? 'Check in for today' : 'Check out for today'}
      footer={
        !done && (
          <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
            <Button size="lg" block icon={kind === 'in' ? <LogIn aria-hidden /> : <LogOut aria-hidden />} onClick={confirm} disabled={!ready}>
              {kind === 'in' ? `Check in at ${formatTime(now)}` : `Check out at ${formatTime(now)}`}
            </Button>
            {hint && (
              <p className={s.sheetHint} aria-live="polite">
                {hint}
              </p>
            )}
            <Button size="lg" block variant="ghost" onClick={onClose}>
              Not now
            </Button>
          </div>
        )
      }
    >
      {done ? (
        <motion.div className={s.done} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
          <SuccessMark size={96} label="Done" />
          <p className={s.doneText}>{done}</p>
        </motion.div>
      ) : (
        <div className={s.proof}>
          <input ref={input} type="file" accept="image/*" capture="user" hidden onChange={onPhoto} />
          {staff && <p className={s.siteLabel}>Work type for today *</p>}
          {staff && (
            <ChipRow label="Work type for today" className={s.workTypes}>
              {WORK_TYPES.map((x) => (
                <Chip key={x} selected={work === x} onClick={() => setWork(x)}>
                  {x}
                </Chip>
              ))}
            </ChipRow>
          )}
          {staff && work === 'On deputation' && <PickField label="Mandal" required searchable value={mandal} onChange={setMandal} options={DEPUTATION_MANDALS.map((m) => ({ value: m, label: m }))} placeholder="Select mandal" emptyText="No mandal found" />}

          <div className={s.proofRow}>
            <span className={s.proofStep}>1</span>
            {selfie ? (
              <img className={s.selfie} src={selfie} alt={`Your ${action} selfie`} />
            ) : (
              <span className={`${s.selfie} ${s.selfieEmpty}`} aria-hidden>
                <Camera />
              </span>
            )}
            <span className={s.proofText}>
              <strong>{selfie ? 'Selfie taken' : 'Take a selfie'}</strong>
              <small>{selfieErr ?? (selfie ? 'Saved with this ' + action + '.' : 'Your face should be clear and in good light.')}</small>
            </span>
          </div>
          <Button variant={selfie ? 'secondary' : 'primary'} block icon={selfie ? <RotateCcw aria-hidden /> : <Camera aria-hidden />} onClick={() => input.current?.click()}>
            {selfie ? 'Retake selfie' : 'Open camera'}
          </Button>

          <div className={s.proofRow} aria-live="polite">
            <span className={s.proofStep}>2</span>
            <span className={`${s.locIcon} ${loc.state === 'finding' ? s.locPulse : loc.state === 'found' ? s.locOk : s.locOff}`}>{loc.state === 'none' ? <MapPinOff aria-hidden /> : <MapPin aria-hidden />}</span>
            <span className={s.proofText}>
              {loc.state === 'finding' ? (
                <>
                  <strong>Capturing your location…</strong>
                  <small>Saved with this {action}.</small>
                </>
              ) : loc.state === 'found' ? (
                <>
                  <strong>Location captured</strong>
                  <small className="didi-num">
                    {loc.lat.toFixed(4)}° N, {loc.lng.toFixed(4)}° E
                  </small>
                </>
              ) : (
                <>
                  <strong>No location</strong>
                  <small>{loc.reason}</small>
                </>
              )}
            </span>
          </div>
          {operator && loc.state === 'found' && <PinMap label="Your location" />}
          {operator && <p className={s.sheetHint}>You must be at your assigned site to mark attendance.</p>}
          {loc.state === 'none' && (
            <div className={s.proofActions}>
              <Button variant="secondary" block icon={<RefreshCw aria-hidden />} onClick={retry}>
                Try again
              </Button>
            </div>
          )}
          {fm && (
            <>
              <input ref={fuelInput} type="file" accept="image/*" capture="environment" hidden onChange={onFuel} />
              <div className={s.proofRow}>
                <span className={s.proofStep}>3</span>
                {fuel ? (
                  <img className={s.selfie} src={fuel} alt="Fuel meter photo" />
                ) : (
                  <span className={`${s.selfie} ${s.selfieEmpty}`} aria-hidden>
                    <Gauge />
                  </span>
                )}
                <span className={s.proofText}>
                  <strong>{fuel ? 'Fuel meter photo added' : 'Fuel meter photo'}</strong>
                  <small>{fuel ? 'Saved with this check-in.' : 'The fuel meter should be clear and readable.'}</small>
                </span>
              </div>
              <Button variant={fuel ? 'secondary' : 'primary'} block icon={fuel ? <RotateCcw aria-hidden /> : <Camera aria-hidden />} onClick={() => fuelInput.current?.click()}>
                {fuel ? 'Retake photo' : 'Take photo'}
              </Button>
              <TextField label="KM reading" required inputMode="numeric" placeholder="Enter KM reading" value={km} onChange={(e) => setKm(e.target.value.replace(/\D/g, '').slice(0, 7))} />
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}
