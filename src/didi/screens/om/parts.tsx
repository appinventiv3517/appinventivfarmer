import { Link } from 'react-router-dom';
import { CalendarClock, CalendarDays, ChevronRight, MapPin, UserRound } from 'lucide-react';
import { formatDate, formatDateTime } from '@/lib/format';
import { StatusTag } from '../../ui/Blocks';
import { Button } from '../../ui/Button';
import { dueLabel } from '../tasks/TaskCard';
import { TICKET_LABEL, TICKET_TONE, assignedAt, ticketDue, ticketStatus, type Ticket } from '../../data/complaints';
import { dayDiff } from '../../data/dates';
import { to } from '../../paths';
import o from '../operator/Operator.module.css';
import s from './Om.module.css';

export function TicketTag({ t }: { t: Ticket }) {
  const st = ticketStatus(t);
  return <StatusTag tone={TICKET_TONE[st]}>{TICKET_LABEL[st]}</StatusTag>;
}

/** The card over the Home photo: the open ticket that is due first. */
export function NextTicket({ t }: { t?: Ticket }) {
  if (!t)
    return (
      <div className={s.next}>
        <span className={s.kicker}>Next ticket</span>
        <strong>No open tickets</strong>
        <small>New tickets assigned to you appear here.</small>
      </div>
    );
  return (
    <div className={s.next}>
      <span className={s.nextTop}>
        <span className={s.kicker}>Next ticket</span>
        <TicketTag t={t} />
      </span>
      <strong>{t.type}</strong>
      <span className={s.nextFacts}>
        <small className={dayDiff(ticketDue(t)) < 0 ? s.late : undefined}>
          <CalendarClock aria-hidden /> {dueLabel(ticketDue(t))}
        </small>
        {t.location && (
          <small>
            <MapPin aria-hidden /> {t.location}
          </small>
        )}
      </span>
      <Button block to={`/tickets/${t.id}`}>
        Open ticket
      </Button>
    </div>
  );
}

/** A ticket on Home: the issue, when it is due and where. */
export function TicketRow({ t }: { t: Ticket }) {
  return (
    <Link to={to(`/tickets/${t.id}`)} className={o.row}>
      <span>
        <strong>{t.type}</strong>
        <small>Due {formatDate(ticketDue(t), 'medium')}</small>
        {t.location && (
          <small>
            <MapPin aria-hidden /> {t.location}
          </small>
        )}
      </span>
      <TicketTag t={t} />
      <ChevronRight aria-hidden className={o.chev} />
    </Link>
  );
}

/** A ticket in My Tickets. A resolved one also shows what was done. */
export function TicketCard({ t }: { t: Ticket }) {
  return (
    <Link to={to(`/tickets/${t.id}`)} className={o.card}>
      <span className={o.cardHead}>
        <span>
          <strong>{t.type}</strong>
          <small>Ticket ID: {t.id}</small>
        </span>
        <TicketTag t={t} />
      </span>
      <dl className={o.facts}>
        <div className={o.wide}>
          <dt>
            <CalendarDays aria-hidden /> Assigned date and time
          </dt>
          <dd>{formatDateTime(assignedAt(t))}</dd>
        </div>
        <div>
          <dt>
            <CalendarClock aria-hidden /> Due date
          </dt>
          <dd>{formatDate(ticketDue(t), 'medium')}</dd>
        </div>
        <div>
          <dt>
            <UserRound aria-hidden /> Raised by
          </dt>
          <dd>{t.raisedBy.name}</dd>
        </div>
        <div className={o.wide}>
          <dt>
            <MapPin aria-hidden /> Location
          </dt>
          <dd>{t.location ?? 'Not added'}</dd>
        </div>
      </dl>
      {t.resolution && <p className={s.done}>{t.resolution.notes}</p>}
    </Link>
  );
}
