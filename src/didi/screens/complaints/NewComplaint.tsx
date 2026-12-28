import { useState } from 'react';
import { TextArea } from '@/d3/ui/Field';
import { useToast } from '@/d3/ui/Toast';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { LocationField } from '../../ui/LocationField';
import { PickField } from '../../ui/PickField';
import { didi } from '../../store';
import { EMPTY_COMPLAINT, ISSUE_TYPES, canRaise, complaintNeeds, omIn, type ComplaintDraft } from '../../data/complaints';
import { DEPUTATION_MANDALS } from '../../data/fm';
import { useReturn } from '../../nav';
import { ProofPicker } from '../tasks/ProofPicker';
import t from '../tasks/Tasks.module.css';
import s from './Complaints.module.css';

/** Raise a complaint. Machinery issues also ask for the mandal, the O&M person and the place. */
export default function NewComplaint() {
  const goBack = useReturn();
  const toast = useToast();
  const [d, setD] = useState<ComplaintDraft>(EMPTY_COMPLAINT);
  const [busy, setBusy] = useState(false);
  const put = (x: Partial<ComplaintDraft>) => setD((v) => ({ ...v, ...x }));
  const need = complaintNeeds(d.type);
  const people = omIn(d.mandal);
  const raise = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    const id = didi.raiseComplaint(d);
    toast({ message: `Complaint ${id} raised`, tone: 'success', carry: true });
    goBack('/complaints');
  };
  return (
    <Screen
      title="Raise a complaint"
      backTo="/complaints"
      footer={
        <Button size="lg" block onClick={raise} disabled={!canRaise(d)} loading={busy}>
          Raise complaint
        </Button>
      }
    >
      <PageTitle title="Raise a complaint" />
      <div className={s.form}>
        <PickField label="Issue type" required value={d.type} onChange={(type) => put({ type })} options={ISSUE_TYPES.map((x) => ({ value: x, label: x }))} placeholder="Select issue type" />
        <TextArea label="Description" required={need.description} placeholder="Enter description" maxLength={500} value={d.description} onChange={(e) => put({ description: e.target.value })} />
        {need.mandal && (
          <>
            <PickField label="Mandal" required searchable value={d.mandal} onChange={(mandal) => put({ mandal, omId: '' })} options={DEPUTATION_MANDALS.map((m) => ({ value: m, label: `${m} (Buldhana)` }))} placeholder="Select mandal" emptyText="No mandal found" />
            <div>
              <PickField label="O&M" value={d.omId} onChange={(omId) => put({ omId })} options={people.map((o) => ({ value: o.id, label: o.name }))} placeholder="Select O&M" disabled={!people.length} />
              {d.mandal && !people.length && (
                <p className={s.hint} role="status">
                  No O&amp;M available for selection. A suitable O&amp;M will be assigned by the Admin.
                </p>
              )}
            </div>
          </>
        )}
        <LocationField required={need.location} value={{ location: d.location, pin: d.pin }} onChange={(p) => put({ location: p.location, pin: p.pin })} />
        <section aria-labelledby="cu-h">
          <h3 className={t.fieldLabel} id="cu-h">
            Upload photos &amp; videos (max 5)
          </h3>
          <p className={t.fieldHint}>JPG, PNG or MP4, up to 30 MB each.</p>
          <ProofPicker value={d.files} onChange={(files) => put({ files })} />
        </section>
      </div>
    </Screen>
  );
}
