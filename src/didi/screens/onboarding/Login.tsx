import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { checkPassword } from '@/lib/password';
import { validatePhone } from '@/lib/validation';
import { api } from '@/services/api';
import { PasswordField, UserIdField } from '@/d3/screens/onboarding/fields';
import { PhoneField } from '../../ui/PhoneField';
import { SectionTabs } from '@/d3/ui/Controls';
import { useToast } from '@/d3/ui/Toast';
import { SWAP } from '@/d3/motion/tokens';
import s from '@/d3/screens/onboarding/Onboarding.module.css';
import { Button } from '../../ui/Button';
import { didi, getDidi } from '../../store';
import { DIDI_DEMO } from '../../data/didi';
import { FM_DEMO } from '../../data/fm';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { AuthShell } from './AuthShell';
import { setLoginPhone } from './flow';

type Mode = 'password' | 'otp';

/**
 * Log in with an OTP to the registered number, or with a User ID and password.
 * The demo Didi logs in with Partner ID KD00001 as her User ID. Someone who
 * signed up on this device carries on with profile setup (or sees its review).
 * The account must match the role chosen before the language: the demo Farm
 * Manager (FM00001) logs in under Farm Manager.
 */
export default function Login() {
  const nav = useNav();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const mode: Mode = params.get('with') === 'password' ? 'password' : 'otp';
  const [partnerId, setPartnerId] = useState('');
  const [pw, setPw] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ id?: string | null; pw?: string | null; phone?: string | null }>({});
  const [busy, setBusy] = useState(false);
  const digits = phone.replace(/\D/g, '');
  const role = getDidi().session.role;
  const fm = role === 'farm-manager';
  /** Roles with Kisani Didi accounts (also an older install that never chose a role). */
  const didiRole = !role || role === 'kisani-didi';

  const enter = () => {
    didi.signIn(fm ? 'farm-manager' : 'kisani-didi');
    nav('/home', { replace: true });
  };
  const resume = () => {
    const a = getDidi().newAccount!;
    nav(a.step === 'submitted' ? '/setup/submitted' : `/setup/${a.step}`, { replace: true });
  };

  const withPassword = async () => {
    const next = { id: partnerId.trim() ? null : 'Enter your User ID.', pw: pw ? null : 'Enter your password.' };
    setErrors(next);
    if (next.id || next.pw) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 500));
    if (!didiRole) {
      setBusy(false);
      const ok = fm && partnerId.trim().toUpperCase() === FM_DEMO.id && pw === FM_DEMO.password;
      return ok ? enter() : setErrors({ pw: 'User ID or password is incorrect.' });
    }
    const acc = getDidi().newAccount;
    if (acc && partnerId.trim().toLowerCase() === acc.userId.toLowerCase()) {
      const ok = await checkPassword(acc.userId, pw, acc.passwordHash);
      setBusy(false);
      return ok ? resume() : setErrors({ pw: 'User ID or password is incorrect.' });
    }
    const hash = getDidi().passwordHash;
    const idOk = partnerId.trim().toUpperCase() === DIDI_DEMO.partnerId;
    const pwOk = hash ? await checkPassword(DIDI_DEMO.partnerId, pw, hash) : pw === DIDI_DEMO.password;
    setBusy(false);
    if (!idOk || !pwOk) return setErrors({ pw: 'User ID or password is incorrect.' });
    enter();
  };

  const sendOtp = async () => {
    const err = validatePhone(digits);
    if (err) return setErrors({ phone: err });
    const registered = fm ? digits === FM_DEMO.phone : didiRole && (digits === DIDI_DEMO.phone || digits === getDidi().newAccount?.phone);
    if (!registered) return setErrors({ phone: 'This number isn’t registered yet. Check it, or sign up.' });
    setBusy(true);
    try {
      await api.sendOtp(digits);
      setLoginPhone(digits, 'login');
      nav('/login/otp');
    } catch {
      toast({ message: 'Could not send the OTP. Try again.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'otp') sendOtp();
    else withPassword();
  };

  return (
    <AuthShell title={didiRole ? 'Welcome, Didi' : 'Welcome'} text={mode === 'otp' ? 'Enter your registered mobile number.' : 'Log in with your User ID and password.'} back="/welcome/language" onSubmit={submit}>
      <SectionTabs
        label="Log in with"
        size="md"
        value={mode}
        onChange={(m) => {
          setParams(m === 'password' ? { with: 'password' } : {}, { replace: true });
          setErrors({});
        }}
        items={[
          { value: 'otp', label: 'With OTP' },
          { value: 'password', label: 'User ID & Password' },
        ]}
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={mode} className="fj3-stack" style={{ ['--gap' as string]: '16px' }} {...SWAP}>
          {mode === 'password' ? (
            <>
              <UserIdField label="User ID" placeholder={fm ? 'e.g. FM00001' : 'e.g. KD00001'} value={partnerId} onChange={(v) => (setPartnerId(v), errors.id && setErrors((x) => ({ ...x, id: null })))} error={errors.id} autoComplete="username" />
              <div>
                <PasswordField label="Password" placeholder="Enter password" autoComplete="current-password" value={pw} onChange={(v) => (setPw(v), errors.pw && setErrors((x) => ({ ...x, pw: null })))} error={errors.pw} />
                <div className={s.linkEnd}>
                  <Link to={to('/login/forgot')}>Forgot password?</Link>
                </div>
              </div>
              <Button type="submit" size="lg" block loading={busy}>
                Log in
              </Button>
            </>
          ) : (
            <>
              <PhoneField label="Registered mobile number" required value={phone} onChange={(v) => (setPhone(v), errors.phone && setErrors({}))} error={errors.phone} />
              <Button type="submit" size="lg" block loading={busy}>
                Get OTP
              </Button>
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <p className={s.switchLine}>
        Don’t have an account?<Link to={to('/signup')}>Sign up</Link>
      </p>
    </AuthShell>
  );
}
