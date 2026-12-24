import { Link } from 'react-router-dom';
import { ChevronRight, MessageCircle, Phone } from 'lucide-react';
import { formatPhone, initials } from '@/lib/format';
import type { ManagedDidi } from '../../data/fm';
import { to } from '../../paths';
import f from '../home/FmHome.module.css';

/** One Kisani Didi in the Farm Manager's lists: opens her details, with WhatsApp beside it. */
export function DidiRow({ d }: { d: ManagedDidi }) {
  return (
    <li className={f.didi}>
      <Link to={to(`/didis/${d.id}`)} className={f.didiMain}>
        <span className={f.didiAvatar}>{initials(d.name)}</span>
        <span className={f.didiText}>
          <strong>{d.name}</strong>
          <small>
            <span className="didi-num">{d.id}</span> · {d.village}
          </small>
          <small className="didi-num">
            <Phone aria-hidden /> {formatPhone(d.phone)}
          </small>
        </span>
        <ChevronRight aria-hidden className={f.didiChev} />
      </Link>
      <a className={f.wa} href={`https://wa.me/91${d.phone}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${d.name}`}>
        <MessageCircle aria-hidden />
      </a>
    </li>
  );
}
