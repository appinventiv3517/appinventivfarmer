import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { validatePhone } from '@/lib/validation';
import { PhoneField } from '@/d3/screens/onboarding/fields';
import { useToast } from '@/d3/ui/Toast';
import s from '@/d3/screens/onboarding/Onboarding.module.css';
import { Button } from '../../ui/Button';
import { getDidi } from '../../store';
import { DIDI_DEMO } from '../../data/didi';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { AuthShell } from './AuthShell';
import { startSignUp } from './flow';

/** Sign up, step 1: mobile number, then an OTP. */
export default function SignUp() {
  const nav = useNav();
  const toast = useToast();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const digits = phone.replace(/\D/g, '');

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const err = validatePhone(digits);
    setError(err);
    if (err) return toast({ message: 'Invalid mobile number', tone: 'error' });
    if (digits === DIDI_DEMO.phone || getDidi().newAccount?.phone === digits) return setError('This number already has an account. Log in instead.');
    setBusy(true);
    await api.sendOtp(digits);
    setBusy(false);
    startSignUp(digits);
    nav('/signup/otp');
  };

  return (
    <AuthShell title="Set up account" text="Enter your mobile number and we’ll send you a one-time verification code." back="/login" onSubmit={send}>
      <PhoneField label="Mobile number" required value={phone} onChange={(v) => (setPhone(v), error && setError(null))} error={error} autoFocus />
      <Button type="submit" size="lg" block loading={busy}>
        Get OTP
      </Button>
      <p className={s.switchLine}>
        Already have an account?<Link to={to('/login?with=otp')}>Log in</Link>
      </p>
    </AuthShell>
  );
}
