import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { TextField } from '@/d3/ui/Field';
import fs from '@/d3/ui/Field.module.css';
import { PinMap } from '../screens/events/PinMap';
import s from '../screens/events/Events.module.css';
import { Button } from './Button';

export type Place = { location: string; pin?: { lat: number; lng: number } };

/** Adds the phone's location. When the phone can't share it, the place can be typed instead. */
export function LocationField({ value, onChange, required }: { value: Place; onChange: (p: Place) => void; required?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const locate = () => {
    if (!navigator.geolocation) return setProblem('This device can’t share its location.');
    setProblem('');
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pin = { lat: p.coords.latitude, lng: p.coords.longitude };
        setBusy(false);
        onChange({ pin, location: `${pin.lat.toFixed(4)}° N, ${pin.lng.toFixed(4)}° E` });
      },
      (e) => (setBusy(false), setProblem(e.code === 1 ? 'Location permission is off.' : 'Location isn’t available right now.')),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    );
  };
  return (
    <div>
      <p className={s.label}>
        Location
        {required && (
          <span className={fs.req} aria-hidden>
            {' '}*
          </span>
        )}
      </p>
      {value.pin ? (
        <>
          <PinMap label={`Location, ${value.location}`} />
          <div className={s.place}>
            <span className="didi-num">{value.location}</span>
            <button type="button" onClick={() => onChange({ location: '' })}>
              Remove
            </button>
          </div>
        </>
      ) : (
        <>
          <Button size="lg" block variant="secondary" icon={<MapPin aria-hidden />} onClick={locate} loading={busy}>
            Add location
          </Button>
          {problem && (
            <>
              <p className={s.locError} role="alert">
                {problem} Type the place instead, or try again.
              </p>
              <div className={s.typed}>
                <TextField label="Village or landmark" placeholder="Enter village or landmark" maxLength={120} value={value.location} onChange={(e) => onChange({ location: e.target.value })} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
