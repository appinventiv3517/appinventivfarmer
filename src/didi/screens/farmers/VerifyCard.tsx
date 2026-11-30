import { useState } from 'react';
import { BadgeCheck, Phone, ShieldAlert, UserRound } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { TextArea } from '@/d3/ui/Field';
import { Sheet } from '@/d3/ui/Sheet';
import { useToast } from '@/d3/ui/Toast';
import { Button } from '../../ui/Button';
import { Note } from '../../ui/Blocks';
import { didi, useFarmerVerification } from '../../store';
import { VERIFY_METHODS, type Farmer, type VerifyMethod } from '../../data/farmers';
import s from './Farmers.module.css';

/** "Verify farmer" sheet: choose how the farmer was verified, add remarks, submit. */
export function VerifySheet({ f, open, onClose }: { f: Farmer; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [method, setMethod] = useState<VerifyMethod | null>(null);
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const close = () => (onClose(), setMethod(null), setRemarks(''));
  const submit = async () => {
    if (!method) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    didi.verifyFarmer(f.id, method, remarks.trim());
    setBusy(false);
    close();
    toast({ message: `${f.name.split(' ')[0]} is verified`, tone: 'success' });
  };
  return (
    <Sheet
      open={open}
      onClose={close}
      kicker={f.name}
      title="Verify farmer"
      footer={
        <div className={s.verifyFoot}>
          <Button size="lg" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button size="lg" block onClick={submit} disabled={!method} loading={busy}>
            Submit
          </Button>
        </div>
      }
    >
      <div className={s.verifyBody}>
        <div>
          <p className={s.methodLabel}>
            Verification method<span aria-hidden> *</span>
          </p>
          <div className={s.methods} role="radiogroup" aria-label="Verification method" aria-required="true">
            {VERIFY_METHODS.map((m) => {
              const on = method === m;
              return (
                <button key={m} type="button" role="radio" aria-checked={on} className={`${s.method} ${on ? s.methodOn : ''}`} onClick={() => setMethod(m)}>
                  <span className={s.methodIcon} aria-hidden>
                    {m.startsWith('Physical') ? <UserRound /> : <Phone />}
                  </span>
                  <strong>{m}</strong>
                  <span className={s.methodDot} aria-hidden />
                </button>
              );
            })}
          </div>
        </div>
        <TextArea label="Remarks" optional placeholder="Enter remarks" value={remarks} maxLength={500} onChange={(e) => setRemarks(e.target.value)} />
      </div>
    </Sheet>
  );
}

/** The farmer's verification state on Farmer details, with Verify now when unverified. */
export function VerifyCard({ f }: { f: Farmer }) {
  const v = useFarmerVerification(f)!;
  const [open, setOpen] = useState(false);
  if (v.status === 'verified')
    return (
      <Note tone="success" icon={<BadgeCheck aria-hidden />} title="Verified farmer">
        {v.method}
        {v.verifiedOn ? ` · ${formatDate(v.verifiedOn, 'medium')}` : ''}
        {v.verifiedBy ? ` · by ${v.verifiedBy}` : ''}
        {v.remarks && <span className={s.verifyRemark}>“{v.remarks}”</span>}
      </Note>
    );
  return (
    <>
      <Note tone="warning" icon={<ShieldAlert aria-hidden />} title="The farmer is unverified" action={<Button size="sm" onClick={() => setOpen(true)}>Verify now</Button>}>
        Verify {f.name.split(' ')[0]} in person or by phone.
      </Note>
      <VerifySheet f={f} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
