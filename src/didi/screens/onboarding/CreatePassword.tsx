import { useCallback, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { UserCheck } from 'lucide-react';
import { hashPassword } from '@/lib/password';
import { validateConfirmPassword, validatePassword } from '@/lib/validation';
import { PasswordField } from '@/d3/screens/onboarding/fields';
import { Done } from '@/d3/screens/onboarding/Done';
import { useToast } from '@/d3/ui/Toast';
import { Button } from '../../ui/Button';
import { didi } from '../../store';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { AuthShell } from './AuthShell';
import { endSignUp, readSignUp } from './flow';

const RULE = 'Password must be 8–20 characters with at least 1 letter and 1 number.';

/** Sign up, step 4: password and confirmation; then the account exists. */
export default function CreatePassword() {
  const nav = useNav();
  const toast = useToast();
  const [flow] = useState(readSignUp);
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ pw?: string | null; confirm?: string | null }>({});
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState(false);
  const next = useCallback(() => nav('/setup/1', { replace: true }), [nav]);
  if (joined) return <Done icon={<UserCheck />} title="Thanks for joining us!" text="Your account is ready. Complete your profile to get started." action="Complete profile" onContinue={next} />;
  if (!flow?.verified || !flow.userId) return <Navigate to={to('/signup')} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = { pw: validatePassword(pw), confirm: validateConfirmPassword(pw, confirm) };
    setErrors(err);
    if (err.pw) return;
    if (err.confirm) return confirm && toast({ message: 'Passwords do not match', tone: 'error' });
    setBusy(true);
    didi.createAccount({ userId: flow.userId!, phone: flow.phone, passwordHash: await hashPassword(flow.userId!, pw) });
    endSignUp();
    setBusy(false);
    setJoined(true);
  };

  return (
    <AuthShell title="Create password" text={<>Your User ID is <strong>{flow.userId}</strong>. Set a password to log in with it.</>} back="/signup/user-id" onSubmit={submit}>
      <PasswordField label="Password" placeholder="Create password" autoComplete="new-password" autoFocus value={pw} onChange={(v) => (setPw(v), errors.pw !== undefined && setErrors((x) => ({ ...x, pw: validatePassword(v) })))} error={errors.pw} hint={RULE} />
      <PasswordField label="Confirm password" placeholder="Re-enter password" autoComplete="new-password" value={confirm} onChange={(v) => (setConfirm(v), errors.confirm !== undefined && setErrors((x) => ({ ...x, confirm: validateConfirmPassword(pw, v) })))} error={errors.confirm} />
      <Button type="submit" size="lg" block loading={busy}>
        Continue
      </Button>
    </AuthShell>
  );
}
