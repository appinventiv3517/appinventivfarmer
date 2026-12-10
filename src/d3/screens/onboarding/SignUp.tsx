import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '@/services/api';
import { getState } from '@/services/store';
import { validatePhone } from '@/lib/validation';
import { Button } from '../../ui/Button';
import { useToast } from '../../ui/Toast';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { AuthShell } from './AuthShell';
import { PhoneField } from './fields';
import { startFlow, updateFlow } from './flow';
import { DEMO_ACCOUNT, DEMO_ACCOUNT_NO_DIDI } from '@/data/people';
import s from './Onboarding.module.css';

/** Sign up, step 1: mobile number, then an OTP. */
export default function SignUp() {
  const nav = useNav();
  const toast = useToast();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [sending, setSending] = useState(false);
  const digits = phone.replace(/\D/g, '');

  /** Checks the number; returns false (and shows why) when it can't be used. */
  const check = () => {
    const err = validatePhone(digits);
    setError(err);
    setTouched(true);
    if (err) {
      toast({ message: 'Invalid mobile number', tone: 'error' });
      return false;
    }
    if (digits === DEMO_ACCOUNT.phone || digits === DEMO_ACCOUNT_NO_DIDI.phone || getState().account?.phone === digits) {
      setError('This number already has an account. Log in instead.');
      return false;
    }
    return true;
  };

  /** Skip OTP: create the account now and verify the number later from Home. */
  const skip = () => {
    if (!check()) return;
    startFlow('signup', digits);
    updateFlow({ skipped: true, verified: false });
    nav('/auth/user-id');
  };

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const err = validatePhone(digits);
    setError(err);
    setTouched(true);
    if (err) {
      toast({ message: 'Invalid mobile number', tone: 'error' });
      return;
    }
    if (digits === DEMO_ACCOUNT.phone || digits === DEMO_ACCOUNT_NO_DIDI.phone) {
      setError('This number already has an account. Log in instead.');
      return;
    }
    if (getState().account?.phone === digits) {
      setError('This number already has an account. Log in instead.');
      return;
    }
    setSending(true);
    try {
      await api.sendOtp(digits);
      startFlow('signup', digits);
      nav('/auth/otp');
    } catch (err2) {
      toast({ message: err2 instanceof ApiError ? err2.message : 'Could not send the OTP.', tone: 'error' });
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthShell title="Set up account" text="Enter your mobile number and we’ll send you a one-time verification code." back="/start" onSubmit={send}>
      <PhoneField
        label="Mobile number"
        required
        value={phone}
        onChange={(v) => {
          setPhone(v);
          if (touched) setError(validatePhone(v));
        }}
        onBlur={() => digits && (setTouched(true), setError(validatePhone(digits)))}
        error={error}
        hint="10 digits, without 0 or +91"
      />
      <Button type="submit" size="lg" block loading={sending}>
        {sending ? 'Sending OTP…' : 'Get OTP'}
      </Button>
      <Button size="lg" block variant="secondary" onClick={skip} disabled={sending}>
        Skip OTP
      </Button>
      <p className={s.choiceHint}>You can verify your number later from Home. Ordering FOM and booking services need a verified number.</p>
      <p className={s.switchLine}>
        Already have an account?<Link to={to('/login')}>Log in</Link>
      </p>
      <p className={s.legal}>
        By continuing you accept the <Link to={to('/account/legal/terms')}>Terms</Link> and <Link to={to('/account/legal/privacy')}>Privacy policy</Link>.
      </p>
    </AuthShell>
  );
}
