import { useCallback, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { maskPhone } from '@/lib/password';
import { OtpForm } from '@/d3/screens/onboarding/OtpForm';
import { Done } from '@/d3/screens/onboarding/Done';
import s from '@/d3/screens/onboarding/Onboarding.module.css';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { AuthShell } from './AuthShell';
import { readSignUp, updateSignUp } from './flow';

/** Sign up, step 2: the OTP. Three tries per code, resend after 60 seconds. */
export default function SignUpOtp() {
  const nav = useNav();
  const [flow] = useState(readSignUp);
  const [ok, setOk] = useState(false);
  const next = useCallback(() => nav('/signup/user-id', { replace: true }), [nav]);
  if (ok) return <Done icon={<ShieldCheck />} title="Verified successfully" onContinue={next} />;
  if (!flow) return <Navigate to={to('/signup')} replace />;
  return (
    <AuthShell title="OTP verification" back="/signup">
      <p className={s.otpLead}>
        OTP sent to <strong>{maskPhone(flow.phone)}</strong>
      </p>
      <OtpForm phone={flow.phone} action="Verify" onVerified={() => (updateSignUp({ verified: true }), setOk(true))} />
    </AuthShell>
  );
}
