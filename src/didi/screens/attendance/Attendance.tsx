import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, LogIn, LogOut, MapPin } from 'lucide-react';
import { Sheet } from '@/d3/ui/Sheet';
import { formatDate, formatTime } from '@/lib/format';
import { SWAP } from '@/d3/motion/tokens';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { ErrorState, Skel, StatusTag } from '../../ui/Blocks';
import { Facts, Section, useLoad } from '../../ui/Kit';
import { useAccount, useMyAttendance, useToday } from '../../store';
import { fmAttendance, operatorAttendance, hoursLabel, sampleAttendance, workedMinutes, type AttendanceDay } from '../../data/attendance';
import { isoDay } from '../../data/dates';
import { CheckSheet } from './CheckSheet';
import s from './Attendance.module.css';

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** Everything filled in for a day: work type, mandal, location and photos, and the Farm Manager's KM reading. */
function DayRecord({ d }: { d: AttendanceDay }) {
  const fm = useAccount() === 'farm-manager';
  const p = d.inProof;
  const photos = [
    p && { src: p.selfie, label: 'Check-in selfie' },
    p?.fuelPhoto && { src: p.fuelPhoto, label: 'Fuel meter' },
    d.outProof && { src: d.outProof.selfie, label: 'Check-out selfie' },
  ].filter((x): x is { src: string; label: string } => !!x);
  return (
    <div className={s.record}>
      <Facts
        items={[
          { label: 'Work type', value: d.workType ?? d.place },
          ...(d.mandal ? [{ label: 'Mandal', value: d.mandal }] : []),
          ...(d.km !== undefined ? [{ label: 'KM reading', value: `${d.km.toLocaleString('en-IN')} km` }] : []),
          ...(p ? [{ label: 'Location', value: <span className="didi-num">{p.lat.toFixed(4)}° N, {p.lng.toFixed(4)}° E</span> }] : []),
          ...(photos.length ? [] : [{ label: 'Selfie', value: 'Added' }, ...(fm ? [{ label: 'Fuel meter photo', value: 'Added' }] : [])]),
        ]}
      />
      {photos.length > 0 && (
        <ul className={s.recordPhotos}>
          {photos.map((x) => (
            <li key={x.label}>
              <img src={x.src} alt={x.label} />
              <small>{x.label}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Attendance() {
  const account = useAccount();
  // The Farm Manager and Farm Operator choose a work type, and Attendance is one of their tabs.
  const staff = account !== 'kisani-didi';
  const now = useClock();
  const today = useToday();
  const local = useMyAttendance();
  const load = useLoad('attendance');
  const [sheet, setSheet] = useState<'in' | 'out' | null>(null);
  const [viewDay, setViewDay] = useState<AttendanceDay | null>(null);

  const records = useMemo(() => {
    const map = new Map<string, AttendanceDay>();
    (account === 'farm-manager' ? fmAttendance() : account === 'farm-operator' ? operatorAttendance() : sampleAttendance()).forEach((d) => map.set(d.date, d));
    local.forEach((d) => map.set(d.date, d));
    return map;
  }, [local, account]);

  const todayIso = isoDay(now);
  const recent = [...records.values()].filter((r) => r.date !== todayIso).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);

  const state = !today?.in ? 'none' : today.out ? 'done' : 'working';

  return (
    <Screen title="Attendance" backTo="/home" tabRoot={staff} back={!staff}>
      <PageTitle kicker={formatDate(now, 'weekday')} title="Attendance" deck={account === 'farm-operator' ? 'Check in with your work type, a selfie and your location when you start, and check out when you finish.' : staff ? 'Check in with your work type, a selfie, your location, a fuel meter photo and the KM reading when you start, and check out when you finish.' : 'Check in with a selfie and your location when you start field work, and check out when you finish.'} />
      <div className={s.page}>
        <motion.div className={`${s.today} ${s[`today_${state}`]}`} layout>
          <div className={s.todayTop}>
            <span className={s.kicker}>Today</span>
            <StatusTag tone={state === 'none' ? 'warning' : 'success'}>{state === 'none' ? 'Not checked in' : state === 'working' ? 'Checked in' : 'Present'}</StatusTag>
          </div>
          <p className={s.clock}>{formatTime(now)}</p>
          <div className={s.times}>
            <span>
              <small>Check in</small>
              <strong>{today?.in ? formatTime(today.in) : '--:--'}</strong>
            </span>
            <span>
              <small>Check out</small>
              <strong>{today?.out ? formatTime(today.out) : '--:--'}</strong>
            </span>
            <span>
              <small>Worked</small>
              <strong>{today?.in ? hoursLabel(workedMinutes(today, now)) : '—'}</strong>
            </span>
          </div>
          {staff && today?.in ? (
            <DayRecord d={today} />
          ) : (
            <>
              {today?.place && (
                <p className={s.place}>
                  <MapPin aria-hidden /> {today.place}
                  {today.inProof && (
                    <span className="didi-num">
                      · {today.inProof.lat.toFixed(4)}° N, {today.inProof.lng.toFixed(4)}° E
                    </span>
                  )}
                </p>
              )}
              {(today?.inProof || today?.outProof) && (
                <div className={s.selfies}>
                  {today.inProof && <img src={today.inProof.selfie} alt="Check-in selfie" />}
                  {today.outProof && <img src={today.outProof.selfie} alt="Check-out selfie" />}
                  <small>{today.outProof ? 'Check-in and check-out selfies' : 'Check-in selfie'}</small>
                </div>
              )}
            </>
          )}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={state} {...SWAP}>
              {state === 'none' && (
                <Button size="lg" block icon={<LogIn aria-hidden />} onClick={() => setSheet('in')}>
                  Check in
                </Button>
              )}
              {state === 'working' && (
                <Button size="lg" block variant="secondary" icon={<LogOut aria-hidden />} onClick={() => setSheet('out')}>
                  Check out
                </Button>
              )}
              {state === 'done' && <p className={s.doneLine}>Your day is recorded. See you tomorrow.</p>}
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {load.status === 'loading' ? (
          <div className={s.gutter}>
            <Skel h={140} r="var(--r-xl)" />
          </div>
        ) : load.status === 'error' ? (
          <ErrorState error={load.error} onRetry={load.retry} />
        ) : (
          <>
            <Section title="Last two days" id="hist">
              <ul className={s.history}>
                {recent.map((r) => (
                  <li key={r.date} className={staff && r.in ? s.hOpen : undefined}>
                    <span className={s.hDate}>
                      <strong>{new Date(`${r.date}T00:00`).getDate()}</strong>
                      <small>{new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(new Date(`${r.date}T00:00`))}</small>
                    </span>
                    <span className={s.hText}>
                      {r.in ? (
                        <>
                          <strong>
                            {formatTime(r.in)} – {r.out ? formatTime(r.out) : '—'}
                          </strong>
                          <small>
                            {hoursLabel(workedMinutes(r))} · {r.place}
                          </small>
                        </>
                      ) : (
                        <strong>No check-in</strong>
                      )}
                    </span>
                    <StatusTag tone={r.in ? 'success' : 'danger'}>{r.in ? 'Present' : 'Absent'}</StatusTag>
                    {staff && r.in && (
                      <button type="button" className={s.viewDay} onClick={() => setViewDay(r)} aria-label={`View ${formatDate(`${r.date}T00:00`, 'medium')}`}>
                        <ChevronRight aria-hidden />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          </>
        )}
      </div>
      <Sheet open={!!viewDay} onClose={() => setViewDay(null)} kicker="Attendance" title={viewDay ? formatDate(`${viewDay.date}T00:00`, 'medium') : ''}>
        {viewDay && (
          <div className={s.dayView}>
            <div className={s.times}>
              <span>
                <small>Check in</small>
                <strong>{formatTime(viewDay.in!)}</strong>
              </span>
              <span>
                <small>Check out</small>
                <strong>{viewDay.out ? formatTime(viewDay.out) : '--:--'}</strong>
              </span>
              <span>
                <small>Worked</small>
                <strong>{hoursLabel(workedMinutes(viewDay))}</strong>
              </span>
            </div>
            <DayRecord d={viewDay} />
          </div>
        )}
      </Sheet>
      <CheckSheet kind={sheet ?? 'in'} open={!!sheet} onClose={() => setSheet(null)} />
    </Screen>
  );
}
