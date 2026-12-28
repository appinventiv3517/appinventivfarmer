import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Info } from 'lucide-react';
import { TextArea } from '@/d3/ui/Field';
import { useToast } from '@/d3/ui/Toast';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { Note } from '../../ui/Blocks';
import { didi, useTickets } from '../../store';
import { ticketStatus } from '../../data/complaints';
import type { Proof } from '../../data/tasks';
import { useReturn } from '../../nav';
import { to } from '../../paths';
import { ProofPicker } from '../tasks/ProofPicker';
import p from '../tasks/Tasks.module.css';
import c from '../complaints/Complaints.module.css';

/** Resolution details: what was done, with photos or videos. Submitting resolves the ticket. */
export default function ResolveTicket() {
  const { id = '' } = useParams();
  const t = useTickets().find((x) => x.id === id);
  const goBack = useReturn();
  const toast = useToast();
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<Proof[]>([]);
  const [busy, setBusy] = useState(false);
  // While submitting, the ticket is already resolved just before this page closes.
  if (!t || (ticketStatus(t) !== 'in_progress' && !busy)) return <Navigate to={to(t ? `/tickets/${id}` : '/tickets')} replace />;
  const submit = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    didi.resolveTicket(t.id, { notes: notes.trim(), files });
    toast({ message: `Ticket ${t.id} resolved`, tone: 'success', carry: true });
    goBack(`/tickets/${t.id}`);
  };
  return (
    <Screen
      title="Resolution details"
      backTo={`/tickets/${t.id}`}
      footer={
        <Button size="lg" block onClick={submit} disabled={!notes.trim()} loading={busy}>
          Submit
        </Button>
      }
    >
      <PageTitle kicker={`ID ${t.id}`} title="Resolution details" />
      <div className={c.form}>
        <TextArea label="Resolution notes" required placeholder="Describe the resolution" maxLength={500} rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} />
        <section aria-labelledby="ru-h">
          <h3 className={p.fieldLabel} id="ru-h">
            Upload photos &amp; videos (max 5)
          </h3>
          <p className={p.fieldHint}>JPG, PNG or MP4, up to 30 MB each.</p>
          <ProofPicker value={files} onChange={setFiles} />
        </section>
        <Note tone="info" icon={<Info aria-hidden />} title="Note">
          Once you submit this form, the ticket status will change to Resolved and the admin will be notified. Please make sure all information is accurate before submitting.
        </Note>
      </div>
    </Screen>
  );
}
