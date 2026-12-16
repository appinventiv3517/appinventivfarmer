import { Navigate } from 'react-router-dom';
import { maskPhone } from '@/lib/password';
import { OtpForm } from '../../ui/OtpForm';
import s from '@/d3/screens/onboarding/Onboarding.module.css';
import { didi, getDidi } from '../../store';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { AuthShell } from './AuthShell';
import { getLoginPhone } from './flow';
import { FM_DEMO } from '../../data/fm';

export default function LoginOtp() {
  const nav = useNav();
  const flow = getLoginPhone();
  if (!flow) return <Navigate to={to('/login')} replace />;
  const reset = flow.purpose === 'reset';
  return (
    <AuthShell title="Enter the OTP" back={reset ? '/login/forgot' : '/login'}>
      <p className={s.otpLead}>
        Sent to <strong>{maskPhone(flow.phone)}</strong>
      </p>
      <OtpForm
        phone={flow.phone}
        action={reset ? 'Verify' : 'Log in'}
        onVerified={() => {
          if (reset) nav('/login/forgot?step=new', { replace: true });
          else {
            const acc = getDidi().newAccount;
            if (acc && acc.phone === flow.phone) return nav(acc.step === 'submitted' ? '/setup/submitted' : `/setup/${acc.step}`, { replace: true });
            didi.signIn(flow.phone === FM_DEMO.phone && getDidi().session.role === 'farm-manager' ? 'farm-manager' : 'kisani-didi');
            nav('/home', { replace: true });
          }
        }}
      />
    </AuthShell>
  );
}
