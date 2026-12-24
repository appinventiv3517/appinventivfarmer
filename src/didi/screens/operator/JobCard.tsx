import { Link } from 'react-router-dom';
import { CalendarClock, CalendarDays, ChevronRight, Clock, MapPin, Tractor } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { StatusTag } from '../../ui/Blocks';
import { slotRange } from '../../data/bookings';
import { farmerById } from '../../data/farmers';
import { JOB_LABEL, JOB_TONE, jobStatus, type OperatorJob } from '../../data/operator';
import { to } from '../../paths';
import s from './Operator.module.css';

export const jobTitle = (j: OperatorJob) => `${j.crop} – Feedstock harvest`;
const placeOf = (j: OperatorJob) => `${j.landName}, ${farmerById(j.farmerId)?.village ?? ''}`;

/** A booking on Home: what, when it is due, and where. */
export function JobRow({ j }: { j: OperatorJob }) {
  const st = jobStatus(j);
  return (
    <Link to={to(`/bookings/${j.id}`)} className={s.row}>
      <span>
        <strong>{jobTitle(j)}</strong>
        <small>Due {formatDate(j.dueDate, 'medium')}</small>
        <small>
          <MapPin aria-hidden /> {placeOf(j)}
        </small>
      </span>
      <StatusTag tone={JOB_TONE[st]}>{JOB_LABEL[st]}</StatusTag>
      <ChevronRight aria-hidden className={s.chev} />
    </Link>
  );
}

/** A booking in the Bookings list. */
export function JobCard({ j }: { j: OperatorJob }) {
  const st = jobStatus(j);
  return (
    <Link to={to(`/bookings/${j.id}`)} className={s.card}>
      <span className={s.cardHead}>
        <span>
          <strong>{jobTitle(j)}</strong>
          <small>Booking #{j.id}</small>
        </span>
        <StatusTag tone={JOB_TONE[st]}>{JOB_LABEL[st]}</StatusTag>
      </span>
      <dl className={s.facts}>
        <div>
          <dt>
            <CalendarDays aria-hidden /> Booking date
          </dt>
          <dd>{formatDate(j.date, 'medium')}</dd>
        </div>
        <div>
          <dt>
            <Clock aria-hidden /> Time slot
          </dt>
          <dd>{slotRange(j)}</dd>
        </div>
        <div>
          <dt>
            <CalendarClock aria-hidden /> Due date
          </dt>
          <dd>{formatDate(j.dueDate, 'medium')}</dd>
        </div>
        <div>
          <dt>
            <MapPin aria-hidden /> Location
          </dt>
          <dd>{placeOf(j)}</dd>
        </div>
        <div className={s.wide}>
          <dt>
            <Tractor aria-hidden /> Process assigned
          </dt>
          <dd>{j.processes.join(', ')}</dd>
        </div>
      </dl>
    </Link>
  );
}
