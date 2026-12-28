import type { ReactNode } from 'react';
import { Phone } from 'lucide-react';
import { formatDateTime, initials } from '@/lib/format';
import { WhatsAppIcon } from '@/components/home/WhatsApp';
import { StatusTag } from '../../ui/Blocks';
import { COMPLAINT_LABEL, COMPLAINT_TONE, omById, type Complaint } from '../../data/complaints';
import s from './Complaints.module.css';

/** The O&M person on a complaint, with WhatsApp and call. */
function OmRow({ id }: { id: string }) {
  const o = omById(id);
  if (!o) return null;
  return (
    <div className={s.om}>
      <small>O&amp;M</small>
      <span className={s.avatar} aria-hidden>
        {initials(o.name)}
      </span>
      <strong>{o.name}</strong>
      <a href={`https://wa.me/91${o.phone}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${o.name}`} className={s.wa}>
        <WhatsAppIcon />
      </a>
      <a href={`tel:${o.phone}`} aria-label={`Call ${o.name}`}>
        <Phone aria-hidden />
      </a>
    </div>
  );
}

/** Ticket number, issue type, status, who is handling it and when it was raised. */
export function ComplaintCard({ c, title, children }: { c: Complaint; title: ReactNode; children?: ReactNode }) {
  return (
    <div className={s.card}>
      <div className={s.top}>
        <span>
          {title}
          <small>{c.type}</small>
        </span>
        <StatusTag tone={COMPLAINT_TONE[c.status]}>{COMPLAINT_LABEL[c.status]}</StatusTag>
      </div>
      {children}
      {c.omId && <OmRow id={c.omId} />}
      <p className={s.when}>{formatDateTime(c.at)}</p>
    </div>
  );
}
