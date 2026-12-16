import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LogIn, LogOut, MapPin } from 'lucide-react';
import { formatDate, formatTime } from '@/lib/format';
import { SWAP } from '@/d3/motion/tokens';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { ErrorState, Skel, StatusTag } from '../../ui/Blocks';
import { Section, useLoad } from '../../ui/Kit';
import { useAccount, useDidi, useToday } from '../../store';
import { hoursLabel, sampleAttendance, workedMinutes, type AttendanceDay } from '../../data/attendance';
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

export default function Attendance() {
  const fm = useAccount() === 'farm-manager';
  const now = useClock();
  const today = useToday();
  const local = useDidi((st) => st.attendance);
  const load = useLoad('attendance');
  const [sheet, setSheet] = useState<'in' | 'out' | null>(null);

  const records = useMemo(() => {
    const map = new Map<string, AttendanceDay>();
    sampleAttendance().forEach((d) => map.set(d.date, d));
    local.forEach((d) => map.set(d.date, d));
    return map;
  }, [local]);

  const todayIso = isoDay(now);
  const recent = [...records.values()].filter((r) => r.date !== todayIso).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);

  const state = !today?.in ? 'none' : today.out ? 'done' : 'working';

  return (
    <Screen title="Attendance" backTo="/home" tabRoot={fm} back={!fm}>
      <PageTitle kicker={formatDate(now, 'weekday')} title="Attendance" deck={fm ? 'Check in with your work site, a selfie, your location, a fuel meter photo and the KM reading when you start, and check out when you finish.' : 'Check in with a selfie and your location when you start field work, and check out when you finish.'} />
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
                  <li key={r.date}>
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
                  </li>
                ))}
              </ul>
            </Section>
          </>
        )}
      </div>
      <CheckSheet kind={sheet ?? 'in'} open={!!sheet} onClose={() => setSheet(null)} />
    </Screen>
  );
}
