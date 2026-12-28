import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { CalendarClock, CalendarDays, CircleCheckBig, Clock, FileText, MapPin, Navigation, TriangleAlert, Wrench } from 'lucide-react';
import { formatDate, formatDateTime } from '@/lib/format';
import { useToast } from '@/d3/ui/Toast';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, Note } from '../../ui/Blocks';
import { Section } from '../../ui/Kit';
import { didi, useTickets } from '../../store';
import { mapsUrl } from '../../data/lands';
import { assignedAt, ticketDue, ticketStatus } from '../../data/complaints';
import type { Proof } from '../../data/tasks';
import { ContactRow } from '../complaints/ComplaintCard';
import c from '../complaints/Complaints.module.css';
import { ProofTile } from '../tasks/ProofPicker';
import p from '../tasks/Tasks.module.css';
import o from '../operator/Operator.module.css';
import { TicketTag } from './parts';
import s from './Om.module.css';

function Files({ label, files }: { label: string; files: Proof[] }) {
  if (!files.length) return null;
  return (
    <div>
      <p className={s.filesLabel}>{label}</p>
      <ul className={p.proofGrid}>
        {files.map((f) => (
          <li key={f.id}>
            <ProofTile proof={f} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ticket details (O&M): who raised it, the complaint, and how it was resolved. Start working, then mark as resolved. */
export default function TicketDetail() {
  const { id = '' } = useParams();
  const t = useTickets().find((x) => x.id === id);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!t)
    return (
      <Screen title="Ticket details" backTo="/tickets">
        <EmptyState animation="search" title="Ticket not found" body={`Ticket ${id} isn’t assigned to you.`} action={<Button to="/tickets">See my tickets</Button>} />
      </Screen>
    );
  const st = ticketStatus(t);
  const start = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 600));
    didi.startTicket(t.id);
    setBusy(false);
    toast({ message: 'Work started successfully', tone: 'success' });
  };
  return (
    <Screen
      title="Ticket details"
      backTo="/tickets"
      footer={
        st === 'pending' ? (
          <Button size="lg" block icon={<Wrench aria-hidden />} onClick={start} loading={busy}>
            Start working
          </Button>
        ) : st === 'in_progress' ? (
          <Button size="lg" block icon={<CircleCheckBig aria-hidden />} to={`/tickets/${t.id}/resolve`}>
            Mark as resolved
          </Button>
        ) : undefined
      }
    >
      <div className={o.detail}>
        <div className={c.card}>
          <div className={c.top}>
            <span>
              <h2>{t.id}</h2>
            </span>
            <TicketTag t={t} />
          </div>
          <ContactRow label="Raised by" name={t.raisedBy.name} phone={t.raisedBy.phone} showPhone />
        </div>
        {st !== 'resolved' && (
          <Note tone="info" icon={<Clock aria-hidden />}>
            You are required to resolve this ticket within 24 hours of assignment.
          </Note>
        )}
        <Section title="Complaint details" id="cd">
          <div className={o.panel}>
            <dl className={o.facts}>
              <div className={o.wide}>
                <dt>
                  <TriangleAlert aria-hidden /> Issue type
                </dt>
                <dd>{t.type}</dd>
              </div>
              <div className={o.wide}>
                <dt>
                  <CalendarDays aria-hidden /> Date and time
                </dt>
                <dd>{formatDateTime(assignedAt(t))}</dd>
              </div>
              <div className={o.wide}>
                <dt>
                  <CalendarClock aria-hidden /> Due date
                </dt>
                <dd>{formatDate(ticketDue(t), 'medium')}</dd>
              </div>
              <div className={o.wide}>
                <dt>
                  <FileText aria-hidden /> Description
                </dt>
                <dd>{t.description || 'Not added'}</dd>
              </div>
              <div className={o.wide}>
                <dt>
                  <MapPin aria-hidden /> Location
                </dt>
                <dd>{t.location ?? 'Not added'}</dd>
              </div>
            </dl>
            {t.location && (
              <Button block variant="secondary" icon={<Navigation aria-hidden />} onClick={() => window.open(mapsUrl(t.pin ?? t.location!), '_blank', 'noopener')}>
                Open in maps
              </Button>
            )}
            <Files label="Attachments" files={t.files} />
          </div>
        </Section>
        {t.resolution && (
          <Section title="Resolution details" id="rd">
            <div className={o.panel}>
              <dl className={o.facts}>
                <div className={o.wide}>
                  <dt>
                    <CalendarDays aria-hidden /> Date and time
                  </dt>
                  <dd>{formatDateTime(t.resolution.at)}</dd>
                </div>
                <div className={o.wide}>
                  <dt>
                    <FileText aria-hidden /> Notes
                  </dt>
                  <dd>{t.resolution.notes}</dd>
                </div>
              </dl>
              <Files label="Photos & videos" files={t.resolution.files} />
            </div>
          </Section>
        )}
      </div>
    </Screen>
  );
}
