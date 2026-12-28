import { Link } from 'react-router-dom';
import { CircleCheckBig, Hourglass, Ticket as TicketIcon, Timer } from 'lucide-react';
import { Screen } from '../../layout/Screen';
import { EmptyState, SectionHead } from '../../ui/Blocks';
import { useDidi, useNotifications, useProfile, useTickets } from '../../store';
import { ticketDue, ticketStatus, type TicketStatus } from '../../data/complaints';
import { to } from '../../paths';
import { NextTicket, TicketRow } from '../om/parts';
import { Hero } from './Home';
import s from './Home.module.css';
import o from '../operator/Operator.module.css';
import m from '../om/Om.module.css';

/** O&M Home: the next ticket to work on, how many tickets are in each state, and the latest ones. */
export default function OmHome() {
  const me = useProfile();
  const unread = useNotifications().unread.length;
  const all = useTickets();
  const tickets = useDidi((st) => st.demo.empty) ? [] : all;
  const count = (st: TicketStatus) => tickets.filter((t) => ticketStatus(t) === st).length;
  // The open ticket that is due first.
  const next = tickets.filter((t) => ticketStatus(t) !== 'resolved').sort((a, b) => ticketDue(a).localeCompare(ticketDue(b)))[0];
  const stats = [
    { label: 'All tickets', n: tickets.length, icon: <TicketIcon aria-hidden />, tone: m.statAll, path: '/tickets' },
    { label: 'Pending', n: count('pending'), icon: <Hourglass aria-hidden />, tone: o.statPending, path: '/tickets' },
    { label: 'In progress', n: count('in_progress'), icon: <Timer aria-hidden />, tone: m.statProgress, path: '/tickets' },
    { label: 'Resolved', n: count('resolved'), icon: <CircleCheckBig aria-hidden />, tone: o.statDone, path: '/tickets?tab=resolved' },
  ];
  return (
    <Screen title="Home" variant="bare" tabRoot lightTop heroHeight={380}>
      <div className={s.home}>
        <Hero name={me.name} unread={unread} sub={me.cluster} />
        <div className={s.overlap}>
          <NextTicket t={next} />
        </div>
        <section className={`${s.section} ${s.tight}`} aria-labelledby="to-h">
          <SectionHead id="to-h" title="Tickets overview" />
          <div className={o.overview}>
            {stats.map((x) => (
              <Link key={x.label} to={to(x.path)} className={`${o.stat} ${x.tone}`}>
                {x.icon}
                <strong className="didi-num">{x.n}</strong>
                <span>{x.label}</span>
              </Link>
            ))}
          </div>
        </section>
        <section className={`${s.section} ${s.tight}`} aria-labelledby="at-h">
          <SectionHead id="at-h" title="All tickets" meta={`${tickets.length} ${tickets.length === 1 ? 'ticket' : 'tickets'}`} to="/tickets" action="See all" />
          {tickets.length ? (
            <ul className={o.rows}>
              {tickets.slice(0, 4).map((t) => (
                <li key={t.id}>
                  <TicketRow t={t} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState animation="records" title="No tickets yet" body="Tickets assigned to you appear here." compact />
          )}
        </section>
      </div>
    </Screen>
  );
}
