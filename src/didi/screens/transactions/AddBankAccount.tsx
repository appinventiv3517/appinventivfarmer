import { useState } from 'react';
import { Building2, Hash, Landmark, MapPin, UserRound } from 'lucide-react';
import { TextField } from '@/d3/ui/Field';
import { Switch } from '@/d3/ui/Controls';
import { useToast } from '@/d3/ui/Toast';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { didi, useDidi } from '../../store';
import { validateBank, type BankDraft } from '../../data/bank';
import { useNav } from '../../nav';
import s from './Transactions.module.css';

const EMPTY: BankDraft = { number: '', holder: '', bank: '', branch: '', ifsc: '' };

/** Add a bank account for payouts. Save stays off until every field has a value. */
export default function AddBankAccount() {
  const accounts = useDidi((st) => st.bankAccounts);
  const holder = useDidi((st) => st.profile.name);
  const [d, setD] = useState<BankDraft>({ ...EMPTY, holder });
  const [err, setErr] = useState<Partial<Record<keyof BankDraft, string>>>({});
  const [primary, setPrimary] = useState(accounts.length === 0);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const nav = useNav();

  const field = (k: keyof BankDraft) => ({
    value: d[k],
    error: err[k] ?? null,
    onChange: (e: { target: { value: string } }) => {
      const v = k === 'number' ? e.target.value.replace(/\D/g, '') : k === 'ifsc' ? e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') : e.target.value;
      setD((x) => ({ ...x, [k]: v }));
      setErr((x) => ({ ...x, [k]: undefined }));
    },
  });
  const filled = Object.values(d).every((v) => v.trim());

  const save = async () => {
    const e = validateBank(d, accounts);
    setErr(e);
    if (Object.keys(e).length) return toast({ message: 'Check the highlighted fields.', tone: 'error' });
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    didi.addBankAccount(d, primary);
    setBusy(false);
    toast({ message: `Account ending in ${d.number.slice(-4)} added${primary || accounts.length === 0 ? ' as primary' : ''}`, tone: 'success' });
    nav('/transactions?tab=accounts', { replace: true });
  };

  return (
    <Screen
      title="Add bank account"
      backTo="/transactions?tab=accounts"
      footer={
        <Button size="lg" block onClick={save} disabled={!filled} loading={busy}>
          Save
        </Button>
      }
    >
      <PageTitle kicker="Payouts" title="Add bank account" deck="Enter the details exactly as they appear on the passbook or cheque." />
      <div className={s.form}>
        <TextField label="Bank account number" required inputMode="numeric" maxLength={18} prefix={<Hash aria-hidden className={s.fi} />} placeholder="Enter bank account number" autoComplete="off" {...field('number')} />
        <TextField label="Account holder name" required prefix={<UserRound aria-hidden className={s.fi} />} placeholder="Enter account holder name" maxLength={60} {...field('holder')} />
        <TextField label="Bank name" required prefix={<Landmark aria-hidden className={s.fi} />} placeholder="Enter bank name" maxLength={60} {...field('bank')} />
        <TextField label="Bank branch name" required prefix={<MapPin aria-hidden className={s.fi} />} placeholder="Enter bank branch name" maxLength={60} {...field('branch')} />
        <TextField label="IFSC code" required prefix={<Building2 aria-hidden className={s.fi} />} placeholder="Enter IFSC code" maxLength={11} autoCapitalize="characters" {...field('ifsc')} />
        {accounts.length > 0 && (
          <div className={s.primaryRow}>
            <span>
              <strong>Make this my primary account</strong>
              <small>Your primary account is shown first and marked Primary.</small>
            </span>
            <Switch checked={primary} onChange={setPrimary} label="Make this my primary account" />
          </div>
        )}
      </div>
    </Screen>
  );
}
