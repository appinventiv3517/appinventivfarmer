import type { ReactNode } from 'react';
import { Phone } from 'lucide-react';
import { formatDateTime, formatPhone, initials } from '@/lib/format';
import { WhatsAppIcon } from '@/components/home/WhatsApp';
import { StatusTag } from '../../ui/Blocks';
import { COMPLAINT_LABEL, COMPLAINT_TONE, omById, type Complaint } from '../../data/complaints';
import s from './Complaints.module.css';

/** Someone on a complaint, with WhatsApp and call. */
export function ContactRow({ label, name, phone, showPhone }: { label: string; name: string; phone: string; showPhone?: boolean }) {
  return (
    <div className={s.om}>
      <small>{label}</small>
      <span className={s.avatar} aria-hidden>
        {initials(name)}
      </span>
      <strong>
        {name}
        {showPhone && <span className="didi-num">{formatPhone(phone)}</span>}
      </strong>
      <a href={`https://wa.me/91${phone}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${name}`} className={s.wa}>
        <WhatsAppIcon />
      </a>
      <a href={`tel:${phone}`} aria-label={`Call ${name}`}>
        <Phone aria-hidden />
      </a>
    </div>
  );
}

/** Ticket number, issue type, status, who is handling it and when it was raised. */
export function ComplaintCard({ c, title, children }: { c: Complaint; title: ReactNode; children?: ReactNode }) {
  const om = omById(c.omId);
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
      {om && <ContactRow label="O&M" name={om.name} phone={om.phone} />}
      <p className={s.when}>{formatDateTime(c.at)}</p>
    </div>
  );
}
