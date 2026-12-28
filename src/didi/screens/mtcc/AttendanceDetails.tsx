import { useParams } from 'react-router-dom';
import { Clock, Gauge, MapPin, UserRound } from 'lucide-react';
import { formatDate, formatTime } from '@/lib/format';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/Blocks';
import { DayTag, placeOf, useDays } from './parts';
import s from './Mtcc.module.css';

/** One day (MTCC): the selfie, place, time and KM reading of each check. */
export default function AttendanceDetails() {
  const { date = '' } = useParams();
  const d = useDays().find((x) => x.date === date);
  if (!d)
    return (
      <Screen title="Attendance details" backTo="/attendance/history">
        <EmptyState animation="search" title="No attendance on this day" action={<Button to="/attendance/history">See attendance history</Button>} />
      </Screen>
    );
  const checks = [
    { kind: 'in' as const, label: 'Check-in time', at: d.in, km: d.km, proof: d.inProof },
    { kind: 'out' as const, label: 'Check-out time', at: d.out, km: d.kmOut, proof: d.outProof },
  ].filter((x) => x.at);
  return (
    <Screen title="Attendance details" backTo="/attendance/history">
      <div className={s.details}>
        <div className={s.detailTop}>
          <h2>{formatDate(`${d.date}T00:00`, 'weekday')}</h2>
          <DayTag d={d} />
        </div>
        {d.workType && (
          <p className={s.detailWork}>
            Work type <strong>{d.workType}</strong>
          </p>
        )}
        {checks.map((x) => (
          <section key={x.kind} className={s.check} aria-label={x.label}>
            <div className={s.checkTop}>
              {x.proof ? (
                <img src={x.proof.selfie} alt={`Check-${x.kind} selfie`} />
              ) : (
                <span aria-hidden>
                  <UserRound />
                </span>
              )}
              <p>
                <MapPin aria-hidden /> <span className="didi-num">{placeOf(d, x.kind)}</span>
              </p>
            </div>
            <dl>
              <div>
                <dt>
                  <Clock aria-hidden /> {x.label}
                </dt>
                <dd>{formatTime(x.at!)}</dd>
              </div>
              {x.km !== undefined && (
                <div>
                  <dt>
                    <Gauge aria-hidden /> KM reading
                  </dt>
                  <dd className="didi-num">{x.km.toFixed(1)}</dd>
                </div>
              )}
            </dl>
            {x.proof?.fuelPhoto && (
              <figure>
                <img src={x.proof.fuelPhoto} alt="Fuel meter" />
                <figcaption>Fuel meter photo</figcaption>
              </figure>
            )}
          </section>
        ))}
        {!d.in && <p className={s.none}>No check-in on this day.</p>}
      </div>
    </Screen>
  );
}
